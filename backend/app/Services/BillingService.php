<?php

namespace App\Services;

use App\Models\AiUsageLog;
use App\Models\Order;
use App\Models\Tenant;
use App\Models\TenantInvoice;
use App\Models\User;

class BillingService
{
    public const PLANS = [
        'starter' => [
            'id' => 'starter',
            'name' => 'Starter',
            'price_usd' => 19,
            'seats' => 5,
            'monthly_orders' => 500,
            'ai_budget_usd' => 5,
        ],
        'growth' => [
            'id' => 'growth',
            'name' => 'Growth',
            'price_usd' => 49,
            'seats' => 20,
            'monthly_orders' => 3000,
            'ai_budget_usd' => 25,
        ],
        'enterprise' => [
            'id' => 'enterprise',
            'name' => 'Enterprise',
            'price_usd' => 129,
            'seats' => 100,
            'monthly_orders' => 25000,
            'ai_budget_usd' => 100,
        ],
    ];

    public function overview(Tenant $tenant): array
    {
        $planKey = array_key_exists($tenant->plan, self::PLANS) ? $tenant->plan : 'starter';
        $plan = self::PLANS[$planKey];

        $seatsUsed = User::where('tenant_id', $tenant->id)->where('status', 'active')->count();
        $ordersUsed = Order::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->count();
        $aiSpent = (float) AiUsageLog::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('estimated_cost_usd');

        return [
            'current_plan' => $plan,
            'plans' => array_values(self::PLANS),
            'usage' => [
                'seats' => ['used' => $seatsUsed, 'limit' => $plan['seats'], 'pct' => min(100, round(($seatsUsed / max(1, $plan['seats'])) * 100, 1))],
                'monthly_orders' => ['used' => $ordersUsed, 'limit' => $plan['monthly_orders'], 'pct' => min(100, round(($ordersUsed / max(1, $plan['monthly_orders'])) * 100, 1))],
                'ai_budget_usd' => ['used' => round($aiSpent, 4), 'limit' => (float) $tenant->ai_budget_monthly_usd, 'pct' => min(100, round(($aiSpent / max(0.01, (float) $tenant->ai_budget_monthly_usd)) * 100, 1))],
            ],
            'invoices' => TenantInvoice::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->latest()
                ->take(20)
                ->get(),
        ];
    }

    public function switchPlan(Tenant $tenant, string $planKey): TenantInvoice
    {
        $plan = self::PLANS[$planKey];

        $invoice = TenantInvoice::withoutGlobalScopes()->create([
            'tenant_id' => $tenant->id,
            'plan' => $planKey,
            'amount_usd' => $plan['price_usd'],
            'status' => 'pending',
            'period_start' => now()->toDateString(),
            'period_end' => now()->addMonth()->toDateString(),
            'note' => "Plan switch to {$plan['name']}",
        ]);

        $tenant->update([
            'plan' => $planKey,
            'ai_budget_monthly_usd' => $plan['ai_budget_usd'],
        ]);

        return $invoice;
    }
}
