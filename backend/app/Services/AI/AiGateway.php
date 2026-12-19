<?php

namespace App\Services\AI;

use App\Models\AiProviderConfig;
use App\Models\AiUsageLog;
use App\Models\Tenant;
use App\Services\AI\Contracts\LlmDriverInterface;
use App\Services\AI\Drivers\AnthropicDriver;
use App\Services\AI\Drivers\GeminiDriver;
use App\Services\AI\Drivers\OllamaDriver;
use App\Services\AI\Drivers\OpenAiDriver;
use Illuminate\Support\Facades\Auth;

class AiGateway
{
    public function hasActiveProvider(?int $tenantId = null): bool
    {
        return ! empty($this->resolveDriverChain($tenantId ?? $this->currentTenantId()));
    }

    /**
     * @param  array<string, mixed>  $schema
     * @param  array<string, mixed>  $options
     */
    public function generateJson(
        string $feature,
        string $systemPrompt,
        string $userPrompt,
        array $schema = [],
        array $options = [],
        ?int $tenantId = null,
    ): ?AiResponse {
        $tenantId = $tenantId ?? $this->currentTenantId();
        $drivers = $this->resolveDriverChain($tenantId);

        if (empty($drivers)) {
            return null;
        }

        if ($this->isBudgetExceeded($tenantId)) {
            $this->recordUsage($tenantId, $feature, 'none', 'none', 0, 0, 0, 0, 'budget_exceeded', 'Monthly AI budget exceeded');
            return null;
        }

        $lastError = null;
        foreach ($drivers as $idx => $driver) {
            try {
                $response = $driver->generateJson($systemPrompt, $userPrompt, $schema, $options);
                $this->recordUsage(
                    tenantId: $tenantId,
                    feature: $feature,
                    provider: $response->provider,
                    model: $response->model,
                    inputTokens: $response->inputTokens,
                    outputTokens: $response->outputTokens,
                    costUsd: $response->estimatedCostUsd,
                    latencyMs: $response->latencyMs,
                    status: $idx === 0 ? 'success' : 'fallback',
                );

                return $response;
            } catch (\Throwable $e) {
                $lastError = $e->getMessage();
                $this->recordUsage(
                    tenantId: $tenantId,
                    feature: $feature,
                    provider: $driver->provider(),
                    model: 'configured',
                    inputTokens: 0,
                    outputTokens: 0,
                    costUsd: 0.0,
                    latencyMs: 0,
                    status: 'error',
                    errorMessage: $lastError,
                );
            }
        }

        return null;
    }

    public function isBudgetExceeded(?int $tenantId): bool
    {
        if (! $tenantId) {
            return false;
        }

        $tenant = Tenant::find($tenantId);
        if (! $tenant || (float) $tenant->ai_budget_monthly_usd <= 0) {
            return false;
        }

        $spent = (float) AiUsageLog::withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('estimated_cost_usd');

        return $spent >= (float) $tenant->ai_budget_monthly_usd;
    }

    /**
     * @return array<int, LlmDriverInterface>
     */
    private function resolveDriverChain(?int $tenantId): array
    {
        $drivers = [];

        try {
            $configs = AiProviderConfig::withoutGlobalScopes()
                ->where('is_active', true)
                ->where(function ($q) use ($tenantId) {
                    $q->whereNull('tenant_id');
                    if ($tenantId) {
                        $q->orWhere('tenant_id', $tenantId);
                    }
                })
                ->orderByDesc('tenant_id')
                ->orderByDesc('is_default')
                ->orderBy('priority')
                ->get();

            foreach ($configs as $config) {
                $driver = $this->makeDriverFromConfig($config);
                if ($driver) {
                    $drivers[] = $driver;
                }
            }
        } catch (\Throwable) {
            // Table may not exist during early bootstrap
        }

        // Environment fallbacks if no DB configs are stored
        if ($geminiKey = config('services.gemini.api_key')) {
            $drivers[] = new GeminiDriver($geminiKey, config('services.gemini.model', 'gemini-2.5-flash'));
        }
        if ($openAiKey = config('services.openai.api_key')) {
            $drivers[] = new OpenAiDriver($openAiKey, config('services.openai.model', 'gpt-4o-mini'));
        }
        if ($anthropicKey = config('services.anthropic.api_key')) {
            $drivers[] = new AnthropicDriver($anthropicKey, config('services.anthropic.model', 'claude-3-5-haiku-latest'));
        }
        if (config('services.ollama.enabled', false)) {
            $drivers[] = new OllamaDriver(
                config('services.ollama.model', 'qwen2.5:7b'),
                config('services.ollama.base_url', 'http://127.0.0.1:11434'),
            );
        }

        return $drivers;
    }

    private function makeDriverFromConfig(AiProviderConfig $config): ?LlmDriverInterface
    {
        return match ($config->provider) {
            'gemini' => $config->api_key ? new GeminiDriver($config->api_key, $config->model, $config->base_url ?: 'https://generativelanguage.googleapis.com/v1beta') : null,
            'openai' => $config->api_key ? new OpenAiDriver($config->api_key, $config->model, $config->base_url ?: 'https://api.openai.com/v1') : null,
            'anthropic' => $config->api_key ? new AnthropicDriver($config->api_key, $config->model, $config->base_url ?: 'https://api.anthropic.com/v1') : null,
            'ollama' => new OllamaDriver($config->model, $config->base_url ?: 'http://127.0.0.1:11434'),
            default => null,
        };
    }

    private function recordUsage(
        ?int $tenantId,
        string $feature,
        string $provider,
        string $model,
        int $inputTokens,
        int $outputTokens,
        float $costUsd,
        int $latencyMs,
        string $status,
        ?string $errorMessage = null,
    ): void {
        try {
            AiUsageLog::withoutGlobalScopes()->create([
                'tenant_id' => $tenantId,
                'user_id' => Auth::id(),
                'feature' => $feature,
                'provider' => $provider,
                'model' => $model,
                'input_tokens' => $inputTokens,
                'output_tokens' => $outputTokens,
                'estimated_cost_usd' => $costUsd,
                'latency_ms' => $latencyMs,
                'status' => $status,
                'error_message' => $errorMessage,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            // Telemetry should never interrupt user workflow
        }
    }

    private function currentTenantId(): ?int
    {
        if (app()->bound('current_tenant')) {
            return app('current_tenant')?->id;
        }

        return Auth::user()?->tenant_id;
    }
}
