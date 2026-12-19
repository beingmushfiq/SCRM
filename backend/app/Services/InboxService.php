<?php

namespace App\Services;

use App\Events\ConversationMessageCreated;
use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\Customer;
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
            'created_at' => now(),
        ]);

        $conversation->update([
            'last_message_preview' => Str::limit($message->body, 140),
            'last_message_at' => now(),
            'unread_count' => $conversation->unread_count + 1,
            'status' => 'open',
            'customer_id' => $conversation->customer_id ?? $matchedCustomer?->id,
        ]);

        try {
            event(new ConversationMessageCreated($message));
        } catch (\Throwable) {
        }

        return $message;
    }

    public function sendReply(Conversation $conversation, string $body, int $userId, bool $aiGenerated = false): ConversationMessage
    {
        $tenantId = (int) $conversation->tenant_id;
        $adapter = $this->integrationManager->channel($tenantId, $conversation->channel);
        $sendResult = $adapter->sendMessage($conversation->external_thread_id, $body);

        $message = ConversationMessage::create([
            'tenant_id' => $tenantId,
            'conversation_id' => $conversation->id,
            'sender_id' => $userId,
            'direction' => 'outbound',
            'body' => $body,
            'external_message_id' => $sendResult['message_id'] ?? ('out-' . Str::uuid()),
            'ai_generated' => $aiGenerated,
            'meta' => $sendResult,
            'created_at' => now(),
        ]);

        $conversation->update([
            'last_message_preview' => Str::limit($body, 140),
            'last_message_at' => now(),
            'unread_count' => 0,
        ]);

        try {
            event(new ConversationMessageCreated($message));
        } catch (\Throwable) {
        }

        return $message;
    }

    public function draftAiReply(Conversation $conversation): array
    {
        $messages = $conversation->messages()->latest('created_at')->take(10)->get()->reverse()->values();
        $transcript = $messages->map(fn ($m) => strtoupper($m->direction) . ': ' . $m->body)->implode("\n");

        if ($this->aiGateway->hasActiveProvider($conversation->tenant_id)) {
            $resp = $this->aiGateway->generateJson(
                feature: 'reply_draft',
                systemPrompt: 'You are a polite, helpful Bangladesh social-commerce customer support agent. Match the customer language (Bengali, Banglish, or English). Return JSON: {"draft": string, "tone": string}.',
                userPrompt: "Conversation:\n{$transcript}",
                tenantId: $conversation->tenant_id,
            );

            if ($resp && ! empty($resp->json['draft'])) {
                return [
                    'draft' => (string) $resp->json['draft'],
                    'source' => 'ai_' . $resp->provider,
                    'tone' => $resp->json['tone'] ?? 'helpful',
                ];
            }
        }

        $name = $conversation->contact_name ?: 'Sir/Madam';
        return [
            'draft' => "Assalamu Alaikum {$name}! Thank you for messaging us. Please share your name, phone number, full delivery address, and product quantity so we can confirm your order right away.",
            'source' => 'template_fallback',
            'tone' => 'helpful',
        ];
    }

    public function extractOrderFromThread(Conversation $conversation): array
    {
        $inboundText = $conversation->messages()
            ->where('direction', 'inbound')
            ->latest('created_at')
            ->take(10)
            ->get()
            ->reverse()
            ->pluck('body')
            ->implode("\n");

        return $this->orderExtractionService->extract($inboundText, $conversation->channel);
    }
}
