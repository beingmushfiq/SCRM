<?php

namespace App\Services\Integrations\Channels;

use App\Services\Integrations\Contracts\ChannelAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class WhatsAppCloudAdapter implements ChannelAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'whatsapp';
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
            foreach ($entry['changes'] ?? [] as $change) {
                $val = $change['value'] ?? [];
                $contactName = $val['contacts'][0]['profile']['name'] ?? 'WhatsApp User';
                foreach ($val['messages'] ?? [] as $msg) {
                    $text = $msg['text']['body'] ?? null;
                    if (! $text) {
                        continue;
                    }
                    $from = (string) ($msg['from'] ?? '');
                    $messages[] = [
                        'external_thread_id' => $from ?: Str::uuid()->toString(),
                        'external_message_id' => (string) ($msg['id'] ?? Str::uuid()),
                        'contact_name' => $contactName,
                        'contact_handle' => $from,
                        'body' => $text,
                        'media_url' => null,
                    ];
                }
            }
        }

        if (empty($messages) && ! empty($payload['body'])) {
            $messages[] = [
                'external_thread_id' => (string) ($payload['external_thread_id'] ?? 'sim-wa-' . Str::random(6)),
                'external_message_id' => (string) ($payload['external_message_id'] ?? 'wamid.' . Str::uuid()),
                'contact_name' => $payload['contact_name'] ?? 'WhatsApp Customer',
                'contact_handle' => $payload['contact_handle'] ?? '01700000000',
                'body' => (string) $payload['body'],
                'media_url' => null,
            ];
        }

        return $messages;
    }

    public function sendMessage(string $recipientId, string $text, array $options = []): array
    {
        if ($this->sandbox || empty($this->credentials['access_token']) || empty($this->credentials['phone_number_id'])) {
            return ['status' => 'sent', 'provider' => $this->provider(), 'recipient_id' => $recipientId, 'message_id' => 'wamid.sbx.' . Str::random(10), 'is_sandbox' => true];
        }

        $res = Http::withToken($this->credentials['access_token'])
            ->timeout(15)
            ->post("https://graph.facebook.com/v20.0/{$this->credentials['phone_number_id']}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $recipientId,
                'type' => 'text',
                'text' => ['body' => $text],
            ]);

        return ['status' => $res->successful() ? 'sent' : 'failed', 'provider' => $this->provider(), 'message_id' => $res->json('messages.0.id'), 'is_sandbox' => false];
    }

    public function sendTemplate(string $recipientId, string $templateName, array $params = []): array
    {
        if ($this->sandbox || empty($this->credentials['access_token']) || empty($this->credentials['phone_number_id'])) {
            return ['status' => 'sent', 'provider' => $this->provider(), 'template' => $templateName, 'is_sandbox' => true];
        }

        $res = Http::withToken($this->credentials['access_token'])
            ->timeout(15)
            ->post("https://graph.facebook.com/v20.0/{$this->credentials['phone_number_id']}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $recipientId,
                'type' => 'template',
                'template' => ['name' => $templateName, 'language' => ['code' => 'en_US']],
            ]);

        return ['status' => $res->successful() ? 'sent' : 'failed', 'provider' => $this->provider(), 'template' => $templateName, 'is_sandbox' => false];
    }
}
