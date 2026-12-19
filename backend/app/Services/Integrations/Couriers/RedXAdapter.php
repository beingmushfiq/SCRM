<?php

namespace App\Services\Integrations\Couriers;

use App\Models\Order;
use App\Services\Integrations\Contracts\CourierAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class RedXAdapter implements CourierAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'redx';
    }

    public function createShipment(Order $order, array $options = []): array
    {
        $codAmount = (float) ($options['cod_amount'] ?? $order->price);

        if ($this->sandbox || empty($this->credentials['api_token'])) {
            return [
                'status' => 'pickup-pending',
                'provider' => $this->provider(),
                'consignment_id' => 'RX' . random_int(100000, 999999),
                'tracking_code' => 'RX-SBX-' . strtoupper(Str::random(8)),
                'cod_amount' => $codAmount,
                'delivery_charge' => 75.0,
                'is_sandbox' => true,
            ];
        }

        $res = Http::withHeaders(['API-ACCESS-TOKEN' => 'Bearer ' . $this->credentials['api_token']])
            ->timeout(20)
            ->post('https://openapi.redx.com.bd/v1.0.0-beta/parcel', [
                'customer_name' => $order->customer?->customer_name ?? 'Customer',
                'customer_phone' => $order->customer?->phone ?? '',
                'delivery_area' => $order->customer?->area ?? $order->customer?->district ?? 'Dhaka',
                'delivery_area_id' => (int) ($options['area_id'] ?? 1),
                'customer_address' => $order->customer?->address ?? '',
                'merchant_invoice_id' => 'ORD-' . $order->id,
                'cash_collection_amount' => (int) round($codAmount),
                'parcel_weight' => 500,
                'instruction' => $order->order_notes ?? '',
            ]);

        return [
            'status' => $res->successful() ? 'pickup-pending' : 'failed',
            'provider' => $this->provider(),
            'consignment_id' => $res->json('tracking_id'),
            'tracking_code' => $res->json('tracking_id'),
            'cod_amount' => $codAmount,
            'delivery_charge' => 0.0,
            'is_sandbox' => false,
            'raw' => $res->json() ?? [],
        ];
    }

    public function trackShipment(string $trackingCode): array
    {
        if ($this->sandbox || empty($this->credentials['api_token'])) {
            return ['status' => 'in_transit', 'provider' => $this->provider(), 'tracking_code' => $trackingCode, 'is_sandbox' => true];
        }

        $res = Http::withHeaders(['API-ACCESS-TOKEN' => 'Bearer ' . $this->credentials['api_token']])
            ->timeout(15)
            ->get("https://openapi.redx.com.bd/v1.0.0-beta/parcel/info/{$trackingCode}");

        return [
            'status' => $res->json('parcel.status') ?? 'unknown',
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
        $sig = $headers['x-redx-signature'][0] ?? $headers['X-Redx-Signature'][0] ?? '';
        return $secret !== '' && hash_equals(hash_hmac('sha256', $rawPayload, $secret), (string) $sig);
    }
}
