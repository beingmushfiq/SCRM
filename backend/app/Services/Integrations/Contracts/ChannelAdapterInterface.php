<?php

namespace App\Services\Integrations\Contracts;

interface ChannelAdapterInterface
{
    public function provider(): string;

    public function verifyWebhook(array $headers, string $rawPayload, string $secret): bool;

    /**
     * @return array<int, array<string, mixed>>
     */
    public function parseInboundMessage(array $payload): array;

    /**
     * @return array<string, mixed>
     */
    public function sendMessage(string $recipientId, string $text, array $options = []): array;

    /**
     * @return array<string, mixed>
     */
    public function sendTemplate(string $recipientId, string $templateName, array $params = []): array;
}
