<?php

namespace App\Services;

use App\Models\OutboundWebhook;
use App\Models\WebhookDelivery;
use Illuminate\Support\Facades\Http;

class OutboundWebhookService
{
    public function send(OutboundWebhook $webhook, string $event, array $payload): WebhookDelivery
    {
        $body = json_encode([
            'event' => $event,
            'timestamp' => now()->toISOString(),
            'data' => $payload,
        ]);
        $signature = 'sha256=' . hash_hmac('sha256', (string) $body, (string) $webhook->secret);

        $statusCode = null;
        $responseBody = null;
        $success = false;

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'X-SCRM-Event' => $event,
                'X-SCRM-Signature' => $signature,
            ])->timeout(10)->withBody((string) $body, 'application/json')->post($webhook->url);

            $statusCode = $response->status();
            $responseBody = mb_substr($response->body(), 0, 1000);
            $success = $response->successful();
        } catch (\Throwable $e) {
            $responseBody = $e->getMessage();
        }

        $webhook->update([
            'last_status_code' => $statusCode,
            'last_delivered_at' => now(),
        ]);

        return WebhookDelivery::withoutGlobalScopes()->create([
            'tenant_id' => $webhook->tenant_id,
            'outbound_webhook_id' => $webhook->id,
            'event' => $event,
            'payload' => $payload,
            'status_code' => $statusCode,
            'response_body' => $responseBody,
            'success' => $success,
            'created_at' => now(),
        ]);
    }

    public function dispatch(int $tenantId, string $event, array $payload): int
    {
        $webhooks = OutboundWebhook::withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->get();

        $count = 0;
        foreach ($webhooks as $hook) {
            $events = $hook->events ?? [];
            if (in_array('*', $events, true) || in_array($event, $events, true)) {
                $this->send($hook, $event, $payload);
                $count++;
            }
        }

        return $count;
    }
}
