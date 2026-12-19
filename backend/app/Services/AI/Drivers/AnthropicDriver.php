<?php

namespace App\Services\AI\Drivers;

use App\Services\AI\AiResponse;
use App\Services\AI\Contracts\LlmDriverInterface;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class AnthropicDriver implements LlmDriverInterface
{
    public function __construct(
        private string $apiKey,
        private string $model = 'claude-3-5-haiku-latest',
        private string $baseUrl = 'https://api.anthropic.com/v1',
    ) {}

    public function provider(): string
    {
        return 'anthropic';
    }

    public function generateJson(
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = []
    ): AiResponse {
        $start = (int) (microtime(true) * 1000);

        $response = Http::withHeaders([
            'x-api-key' => $this->apiKey,
            'anthropic-version' => '2023-06-01',
        ])->timeout($options['timeout'] ?? 20)->post(rtrim($this->baseUrl, '/') . '/messages', [
            'model' => $this->model,
            'max_tokens' => $options['max_tokens'] ?? 1024,
            'system' => $systemPrompt . "\nRespond with valid JSON only.",
            'messages' => [
                ['role' => 'user', 'content' => $userPrompt],
            ],
        ]);

        if (! $response->successful()) {
            throw new RuntimeException("Anthropic API error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['content'][0]['text'] ?? '{}';
        $decoded = json_decode($text, true);

        $inputTokens = (int) ($data['usage']['input_tokens'] ?? 0);
        $outputTokens = (int) ($data['usage']['output_tokens'] ?? 0);
        $cost = ($inputTokens * 0.00000080) + ($outputTokens * 0.00000400);

        return new AiResponse(
            content: $text,
            json: is_array($decoded) ? $decoded : null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: $inputTokens,
            outputTokens: $outputTokens,
            latencyMs: (int) (microtime(true) * 1000) - $start,
            estimatedCostUsd: round($cost, 6),
            raw: $data,
        );
    }

    public function chatWithTools(array $messages, array $tools = [], array $options = []): AiResponse
    {
        $start = (int) (microtime(true) * 1000);
        $payload = [
            'model' => $this->model,
            'max_tokens' => $options['max_tokens'] ?? 1024,
            'messages' => $messages,
        ];
        if (! empty($tools)) {
            $payload['tools'] = $tools;
        }

        $response = Http::withHeaders([
            'x-api-key' => $this->apiKey,
            'anthropic-version' => '2023-06-01',
        ])->timeout($options['timeout'] ?? 25)->post(rtrim($this->baseUrl, '/') . '/messages', $payload);

        if (! $response->successful()) {
            throw new RuntimeException("Anthropic chat error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['content'][0]['text'] ?? '';
        $inputTokens = (int) ($data['usage']['input_tokens'] ?? 0);
        $outputTokens = (int) ($data['usage']['output_tokens'] ?? 0);

        return new AiResponse(
            content: $text,
            json: null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: $inputTokens,
            outputTokens: $outputTokens,
            latencyMs: (int) (microtime(true) * 1000) - $start,
            estimatedCostUsd: round(($inputTokens * 0.00000080) + ($outputTokens * 0.00000400), 6),
            raw: $data,
        );
    }
}
