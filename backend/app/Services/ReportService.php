<?php

namespace App\Services;

use App\Models\CallLog;
use App\Models\Customer;
use App\Models\Order;
use App\Models\ReturnOrder;
use App\Models\User;
use Carbon\Carbon;

class ReportService
{
    public function summary(): array
    {
        $monthStart = Carbon::now()->startOfMonth();
        $totalOrders = Order::count();
        $returnedCount = ReturnOrder::count();

        return [
            'total_orders' => $totalOrders,
            'total_customers' => Customer::count(),
            'total_revenue' => (float) Order::sum('price'),
            'total_calls' => CallLog::count(),
            'monthly_orders' => Order::whereDate('created_at', '>=', $monthStart)->count(),
            'monthly_revenue' => (float) Order::whereDate('created_at', '>=', $monthStart)->sum('price'),
            'return_rate' => $totalOrders > 0 ? round(($returnedCount / $totalOrders) * 100, 2) : 0,
        ];
    }

    public function sales(array $filters = []): array
    {
        $query = Order::query();

        if (! empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['assigned_agent'])) {
            $query->where('assigned_agent', $filters['assigned_agent']);
        }

        $orders = $query->get();

        $statusValue = fn (Order $o) => $o->status instanceof \BackedEnum ? $o->status->value : $o->status;

        $daily = $orders->groupBy(fn (Order $order) => $order->created_at->format('Y-m-d'))
            ->sortKeys()
            ->map(fn ($dayOrders, $date) => [
                'date' => $date,
                'count' => $dayOrders->count(),
                'revenue' => (float) $dayOrders->sum('price'),
            ])
            ->values()
            ->all();

        return [
            'total_orders' => $orders->count(),
            'total_revenue' => (float) $orders->sum('price'),
            'delivered_orders' => $orders->filter(fn ($o) => $statusValue($o) === 'delivered')->count(),
            'delivered_revenue' => (float) $orders->filter(fn ($o) => $statusValue($o) === 'delivered')->sum('price'),
            'pending_orders' => $orders->filter(fn ($o) => in_array($statusValue($o), ['new', 'confirmed', 'processing'], true))->count(),
            'cancelled_orders' => $orders->filter(fn ($o) => $statusValue($o) === 'cancelled')->count(),
            'daily_breakdown' => $daily,
        ];
    }

    public function employees(array $filters = []): array
    {
        $query = User::forCurrentTenant()->where('status', 'active');

        if (! empty($filters['role'])) {
            $query->where('role', $filters['role']);
        }

        $dateFrom = $filters['date_from'] ?? now()->startOfMonth()->toDateString();
        $dateTo = $filters['date_to'] ?? now()->endOfMonth()->toDateString();

        return $query->get()->map(function (User $user) use ($dateFrom, $dateTo) {
            $orders = Order::where(function ($q) use ($user) {
                $q->where('assigned_agent', $user->id)
                    ->orWhere('assigned_fulfillment', $user->id);
            })
                ->whereDate('created_at', '>=', $dateFrom)
                ->whereDate('created_at', '<=', $dateTo)
                ->get();

            $delivered = $orders->filter(fn ($o) => ($o->status?->value ?? $o->status) === 'delivered')->count();

            return [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role?->value ?? $user->role,
                ],
                'total_orders' => $orders->count(),
                'total_revenue' => (float) $orders->sum('price'),
                'delivered_orders' => $delivered,
            ];
        })->values()->all();
    }

    public function orders(array $filters = []): array
    {
        $query = Order::with(['customer', 'agent', 'fulfillment']);

        if (! empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }

        $perPage = (int) ($filters['per_page'] ?? 50);

        return $query->latest()->paginate($perPage)->toArray();
    }

    public function telesales(array $filters = []): array
    {
        $query = User::forCurrentTenant()->where('role', 'telesales');

        $dateFrom = $filters['date_from'] ?? now()->startOfMonth()->toDateString();
        $dateTo = $filters['date_to'] ?? now()->endOfMonth()->toDateString();

        return $query->get()->map(function (User $user) use ($dateFrom, $dateTo) {
            $callLogs = $user->callLogs()
                ->whereDate('call_date', '>=', $dateFrom)
                ->whereDate('call_date', '<=', $dateTo)
                ->get();

            $statusValue = fn ($c) => $c->call_status instanceof \BackedEnum ? $c->call_status->value : $c->call_status;

            return [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                ],
                'total_calls' => $callLogs->count(),
                'successful_calls' => $callLogs->filter(fn ($c) => in_array($statusValue($c), ['success', 'confirmed'], true))->count(),
                'total_duration' => (int) $callLogs->sum('call_duration'),
                'follow_ups' => $callLogs->filter(fn ($c) => $statusValue($c) === 'follow_up')->count(),
            ];
        })->values()->all();
    }

    /**
     * Build flat tabular rows + headings for CSV/Excel/PDF exports.
     *
     * @return array{headings: array<int, string>, rows: array<int, array<int, mixed>>, title: string}
     */
    public function exportTable(string $type, array $filters = []): array
    {
        return match ($type) {
            'sales' => [
                'title' => 'Sales Report',
                'headings' => ['Date', 'Orders', 'Revenue (BDT)'],
                'rows' => collect($this->sales($filters)['daily_breakdown'])
                    ->map(fn ($r) => [$r['date'], $r['count'], $r['revenue']])
                    ->values()
                    ->all(),
            ],
            'employees' => [
                'title' => 'Employee Performance Report',
                'headings' => ['Name', 'Email', 'Role', 'Total Orders', 'Delivered Orders', 'Total Revenue (BDT)'],
                'rows' => collect($this->employees($filters))
                    ->map(fn ($r) => [$r['user']['name'], $r['user']['email'], $r['user']['role'], $r['total_orders'], $r['delivered_orders'], $r['total_revenue']])
                    ->values()
                    ->all(),
            ],
            'telesales' => [
                'title' => 'Telesales Report',
                'headings' => ['Name', 'Email', 'Total Calls', 'Successful Calls', 'Follow-ups', 'Total Duration (s)'],
                'rows' => collect($this->telesales($filters))
                    ->map(fn ($r) => [$r['user']['name'], $r['user']['email'], $r['total_calls'], $r['successful_calls'], $r['follow_ups'], $r['total_duration']])
                    ->values()
                    ->all(),
            ],
            'orders' => [
                'title' => 'Orders Report',
                'headings' => ['ID', 'Customer', 'Phone', 'Product', 'Qty', 'Price (BDT)', 'Status', 'Source', 'Risk Level', 'Created At'],
                'rows' => collect($this->orders(array_merge($filters, ['per_page' => 500]))['data'])
                    ->map(fn ($o) => [
                        $o['id'],
                        $o['customer']['customer_name'] ?? '-',
                        $o['customer']['phone'] ?? '-',
                        $o['product_name'],
                        $o['quantity'],
                        $o['price'],
                        $o['status'],
                        $o['source'],
                        $o['risk_level'] ?? 'low',
                        $o['created_at'],
                    ])
                    ->values()
                    ->all(),
            ],
            default => ['title' => 'Report', 'headings' => [], 'rows' => []],
        };
    }
}
