<?php

namespace App\Services\Integrations\Payments;

use App\Models\Order;
use App\Services\Integrations\Contracts\PaymentAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class BkashAdapter implements PaymentAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'bkash';
    }

    public function createPaymentLink(Order $order, float $amount, array $options = []): array
    {
        if ($this->sandbox || empty($this->credentials['app_key']) || empty($this->credentials['id_token'])) {
            $ref = 'BK-SBX-' . strtoupper(Str::random(8));
            return [
                'status' => 'pending',
                'provider' => $this->provider(),
                'order_id' => $order->id,
                'amount' => $amount,
                'transaction_id' => $ref,
                'payment_url' => "https://sandbox.bka.sh/pay/{$ref}",
                'is_sandbox' => true,
            ];
        }

        $res = Http::withHeaders([
            'Authorization' => $this->credentials['id_token'],
            'X-App-Key' => $this->credentials['app_key'],
        ])->timeout(20)->post('https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout/create', [
            'mode' => '0011',
            'payerReference' => (string) ($order->customer?->phone ?? '01700000000'),
            'callbackURL' => $options['callback_url'] ?? url('/api/payments/callback/bkash'),
            'amount' => number_format($amount, 2, '.', ''),
            'currency' => 'BDT',
            'intent' => 'sale',
            'merchantInvoiceNumber' => 'ORD-' . $order->id . '-' . time(),
        ]);

        return [
            'status' => $res->successful() ? 'pending' : 'failed',
            'provider' => $this->provider(),
            'order_id' => $order->id,
            'amount' => $amount,
            'transaction_id' => $res->json('paymentID'),
            'payment_url' => $res->json('bkashURL'),
            'is_sandbox' => false,
            'raw' => $res->json() ?? [],
        ];
    }

    public function verifyPayment(string $paymentReference): array
    {
        return ['status' => $this->sandbox ? 'paid' : 'unknown', 'provider' => $this->provider(), 'reference' => $paymentReference, 'is_sandbox' => $this->sandbox];
    }

    public function refund(string $paymentReference, float $amount, string $reason = ''): array
    {
        return ['status' => $this->sandbox ? 'refunded' : 'unsupported', 'provider' => $this->provider(), 'reference' => $paymentReference, 'amount' => $amount];
    }

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool
    {
        $sig = $headers['x-bkash-signature'][0] ?? $headers['X-Bkash-Signature'][0] ?? '';
        return $secret !== '' && hash_equals(hash_hmac('sha256', $rawPayload, $secret), (string) $sig);
    }
}
