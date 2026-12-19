<?php

namespace App\Services\Integrations\Contracts;

use App\Models\Order;

interface PaymentAdapterInterface
{
    public function provider(): string;

    /**
     * @return array<string, mixed>
     */
    public function createPaymentLink(Order $order, float $amount, array $options = []): array;

    /**
     * @return array<string, mixed>
     */
    public function verifyPayment(string $paymentReference): array;

    /**
     * @return array<string, mixed>
     */
    public function refund(string $paymentReference, float $amount, string $reason = ''): array;

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool;
}
