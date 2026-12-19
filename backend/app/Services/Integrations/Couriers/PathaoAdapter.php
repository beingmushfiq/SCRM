<?php

namespace App\Services\Integrations\Couriers;

use App\Models\Order;
use App\Services\Integrations\Contracts\CourierAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class PathaoAdapter implements CourierAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'pathao';
    }

    public function createShipment(Order $order, array $options = []): array
    {
        $codAmount = (float) ($options['cod_amount'] ?? $order->price);

        if ($this->sandbox || empty($this->credentials['access_token']) || empty($this->credentials['store_id'])) {
            return [
                'status' => 'pending_pickup',
                'provider' => $this->provider(),
                'consignment_id' => 'PT' . random_int(100000, 999999),
                'tracking_code' => 'PT-SBX-' . strtoupper(Str::random(8)),
                'cod_amount' => $codAmount,
                'delivery_charge' => 80.0,
                'is_sandbox' => true,
            ];
        }

        $res = Http::withToken($this->credentials['access_token'])
            ->timeout(20)
            ->post('https://api-hermes.pathao.com/aladdin/api/v1/orders', [
                'store_id' => (int) $this->credentials['store_id'],
                'merchant_order_id' => 'ORD-' . $order->id,
                'recipient_name' => $order->customer?->customer_name ?? 'Customer',
                'recipient_phone' => $order->customer?->phone ?? '',
                'recipient_address' => trim(($order->customer?->address ?? '') . ', ' . ($order->customer?->district ?? '')),
                'delivery_type' => 48,
                'item_type' => 2,
                'item_quantity' => $order->quantity,
                'item_weight' => 0.5,
                'amount_to_collect' => (int) round($codAmount),
                'item_description' => $order->product_name,
            ]);

        $data = $res->json('data') ?? [];

        return [
            'status' => $data['order_status'] ?? ($res->successful() ? 'pending' : 'failed'),
            'provider' => $this->provider(),
            'consignment_id' => $data['consignment_id'] ?? null,
            'tracking_code' => $data['consignment_id'] ?? null,
            'cod_amount' => $codAmount,
            'delivery_charge' => (float) ($data['delivery_fee'] ?? 0),
            'is_sandbox' => false,
            'raw' => $res->json() ?? [],
        ];
    }

    public function trackShipment(string $trackingCode): array
    {
        if ($this->sandbox || empty($this->credentials['access_token'])) {
            return ['status' => 'in_transit', 'provider' => $this->provider(), 'tracking_code' => $trackingCode, 'is_sandbox' => true];
        }

        $res = Http::withToken($this->credentials['access_token'])
            ->timeout(15)
            ->get("https://api-hermes.pathao.com/aladdin/api/v1/orders/{$trackingCode}/info");

        return [
            'status' => $res->json('data.order_status') ?? 'unknown',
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
        $sig = $headers['x-pathao-signature'][0] ?? $headers['X-Pathao-Signature'][0] ?? '';
        return $secret !== '' && hash_equals($secret, (string) $sig);
    }
}
