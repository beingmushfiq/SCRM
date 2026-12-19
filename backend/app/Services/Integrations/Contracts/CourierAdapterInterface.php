<?php

namespace App\Services\Integrations\Contracts;

use App\Models\Order;

interface CourierAdapterInterface
{
    public function provider(): string;

    /**
     * @return array<string, mixed>
     */
    public function createShipment(Order $order, array $options = []): array;

    /**
     * @return array<string, mixed>
     */
    public function trackShipment(string $trackingCode): array;

    public function cancelShipment(string $trackingCode): bool;

    /**
     * Return customer historical delivery stats if supported (e.g., total_parcels, delivered, cancelled, success_rate).
     *
     * @return array<string, mixed>|null
     */
    public function checkCustomerHistory(string $phone): ?array;

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool;
}
