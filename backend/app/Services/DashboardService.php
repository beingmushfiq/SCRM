<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\CallLog;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;

class DashboardService
{
    public function getMetrics(int $userId, string $role): array
    {
        $today = Carbon::today();
        $monthStart = Carbon::now()->startOfMonth();

        return match ($role) {
            'admin' => $this->adminMetrics($today, $monthStart),
            'agent' => $this->agentMetrics($userId, $today, $monthStart),
            'telesales' => $this->telesalesMetrics($userId, $today, $monthStart),
            'fulfillment' => $this->fulfillmentMetrics($userId, $today, $monthStart),
            default => [],
        };
    }

    private function adminMetrics(Carbon $today, Carbon $monthStart): array
    {
        $activeUsers = User::forCurrentTenant()->where('status', 'active')->count();
        $todayPresent = Attendance::whereDate('date', $today)
            ->whereIn('status', ['present', 'late', 'partial'])
            ->count();

        $attendancePct = $activeUsers > 0
            ? round(($todayPresent / $activeUsers) * 100, 1)
            : 0;

        $dailyTrend = collect(range(6, 0))->map(function (int $daysAgo) {
            $date = Carbon::today()->subDays($daysAgo);
            return [
                'date' => $date->toDateString(),
                'label' => $date->format('D'),
                'orders' => Order::whereDate('created_at', $date)->count(),
                'revenue' => (float) Order::whereDate('created_at', $date)->sum('price'),
            ];
        })->values()->all();

        return [
            'role' => 'admin',
            'today_orders' => Order::whereDate('created_at', $today)->count(),
            'month_orders' => Order::whereDate('created_at', '>=', $monthStart)->count(),
            'today_revenue' => (float) Order::whereDate('created_at', $today)->sum('price'),
            'month_revenue' => (float) Order::whereDate('created_at', '>=', $monthStart)->sum('price'),
            'total_users' => $activeUsers,
            'total_customers' => Customer::count(),
            'total_orders' => Order::count(),
            'total_leads' => Lead::count(),
            'today_calls' => CallLog::whereDate('call_date', $today)->count(),
            'pending_orders' => Order::where('status', 'new')->count(),
            'processing_orders' => Order::where('status', 'processing')->count(),
            'high_risk_orders' => Order::whereIn('risk_level', ['high', 'critical'])->count(),
            'attendance_percentage' => $attendancePct,
            'delivered_orders' => Order::whereDate('created_at', '>=', $monthStart)
                ->where('status', 'delivered')
                ->count(),
            'cancelled_orders' => Order::whereDate('created_at', '>=', $monthStart)
                ->where('status', 'cancelled')
                ->count(),
            'orders_by_source' => Order::selectRaw('source, count(*) as count, sum(price) as revenue')
                ->groupBy('source')
                ->get(),
            'orders_by_status' => Order::selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->get(),
            'daily_trend' => $dailyTrend,
            'recent_orders' => Order::with('customer')->latest()->take(5)->get(),
        ];
    }

    private function agentMetrics(int $userId, Carbon $today, Carbon $monthStart): array
    {
        $base = Order::where('assigned_agent', $userId);

        $dailyTrend = collect(range(6, 0))->map(function (int $daysAgo) use ($userId) {
            $date = Carbon::today()->subDays($daysAgo);
            return [
                'date' => $date->toDateString(),
                'label' => $date->format('D'),
                'orders' => Order::where('assigned_agent', $userId)->whereDate('created_at', $date)->count(),
                'revenue' => (float) Order::where('assigned_agent', $userId)->whereDate('created_at', $date)->sum('price'),
            ];
        })->values()->all();

        return [
            'role' => 'agent',
            'today_orders' => (clone $base)->whereDate('created_at', $today)->count(),
            'today_revenue' => (float) (clone $base)->whereDate('created_at', $today)->sum('price'),
            'my_orders' => (clone $base)->count(),
            'my_month_orders' => (clone $base)->whereDate('created_at', '>=', $monthStart)->count(),
            'my_month_revenue' => (float) (clone $base)->whereDate('created_at', '>=', $monthStart)->sum('price'),
            'my_pending_orders' => (clone $base)->where('status', 'new')->count(),
            'my_delivered_orders' => (clone $base)
                ->where('status', 'delivered')
                ->whereDate('created_at', '>=', $monthStart)
                ->count(),
            'high_risk_orders' => (clone $base)->whereIn('risk_level', ['high', 'critical'])->count(),
            'daily_trend' => $dailyTrend,
            'recent_orders' => (clone $base)->with('customer')->latest()->take(5)->get(),
        ];
    }

    private function telesalesMetrics(int $userId, Carbon $today, Carbon $monthStart): array
    {
        $leadsBase = Lead::where('assigned_to', $userId);
        $callsBase = CallLog::where('telesales_id', $userId);

        $totalCalls = (clone $callsBase)->count();
        $successfulCalls = (clone $callsBase)->whereIn('call_status', ['success', 'confirmed'])->count();
        $followUps = (clone $callsBase)->where('call_status', 'follow_up')->count();
        $avgDuration = (float) (clone $callsBase)->avg('call_duration');

        $dailyTrend = collect(range(6, 0))->map(function (int $daysAgo) use ($userId) {
            $date = Carbon::today()->subDays($daysAgo);
            return [
                'date' => $date->toDateString(),
                'label' => $date->format('D'),
                'orders' => CallLog::where('telesales_id', $userId)->whereDate('call_date', $date)->count(),
                'revenue' => CallLog::where('telesales_id', $userId)
                    ->whereDate('call_date', $date)
                    ->whereIn('call_status', ['success', 'confirmed'])
                    ->count(),
            ];
        })->values()->all();

        return [
            'role' => 'telesales',
            'my_leads' => (clone $leadsBase)->count(),
            'my_new_leads' => (clone $leadsBase)->where('status', 'new')->count(),
            'my_converted_leads' => (clone $leadsBase)->where('status', 'converted')->count(),
            'today_calls' => (clone $callsBase)->whereDate('call_date', $today)->count(),
            'month_calls' => (clone $callsBase)->whereDate('call_date', '>=', $monthStart)->count(),
            'total_calls' => $totalCalls,
            'successful_calls' => $successfulCalls,
            'conversion_rate' => $totalCalls > 0 ? round(($successfulCalls / $totalCalls) * 100, 1) : 0,
            'follow_ups_pending' => $followUps,
            'avg_call_duration' => round($avgDuration),
            'daily_trend' => $dailyTrend,
            'recent_calls' => (clone $callsBase)->with('lead')->latest('call_date')->take(10)->get(),
        ];
    }

    private function fulfillmentMetrics(int $userId, Carbon $today, Carbon $monthStart): array
    {
        $base = Order::where('assigned_fulfillment', $userId);

        $dailyTrend = collect(range(6, 0))->map(function (int $daysAgo) use ($userId) {
            $date = Carbon::today()->subDays($daysAgo);
            return [
                'date' => $date->toDateString(),
                'label' => $date->format('D'),
                'orders' => Order::where('assigned_fulfillment', $userId)->whereDate('created_at', $date)->count(),
                'revenue' => Order::where('assigned_fulfillment', $userId)
                    ->whereDate('created_at', $date)
                    ->where('status', 'delivered')
                    ->count(),
            ];
        })->values()->all();

        return [
            'role' => 'fulfillment',
            'today_orders' => (clone $base)->whereDate('created_at', $today)->count(),
            'my_assigned_orders' => (clone $base)->count(),
            'my_processing_orders' => (clone $base)->where('status', 'processing')->count(),
            'my_packed_orders' => (clone $base)->where('status', 'packed')->count(),
            'my_shipped_orders' => (clone $base)->where('status', 'shipped')->count(),
            'my_delivered_orders' => (clone $base)
                ->where('status', 'delivered')
                ->whereDate('created_at', '>=', $monthStart)
                ->count(),
            'high_risk_orders' => (clone $base)->whereIn('risk_level', ['high', 'critical'])->count(),
            'daily_trend' => $dailyTrend,
            'recent_orders' => (clone $base)->with('customer')->latest()->take(5)->get(),
        ];
    }
}
