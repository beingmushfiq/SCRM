<?php

namespace App\Services\Integrations\Payments;

use App\Models\Order;
use App\Services\Integrations\Contracts\PaymentAdapterInterface;
use Illuminate\Support\Str;

class NagadAdapter implements PaymentAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'nagad';
    }

    public function createPaymentLink(Order $order, float $amount, array $options = []): array
    {
        $ref = 'NG-SBX-' . strtoupper(Str::random(8));
        return [
            'status' => 'pending',
            'provider' => $this->provider(),
            'order_id' => $order->id,
            'amount' => $amount,
            'transaction_id' => $ref,
            'payment_url' => "https://sandbox.mynagad.com/pay/{$ref}",
            'is_sandbox' => true,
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
        $sig = $headers['x-nagad-signature'][0] ?? $headers['X-Nagad-Signature'][0] ?? '';
        return $secret !== '' && hash_equals(hash_hmac('sha256', $rawPayload, $secret), (string) $sig);
    }
}
