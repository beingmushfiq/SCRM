<?php

namespace App\Services\AI\Contracts;

use App\Services\AI\AiResponse;

interface LlmDriverInterface
{
    public function provider(): string;

    /**
     * @param  array<string, mixed>  $schema
     * @param  array<string, mixed>  $options
     */
    public function generateJson(
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = []
    ): AiResponse;

    /**
     * @param  array<int, array<string, mixed>>  $messages
     * @param  array<int, array<string, mixed>>  $tools
     * @param  array<string, mixed>  $options
     */
    public function chatWithTools(
        array $messages,
        array $tools = [],
        array $options = []
    ): AiResponse;
}
