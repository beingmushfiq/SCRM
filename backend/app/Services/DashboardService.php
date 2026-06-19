<?php

namespace App\Services;

use App\Enums\UserRole;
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

        $baseMetrics = [
            'today_orders' => Order::whereDate('created_at', $today)->count(),
            'month_orders' => Order::whereDate('created_at', '>=', $monthStart)->count(),
            'today_revenue' => Order::whereDate('created_at', $today)->sum('price'),
            'month_revenue' => Order::whereDate('created_at', '>=', $monthStart)->sum('price'),
        ];

        return match ($role) {
            'admin' => $this->adminMetrics($baseMetrics, $monthStart),
            'agent' => $this->agentMetrics($baseMetrics, $userId, $monthStart),
            'telesales' => $this->telesalesMetrics($baseMetrics, $userId, $monthStart),
            'fulfillment' => $this->fulfillmentMetrics($baseMetrics, $userId, $monthStart),
            default => $baseMetrics,
        };
    }

    private function adminMetrics(array $base, Carbon $monthStart): array
    {
        return array_merge($base, [
            'total_users' => User::where('status', 'active')->count(),
            'total_customers' => Customer::count(),
            'total_leads' => Lead::count(),
            'pending_orders' => Order::where('status', 'new')->count(),
            'processing_orders' => Order::where('status', 'processing')->count(),
            'delivered_orders' => Order::whereDate('created_at', '>=', $monthStart)
                ->where('status', 'delivered')
                ->count(),
            'cancelled_orders' => Order::whereDate('created_at', '>=', $monthStart)
                ->where('status', 'cancelled')
                ->count(),
            'orders_by_source' => Order::whereDate('created_at', '>=', $monthStart)
                ->selectRaw('source, count(*) as count, sum(price) as revenue')
                ->groupBy('source')
                ->get(),
            'orders_by_status' => Order::whereDate('created_at', '>=', $monthStart)
                ->selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->get(),
        ]);
    }

    private function agentMetrics(array $base, int $userId, Carbon $monthStart): array
    {
        $myOrders = Order::where('assigned_agent', $userId);

        return array_merge($base, [
            'my_orders' => $myOrders->count(),
            'my_month_orders' => $myOrders->whereDate('created_at', '>=', $monthStart)->count(),
            'my_month_revenue' => $myOrders->whereDate('created_at', '>=', $monthStart)->sum('price'),
            'my_pending_orders' => $myOrders->where('status', 'new')->count(),
            'my_delivered_orders' => $myOrders->where('status', 'delivered')
                ->whereDate('created_at', '>=', $monthStart)
                ->count(),
            'recent_orders' => $myOrders->with('customer')->latest()->take(5)->get(),
        ]);
    }

    private function telesalesMetrics(array $base, int $userId, Carbon $monthStart): array
    {
        $myLeads = Lead::where('assigned_to', $userId);

        return array_merge($base, [
            'my_leads' => $myLeads->count(),
            'my_new_leads' => $myLeads->where('status', 'new')->count(),
            'my_converted_leads' => $myLeads->where('status', 'converted')
                ->whereDate('created_at', '>=', $monthStart)
                ->count(),
            'today_calls' => \App\Models\CallLog::where('telesales_id', $userId)
                ->whereDate('call_date', Carbon::today())
                ->count(),
            'month_calls' => \App\Models\CallLog::where('telesales_id', $userId)
                ->whereDate('call_date', '>=', $monthStart)
                ->count(),
        ]);
    }

    private function fulfillmentMetrics(array $base, int $userId, Carbon $monthStart): array
    {
        $myOrders = Order::where('assigned_fulfillment', $userId);

        return array_merge($base, [
            'my_assigned_orders' => $myOrders->count(),
            'my_processing_orders' => $myOrders->where('status', 'processing')->count(),
            'my_packed_orders' => $myOrders->where('status', 'packed')->count(),
            'my_shipped_orders' => $myOrders->where('status', 'shipped')->count(),
            'my_delivered_orders' => $myOrders->where('status', 'delivered')
                ->whereDate('created_at', '>=', $monthStart)
                ->count(),
            'recent_orders' => $myOrders->with('customer')->latest()->take(5)->get(),
        ]);
    }
}
