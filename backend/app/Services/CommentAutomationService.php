<?php

namespace App\Services;

use App\Models\SocialComment;
use App\Models\Tenant;
use App\Services\AI\AiGateway;
use App\Services\Integrations\IntegrationManager;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class CommentAutomationService
{
    public function __construct(
        private KnowledgeBaseService $knowledgeBaseService,
        private AiGateway $aiGateway,
        private IntegrationManager $integrationManager,
        private InboxService $inboxService,
    ) {}

    /**
     * Full AI auto-reply on EVERY incoming FB/IG post or Live comment (no keyword filtering).
     */
    public function handleComment(Tenant $tenant, string $platform, array $comment): ?SocialComment
    {
        $externalId = (string) ($comment['external_comment_id'] ?? ('cmt-' . Str::uuid()));

        // Idempotency check
        $existing = SocialComment::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->where('external_comment_id', $externalId)
            ->first();

        if ($existing) {
            return null;
        }

        $body = (string) ($comment['body'] ?? '');
        $authorId = (string) ($comment['author_id'] ?? ('user-' . Str::random(6)));
        $authorName = (string) ($comment['author_name'] ?? ucfirst($platform) . ' User');
        $postId = $comment['external_post_id'] ?? null;

        // Ground reply using hybrid MySQL Catalog + FAQ RAG
        $rag = $this->knowledgeBaseService->retrieveContext($tenant->id, $body, 5);
        $generated = $this->generateReplies($tenant->id, $platform, $authorName, $body, $rag['context_text']);

        // Determine live vs sandbox Meta Graph API credentials
        $channelProvider = $platform === 'instagram' ? 'instagram' : 'messenger';
        $conn = $this->integrationManager->getConnection($tenant->id, 'channel', $channelProvider);
        $token = $conn?->credentials['page_access_token'] ?? null;
        $isSandbox = $this->integrationManager->isSandbox($conn) || empty($token);
        $replyStatus = $isSandbox ? 'sandbox_replied' : 'replied';

        if (! $isSandbox && $token) {
            try {
                // Public comment reply via Meta Graph API
                Http::timeout(15)->post("https://graph.facebook.com/v20.0/{$externalId}/comments", [
                    'access_token' => $token,
                    'message' => $generated['public_reply'],
                ]);

                // Private DM reply via Meta Graph API
                Http::timeout(15)->post('https://graph.facebook.com/v20.0/me/messages', [
                    'access_token' => $token,
                    'recipient' => ['comment_id' => $externalId],
                    'message' => ['text' => $generated['private_dm']],
                ]);
            } catch (\Throwable) {
                $replyStatus = 'failed';
            }
        }

        // Open / link thread inside the unified Omnichannel Inbox
        $inboundMsg = $this->inboxService->ingestInboundMessage($tenant, $channelProvider, [
            'external_thread_id' => $authorId,
            'external_message_id' => 'cmt-in-' . $externalId,
            'contact_name' => $authorName,
            'contact_handle' => $authorId,
            'body' => "[{$platform} comment] {$body}",
        ]);

        $conversationId = $inboundMsg?->conversation_id;

        if ($conversationId) {
            $conv = \App\Models\Conversation::withoutGlobalScopes()->find($conversationId);
            if ($conv) {
                \App\Models\ConversationMessage::withoutGlobalScopes()->create([
                    'tenant_id' => $tenant->id,
                    'conversation_id' => $conv->id,
                    'direction' => 'outbound',
                    'body' => $generated['private_dm'],
                    'external_message_id' => 'cmt-dm-' . $externalId,
                    'ai_generated' => true,
                    'is_internal' => false,
                    'meta' => ['source' => $generated['source'], 'kb_sources' => $rag['sources']],
                    'created_at' => now(),
                ]);
            }
        }

        return SocialComment::withoutGlobalScopes()->create([
            'tenant_id' => $tenant->id,
            'platform' => $platform,
            'external_comment_id' => $externalId,
            'external_post_id' => $postId,
            'author_id' => $authorId,
            'author_name' => $authorName,
            'body' => $body,
            'public_reply' => $generated['public_reply'],
            'private_dm' => $generated['private_dm'],
            'conversation_id' => $conversationId,
            'reply_status' => $replyStatus,
            'is_sandbox' => $isSandbox,
            'raw_payload' => $comment,
            'replied_at' => now(),
        ]);
    }

    /**
     * @return array{public_reply: string, private_dm: string, source: string}
     */
    private function generateReplies(int $tenantId, string $platform, string $authorName, string $commentText, string $kbContext): array
    {
        if ($this->aiGateway->hasActiveProvider($tenantId)) {
            $resp = $this->aiGateway->generateJson(
                feature: 'comment_auto_reply',
                systemPrompt: <<<PROMPT
You are a high-converting social commerce assistant for Bangladesh (Facebook / Instagram).
Write TWO replies matching the customer's language (English, Bengali, or Banglish):
1. "public_reply": short, friendly public comment reply (1 sentence) thanking them and telling them to check inbox.
2. "private_dm": warm private DM answering their question using ONLY the Catalog/FAQ context below, and asking for Name, Phone, Address & Quantity to confirm the order.
Return ONLY valid JSON: {"public_reply": "...", "private_dm": "..."}.
PROMPT,
                userPrompt: "Platform: {$platform}\nCustomer: {$authorName}\nComment: {$commentText}\n\nLive Catalog & FAQ Context:\n{$kbContext}",
                tenantId: $tenantId,
            );

            if ($resp && is_array($resp->json) && ! empty($resp->json['public_reply']) && ! empty($resp->json['private_dm'])) {
                return [
                    'public_reply' => (string) $resp->json['public_reply'],
                    'private_dm' => (string) $resp->json['private_dm'],
                    'source' => 'ai_' . $resp->provider,
                ];
            }
        }

        $snippet = $kbContext !== '' ? "\n\nInfo:\n" . Str::limit($kbContext, 220) : '';

        return [
            'public_reply' => "Thank you {$authorName}! We've sent full details to your inbox — please check!",
            'private_dm' => "Assalamu Alaikum {$authorName}! Thanks for commenting: \"{$commentText}\".{$snippet}\n\nTo place your order, please share your Name, Phone, Full Address & Quantity.",
            'source' => 'template_rag_fallback',
        ];
    }
}
