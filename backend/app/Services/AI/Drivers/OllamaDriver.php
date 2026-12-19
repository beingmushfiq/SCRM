<?php

namespace App\Services\AI\Drivers;

use App\Services\AI\AiResponse;
use App\Services\AI\Contracts\LlmDriverInterface;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OllamaDriver implements LlmDriverInterface
{
    public function __construct(
        private string $model = 'qwen2.5:7b',
        private string $baseUrl = 'http://127.0.0.1:11434',
    ) {}

    public function provider(): string
    {
        return 'ollama';
    }

    public function generateJson(
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = []
    ): AiResponse {
        $start = (int) (microtime(true) * 1000);

        $response = Http::timeout($options['timeout'] ?? 30)->post(rtrim($this->baseUrl, '/') . '/api/chat', [
            'model' => $this->model,
            'format' => 'json',
            'stream' => false,
            'messages' => [
                ['role' => 'system', 'content' => $systemPrompt],
                ['role' => 'user', 'content' => $userPrompt],
            ],
        ]);

        if (! $response->successful()) {
            throw new RuntimeException("Ollama error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['message']['content'] ?? '{}';
        $decoded = json_decode($text, true);

        return new AiResponse(
            content: $text,
            json: is_array($decoded) ? $decoded : null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: (int) ($data['prompt_eval_count'] ?? 0),
            outputTokens: (int) ($data['eval_count'] ?? 0),
            latencyMs: (int) (microtime(true) * 1000) - $start,
            estimatedCostUsd: 0.0,
            raw: $data,
        );
    }

    public function chatWithTools(array $messages, array $tools = [], array $options = []): AiResponse
    {
        $start = (int) (microtime(true) * 1000);
        $payload = [
            'model' => $this->model,
            'stream' => false,
            'messages' => $messages,
        ];
        if (! empty($tools)) {
            $payload['tools'] = $tools;
        }

        $response = Http::timeout($options['timeout'] ?? 30)->post(rtrim($this->baseUrl, '/') . '/api/chat', $payload);
        if (! $response->successful()) {
            throw new RuntimeException("Ollama chat error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();

        return new AiResponse(
            content: $data['message']['content'] ?? '',
            json: null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: (int) ($data['prompt_eval_count'] ?? 0),
            outputTokens: (int) ($data['eval_count'] ?? 0),
            latencyMs: (int) (microtime(true) * 1000) - $start,
            estimatedCostUsd: 0.0,
            raw: $data,
        );
    }
}
