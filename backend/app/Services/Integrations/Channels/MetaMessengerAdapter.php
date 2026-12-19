<?php

namespace App\Services\Integrations\Channels;

use App\Services\Integrations\Contracts\ChannelAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class MetaMessengerAdapter implements ChannelAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'messenger';
    }

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool
    {
        $sig = $headers['x-hub-signature-256'][0] ?? $headers['X-Hub-Signature-256'][0] ?? '';
        $expected = 'sha256=' . hash_hmac('sha256', $rawPayload, $secret);
        return $secret !== '' && hash_equals($expected, (string) $sig);
    }

    public function parseInboundMessage(array $payload): array
    {
        $messages = [];
        foreach ($payload['entry'] ?? [] as $entry) {
            foreach ($entry['messaging'] ?? [] as $event) {
                $text = $event['message']['text'] ?? null;
                if (! $text) {
                    continue;
                }
                $messages[] = [
                    'external_thread_id' => (string) ($event['sender']['id'] ?? Str::uuid()),
                    'external_message_id' => (string) ($event['message']['mid'] ?? Str::uuid()),
                    'contact_name' => $event['sender']['name'] ?? 'Messenger User',
                    'contact_handle' => (string) ($event['sender']['id'] ?? ''),
                    'body' => $text,
                    'media_url' => $event['message']['attachments'][0]['payload']['url'] ?? null,
                ];
            }
        }

        // Flat simulator fallback
        if (empty($messages) && ! empty($payload['body'])) {
            $messages[] = [
                'external_thread_id' => (string) ($payload['external_thread_id'] ?? 'sim-messenger-' . Str::random(6)),
                'external_message_id' => (string) ($payload['external_message_id'] ?? 'msg-' . Str::uuid()),
                'contact_name' => $payload['contact_name'] ?? 'Messenger Customer',
                'contact_handle' => $payload['contact_handle'] ?? 'fb_user',
                'body' => (string) $payload['body'],
                'media_url' => $payload['media_url'] ?? null,
            ];
        }

        return $messages;
    }

    public function sendMessage(string $recipientId, string $text, array $options = []): array
    {
        if ($this->sandbox || empty($this->credentials['page_access_token'])) {
            return ['status' => 'sent', 'provider' => $this->provider(), 'recipient_id' => $recipientId, 'message_id' => 'mid.sbx.' . Str::random(10), 'is_sandbox' => true];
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
