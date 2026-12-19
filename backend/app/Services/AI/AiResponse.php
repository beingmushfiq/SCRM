<?php

namespace App\Services\AI;

class AiResponse
{
    public function __construct(
        public readonly string $content,
        public readonly ?array $json,
        public readonly string $provider,
        public readonly string $model,
        public readonly int $inputTokens = 0,
        public readonly int $outputTokens = 0,
        public readonly int $latencyMs = 0,
        public readonly float $estimatedCostUsd = 0.0,
        public readonly array $raw = [],
    ) {}
}
