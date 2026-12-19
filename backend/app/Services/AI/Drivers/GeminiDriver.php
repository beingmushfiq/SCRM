<?php

namespace App\Services\AI\Drivers;

use App\Services\AI\AiResponse;
use App\Services\AI\Contracts\LlmDriverInterface;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GeminiDriver implements LlmDriverInterface
{
    public function __construct(
        private string $apiKey,
        private string $model = 'gemini-2.5-flash',
        private string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta',
    ) {}

    public function provider(): string
    {
        return 'gemini';
    }

    public function generateJson(
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = []
    ): AiResponse {
        $start = (int) (microtime(true) * 1000);
        $url = rtrim($this->baseUrl, '/') . "/models/{$this->model}:generateContent?key={$this->apiKey}";

        $generationConfig = [
            'temperature' => $options['temperature'] ?? 0.1,
            'responseMimeType' => 'application/json',
        ];

        if (! empty($schema)) {
            $generationConfig['responseSchema'] = $schema;
        }

        $response = Http::timeout($options['timeout'] ?? 20)->post($url, [
            'systemInstruction' => [
                'parts' => [['text' => $systemPrompt]],
            ],
            'contents' => [
                ['role' => 'user', 'parts' => [['text' => $userPrompt]]],
            ],
            'generationConfig' => $generationConfig,
        ]);

        if (! $response->successful()) {
            throw new RuntimeException("Gemini API error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '{}';
        $decoded = json_decode($text, true);

        $inputTokens = (int) ($data['usageMetadata']['promptTokenCount'] ?? 0);
        $outputTokens = (int) ($data['usageMetadata']['candidatesTokenCount'] ?? 0);
        $latencyMs = (int) (microtime(true) * 1000) - $start;

        // Approximate Gemini Flash pricing ($0.15 / 1M in, $0.60 / 1M out)
        $cost = ($inputTokens * 0.00000015) + ($outputTokens * 0.00000060);

        return new AiResponse(
            content: $text,
            json: is_array($decoded) ? $decoded : null,
            provider: $this->provider(),
            model: $this->model,
            inputTokens: $inputTokens,
            outputTokens: $outputTokens,
            latencyMs: $latencyMs,
            estimatedCostUsd: round($cost, 6),
            raw: $data,
        );
    }

    public function chatWithTools(array $messages, array $tools = [], array $options = []): AiResponse
    {
        $start = (int) (microtime(true) * 1000);
        $url = rtrim($this->baseUrl, '/') . "/models/{$this->model}:generateContent?key={$this->apiKey}";

        $contents = array_map(fn ($m) => [
            'role' => ($m['role'] ?? 'user') === 'assistant' ? 'model' : 'user',
            'parts' => [['text' => (string) ($m['content'] ?? '')]],
        ], $messages);

        $payload = ['contents' => $contents];
        if (! empty($tools)) {
            $payload['tools'] = [['functionDeclarations' => $tools]];
        }

        $response = Http::timeout($options['timeout'] ?? 25)->post($url, $payload);
        if (! $response->successful()) {
            throw new RuntimeException("Gemini chat error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        $inputTokens = (int) ($data['usageMetadata']['promptTokenCount'] ?? 0);
        $outputTokens = (int) ($data['usageMetadata']['candidatesTokenCount'] ?? 0);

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
