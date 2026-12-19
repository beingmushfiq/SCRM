<?php

namespace App\Services\Integrations\Channels;

use App\Services\Integrations\Contracts\ChannelAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class InstagramDmAdapter implements ChannelAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'instagram';
    }

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool
    {
        $sig = $headers['x-hub-signature-256'][0] ?? $headers['X-Hub-Signature-256'][0] ?? '';
        $expected = 'sha256=' . hash_hmac('sha256', $rawPayload, $secret);
        return $secret !== '' && hash_equals($expected, (string) $sig);
    }

    public function parseInboundMessage(array $payload): array
    {
        $messages = (new MetaMessengerAdapter($this->credentials, $this->sandbox))->parseInboundMessage($payload);
        if (empty($messages) && ! empty($payload['body'])) {
            return [[
                'external_thread_id' => (string) ($payload['external_thread_id'] ?? 'sim-ig-' . Str::random(6)),
                'external_message_id' => (string) ($payload['external_message_id'] ?? 'ig-' . Str::uuid()),
                'contact_name' => $payload['contact_name'] ?? 'Instagram Customer',
                'contact_handle' => $payload['contact_handle'] ?? '@ig_user',
                'body' => (string) $payload['body'],
                'media_url' => null,
            ]];
        }

        return $messages;
    }

    public function sendMessage(string $recipientId, string $text, array $options = []): array
    {
        if ($this->sandbox || empty($this->credentials['page_access_token'])) {
            return ['status' => 'sent', 'provider' => $this->provider(), 'recipient_id' => $recipientId, 'message_id' => 'ig.sbx.' . Str::random(10), 'is_sandbox' => true];
        }

        $res = Http::timeout(15)->post('https://graph.facebook.com/v20.0/me/messages', [
            'access_token' => $this->credentials['page_access_token'],
            'recipient' => ['id' => $recipientId],
            'message' => ['text' => $text],
        ]);

        return ['status' => $res->successful() ? 'sent' : 'failed', 'provider' => $this->provider(), 'message_id' => $res->json('message_id'), 'is_sandbox' => false];
    }

    public function sendTemplate(string $recipientId, string $templateName, array $params = []): array
    {
        return $this->sendMessage($recipientId, "[Template: {$templateName}]");
    }
}
