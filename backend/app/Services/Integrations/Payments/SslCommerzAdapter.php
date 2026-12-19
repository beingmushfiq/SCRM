<?php

namespace App\Services\Integrations\Payments;

use App\Models\Order;
use App\Services\Integrations\Contracts\PaymentAdapterInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SslCommerzAdapter implements PaymentAdapterInterface
{
    public function __construct(
        private array $credentials = [],
        private bool $sandbox = true,
    ) {}

    public function provider(): string
    {
        return 'sslcommerz';
    }

    public function createPaymentLink(Order $order, float $amount, array $options = []): array
    {
        if ($this->sandbox || empty($this->credentials['store_id']) || empty($this->credentials['store_passwd'])) {
            $ref = 'SSL-SBX-' . strtoupper(Str::random(8));
            return [
                'status' => 'pending',
                'provider' => $this->provider(),
                'order_id' => $order->id,
                'amount' => $amount,
                'transaction_id' => $ref,
                'payment_url' => "https://sandbox.sslcommerz.com/EasyCheckOut/{$ref}",
                'is_sandbox' => true,
            ];
        }

        $tranId = 'ORD-' . $order->id . '-' . time();
        $res = Http::asForm()->timeout(20)->post('https://securepay.sslcommerz.com/gwprocess/v4/api.php', [
            'store_id' => $this->credentials['store_id'],
            'store_passwd' => $this->credentials['store_passwd'],
            'total_amount' => number_format($amount, 2, '.', ''),
            'currency' => 'BDT',
            'tran_id' => $tranId,
            'success_url' => $options['callback_url'] ?? url('/api/payments/callback/sslcommerz'),
            'fail_url' => $options['callback_url'] ?? url('/api/payments/callback/sslcommerz'),
            'cancel_url' => $options['callback_url'] ?? url('/api/payments/callback/sslcommerz'),
            'cus_name' => $order->customer?->customer_name ?? 'Customer',
            'cus_phone' => $order->customer?->phone ?? '01700000000',
            'cus_email' => 'customer@example.com',
            'cus_add1' => $order->customer?->address ?? 'Dhaka',
            'cus_city' => $order->customer?->district ?? 'Dhaka',
            'cus_country' => 'Bangladesh',
            'shipping_method' => 'Courier',
            'product_name' => $order->product_name,
            'product_category' => 'Ecommerce',
            'product_profile' => 'physical-goods',
        ]);

        return [
            'status' => $res->json('status') === 'SUCCESS' ? 'pending' : 'failed',
            'provider' => $this->provider(),
            'order_id' => $order->id,
            'amount' => $amount,
            'transaction_id' => $tranId,
            'payment_url' => $res->json('GatewayPageURL'),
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
        $sig = $headers['x-sslcommerz-signature'][0] ?? $headers['X-Sslcommerz-Signature'][0] ?? '';
        return $secret !== '' && hash_equals(hash_hmac('sha256', $rawPayload, $secret), (string) $sig);
    }
}
