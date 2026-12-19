<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiProviderConfig;
use App\Models\AiUsageLog;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiSettingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $tenant = Tenant::find($tenantId);

        $configs = AiProviderConfig::where('tenant_id', $tenantId)
            ->orderBy('priority')
            ->get()
            ->map(fn (AiProviderConfig $c) => [
                'id' => $c->id,
                'provider' => $c->provider,
                'model' => $c->model,
                'base_url' => $c->base_url,
                'is_default' => $c->is_default,
                'is_active' => $c->is_active,
                'priority' => $c->priority,
                'has_api_key' => ! empty($c->api_key),
                'updated_at' => $c->updated_at?->toISOString(),
            ]);

        $monthLogs = AiUsageLog::where('tenant_id', $tenantId)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year);

        return response()->json([
            'success' => true,
            'data' => [
                'monthly_budget_usd' => (float) ($tenant?->ai_budget_monthly_usd ?? 0),
                'monthly_spent_usd' => (float) (clone $monthLogs)->sum('estimated_cost_usd'),
                'monthly_requests' => (clone $monthLogs)->count(),
                'monthly_input_tokens' => (int) (clone $monthLogs)->sum('input_tokens'),
                'monthly_output_tokens' => (int) (clone $monthLogs)->sum('output_tokens'),
                'providers' => $configs,
                'recent_logs' => AiUsageLog::where('tenant_id', $tenantId)
                    ->latest('created_at')
                    ->take(20)
                    ->get(),
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'monthly_budget_usd' => 'sometimes|numeric|min:0',
            'provider' => 'sometimes|string|in:gemini,openai,anthropic,ollama',
            'model' => 'sometimes|string|max:120',
            'api_key' => 'nullable|string|max:500',
            'base_url' => 'nullable|url|max:255',
            'is_default' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
            'priority' => 'sometimes|integer|min:1|max:100',
        ]);

        $tenantId = $request->user()->tenant_id;

        if (isset($data['monthly_budget_usd']) && $tenantId) {
            Tenant::where('id', $tenantId)->update([
                'ai_budget_monthly_usd' => $data['monthly_budget_usd'],
            ]);
        }

        if (isset($data['provider'])) {
            if (! empty($data['is_default'])) {
                AiProviderConfig::where('tenant_id', $tenantId)->update(['is_default' => false]);
            }

            $existing = AiProviderConfig::where('tenant_id', $tenantId)
                ->where('provider', $data['provider'])
                ->first();

            $payload = [
                'tenant_id' => $tenantId,
                'provider' => $data['provider'],
                'model' => $data['model'] ?? ($existing?->model ?? 'gemini-2.5-flash'),
                'base_url' => $data['base_url'] ?? $existing?->base_url,
                'is_default' => $data['is_default'] ?? ($existing?->is_default ?? false),
                'is_active' => $data['is_active'] ?? ($existing?->is_active ?? true),
                'priority' => $data['priority'] ?? ($existing?->priority ?? 10),
            ];

            if (! empty($data['api_key'])) {
                $payload['api_key'] = $data['api_key'];
            }

            AiProviderConfig::updateOrCreate(
                ['tenant_id' => $tenantId, 'provider' => $data['provider']],
                $payload
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'AI settings updated successfully',
        ]);
    }
}
