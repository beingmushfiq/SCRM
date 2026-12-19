<?php

namespace App\Services\Integrations\Couriers;

use App\Models\Order;
use App\Services\Integrations\Contracts\CourierAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SteadfastAdapter implements CourierAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'steadfast';
    }

    public function createShipment(Order $order, array $options = []): array
    {
        $codAmount = (float) ($options['cod_amount'] ?? $order->price);

        if ($this->sandbox || empty($this->credentials['api_key']) || empty($this->credentials['secret_key'])) {
            $tracking = 'SF-SBX-' . strtoupper(Str::random(8));
            return [
                'status' => 'in_review',
                'provider' => $this->provider(),
                'consignment_id' => (string) random_int(100000, 999999),
                'tracking_code' => $tracking,
                'cod_amount' => $codAmount,
                'delivery_charge' => 70.0,
                'is_sandbox' => true,
            ];
        }

        $res = Http::withHeaders([
            'Api-Key' => $this->credentials['api_key'],
            'Secret-Key' => $this->credentials['secret_key'],
            'Content-Type' => 'application/json',
        ])->timeout(20)->post('https://portal.packzy.com/api/v1/create_order', [
            'invoice' => 'ORD-' . $order->id,
            'recipient_name' => $order->customer?->customer_name ?? 'Customer',
            'recipient_phone' => $order->customer?->phone ?? '',
            'recipient_address' => trim(($order->customer?->address ?? '') . ', ' . ($order->customer?->district ?? '')),
            'cod_amount' => $codAmount,
            'note' => $order->order_notes ?? '',
        ]);

        $data = $res->json('consignment') ?? [];

        return [
            'status' => $data['status'] ?? ($res->successful() ? 'in_review' : 'failed'),
            'provider' => $this->provider(),
            'consignment_id' => isset($data['consignment_id']) ? (string) $data['consignment_id'] : null,
            'tracking_code' => $data['tracking_code'] ?? null,
            'cod_amount' => $codAmount,
            'delivery_charge' => (float) ($data['delivery_charge'] ?? 0),
            'is_sandbox' => false,
            'raw' => $res->json() ?? [],
        ];
    }

    public function trackShipment(string $trackingCode): array
    {
        if ($this->sandbox || empty($this->credentials['api_key'])) {
            return ['status' => 'in_transit', 'provider' => $this->provider(), 'tracking_code' => $trackingCode, 'is_sandbox' => true];
        }

        $res = Http::withHeaders([
            'Api-Key' => $this->credentials['api_key'],
            'Secret-Key' => $this->credentials['secret_key'] ?? '',
        ])->timeout(15)->get("https://portal.packzy.com/api/v1/status_by_trackingcode/{$trackingCode}");

        return [
            'status' => $res->json('delivery_status') ?? 'unknown',
            'provider' => $this->provider(),
            'tracking_code' => $trackingCode,
            'is_sandbox' => false,
            'raw' => $res->json() ?? [],
        ];
    }

    public function cancelShipment(string $trackingCode): bool
    {
        return $this->sandbox;
    }

    public function checkCustomerHistory(string $phone): ?array
    {
        return null;
    }

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool
    {
        $sig = $headers['x-steadfast-signature'][0] ?? $headers['X-Steadfast-Signature'][0] ?? '';
        return $secret !== '' && hash_equals(hash_hmac('sha256', $rawPayload, $secret), (string) $sig);
    }
}
