<?php

namespace App\Services\AI\Drivers;

use App\Services\AI\AiResponse;
use App\Services\AI\Contracts\LlmDriverInterface;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OpenAiDriver implements LlmDriverInterface
{
    public function __construct(
        private string $apiKey,
        private string $model = 'gpt-4o-mini',
        private string $baseUrl = 'https://api.openai.com/v1',
    ) {}

    public function provider(): string
    {
        return 'openai';
    }

    public function generateJson(
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = []
    ): AiResponse {
        $start = (int) (microtime(true) * 1000);
        $url = rtrim($this->baseUrl, '/') . '/chat/completions';

        $response = Http::withToken($this->apiKey)
            ->timeout($options['timeout'] ?? 20)
            ->post($url, [
                'model' => $this->model,
                'temperature' => $options['temperature'] ?? 0.1,
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => $userPrompt],
                ],
            ]);

        if (! $response->successful()) {
            throw new RuntimeException("OpenAI API error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['choices'][0]['message']['content'] ?? '{}';
        $decoded = json_decode($text, true);

        $inputTokens = (int) ($data['usage']['prompt_tokens'] ?? 0);
        $outputTokens = (int) ($data['usage']['completion_tokens'] ?? 0);
        $cost = ($inputTokens * 0.00000015) + ($outputTokens * 0.00000060);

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
            'messages' => $messages,
        ];
        if (! empty($tools)) {
            $payload['tools'] = $tools;
        }

        $response = Http::withToken($this->apiKey)
            ->timeout($options['timeout'] ?? 25)
            ->post(rtrim($this->baseUrl, '/') . '/chat/completions', $payload);

        if (! $response->successful()) {
            throw new RuntimeException("OpenAI chat error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['choices'][0]['message']['content'] ?? '';
        $inputTokens = (int) ($data['usage']['prompt_tokens'] ?? 0);
        $outputTokens = (int) ($data['usage']['completion_tokens'] ?? 0);

        return new AiResponse(
            content: $text,
            json: null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: $inputTokens,
            outputTokens: $outputTokens,
            latencyMs: (int) (microtime(true) * 1000) - $start,
            estimatedCostUsd: round(($inputTokens * 0.00000015) + ($outputTokens * 0.00000060), 6),
            raw: $data,
        );
    }
}
