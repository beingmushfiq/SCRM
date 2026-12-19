<?php

namespace App\Services;

use App\Events\ConversationMessageCreated;
use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\Customer;
use App\Models\Setting;
use App\Models\Tenant;
use App\Services\AI\AiGateway;
use App\Services\Integrations\IntegrationManager;
use Illuminate\Support\Str;

class InboxService
{
    public function __construct(
        private IntegrationManager $integrationManager,
        private OrderExtractionService $orderExtractionService,
        private AiGateway $aiGateway,
        private FraudRiskService $fraudRiskService,
        private KnowledgeBaseService $knowledgeBaseService,
    ) {}

    public function ingestInboundMessage(Tenant $tenant, string $channel, array $msg): ?ConversationMessage
    {
        $extMsgId = $msg['external_message_id'] ?? null;

        if ($extMsgId) {
            $exists = ConversationMessage::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('external_message_id', $extMsgId)
                ->exists();
            if ($exists) {
                return null;
            }
        }

        $threadId = (string) ($msg['external_thread_id'] ?? Str::uuid());
        $handle = (string) ($msg['contact_handle'] ?? '');

        $normalizedPhone = $this->fraudRiskService->normalizePhone($handle);
        $matchedCustomer = null;
        if ($normalizedPhone && preg_match('/^01[3-9]\d{8}$/', $normalizedPhone)) {
            $matchedCustomer = Customer::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('phone', $normalizedPhone)
                ->first();
        }

        $slaMinutes = (int) (Setting::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->where('key', 'inbox_sla_minutes')
            ->value('value') ?: 15);

        $conversation = Conversation::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenant->id,
                'channel' => $channel,
                'external_thread_id' => $threadId,
            ],
            [
                'customer_id' => $matchedCustomer?->id,
                'contact_name' => $msg['contact_name'] ?? $matchedCustomer?->customer_name ?? ucfirst($channel) . ' Customer',
                'contact_handle' => $handle,
                'status' => 'open',
                'unread_count' => 0,
                'first_response_due_at' => now()->addMinutes($slaMinutes),
            ]
        );

        $message = ConversationMessage::withoutGlobalScopes()->create([
            'tenant_id' => $tenant->id,
            'conversation_id' => $conversation->id,
            'direction' => 'inbound',
            'body' => (string) ($msg['body'] ?? ''),
            'media_url' => $msg['media_url'] ?? null,
            'external_message_id' => $extMsgId,
            'ai_generated' => false,
            'is_internal' => false,
            'created_at' => now(),
        ]);

        $conversation->update([
            'last_message_preview' => Str::limit($message->body, 140),
            'last_message_at' => now(),
            'unread_count' => $conversation->unread_count + 1,
            'status' => 'open',
            'customer_id' => $conversation->customer_id ?? $matchedCustomer?->id,
            'first_response_due_at' => $conversation->first_response_due_at ?? now()->addMinutes($slaMinutes),
        ]);

        try {
            event(new ConversationMessageCreated($message));
        } catch (\Throwable) {
        }

        return $message;
    }

    public function sendReply(
        Conversation $conversation,
        string $body,
        int $userId,
        bool $aiGenerated = false,
        bool $isInternal = false,
    ): ConversationMessage {
        $tenantId = (int) $conversation->tenant_id;
        $sendResult = ['status' => 'internal_note'];

        if (! $isInternal) {
            $adapter = $this->integrationManager->channel($tenantId, $conversation->channel);
            $sendResult = $adapter->sendMessage($conversation->external_thread_id, $body);
        }

        $message = ConversationMessage::create([
            'tenant_id' => $tenantId,
            'conversation_id' => $conversation->id,
            'sender_id' => $userId,
            'direction' => 'outbound',
            'body' => $body,
            'external_message_id' => $isInternal ? ('note-' . Str::uuid()) : ($sendResult['message_id'] ?? ('out-' . Str::uuid())),
            'ai_generated' => $aiGenerated,
            'is_internal' => $isInternal,
            'meta' => $sendResult,
            'created_at' => now(),
        ]);

        // Only real external replies satisfy SLA and update thread preview
        if (! $isInternal) {
            $updates = [
                'last_message_preview' => Str::limit($body, 140),
                'last_message_at' => now(),
                'unread_count' => 0,
            ];

            if ($conversation->first_responded_at === null) {
                $updates['first_responded_at'] = now();
                $updates['sla_breached'] = $conversation->first_response_due_at !== null
                    && now()->gt($conversation->first_response_due_at);
            }

            $conversation->update($updates);
        }

        try {
            event(new ConversationMessageCreated($message));
        } catch (\Throwable) {
        }

        return $message;
    }

    public function draftAiReply(Conversation $conversation): array
    {
        $messages = $conversation->messages()
            ->where('is_internal', false)
            ->latest('created_at')
            ->take(10)
            ->get()
            ->reverse()
            ->values();

        $transcript = $messages->map(fn ($m) => strtoupper($m->direction) . ': ' . $m->body)->implode("\n");
        $lastInbound = $messages->where('direction', 'inbound')->last()?->body ?? $transcript;

        // Ground with live Product/Variant/Stock + FAQ RAG
        $rag = $this->knowledgeBaseService->retrieveContext((int) $conversation->tenant_id, $lastInbound, 6);

        if ($this->aiGateway->hasActiveProvider($conversation->tenant_id)) {
            $resp = $this->aiGateway->generateJson(
                feature: 'reply_draft',
                systemPrompt: 'You are a polite, accurate Bangladesh social-commerce sales agent. Match the customer language (Bengali, Banglish, or English). Answer using the Catalog & FAQ context provided — never invent prices or stock. Return JSON: {"draft": string, "tone": string}.',
                userPrompt: "Live Catalog & FAQ Context:\n{$rag['context_text']}\n\nConversation:\n{$transcript}",
                tenantId: $conversation->tenant_id,
            );

            if ($resp && ! empty($resp->json['draft'])) {
                return [
                    'draft' => (string) $resp->json['draft'],
                    'source' => 'ai_' . $resp->provider,
                    'tone' => $resp->json['tone'] ?? 'helpful',
                    'kb_sources' => $rag['sources'],
                ];
            }
        }

        $name = $conversation->contact_name ?: 'Sir/Madam';
        $kbNote = $rag['context_text'] !== '' ? "\n\n" . Str::limit($rag['context_text'], 220) : '';

        return [
            'draft' => "Assalamu Alaikum {$name}! Thank you for messaging us.{$kbNote}\n\nPlease share your name, phone number, full delivery address, and quantity to confirm your order.",
            'source' => 'template_rag_fallback',
            'tone' => 'helpful',
            'kb_sources' => $rag['sources'],
        ];
    }

    public function extractOrderFromThread(Conversation $conversation): array
    {
        $inboundText = $conversation->messages()
            ->where('direction', 'inbound')
            ->where('is_internal', false)
            ->latest('created_at')
            ->take(10)
            ->get()
            ->reverse()
            ->pluck('body')
            ->implode("\n");

        return $this->orderExtractionService->extract($inboundText, $conversation->channel);
    }
}
