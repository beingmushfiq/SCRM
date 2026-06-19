<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;

class ReportService
{
    public function sales(array $filters = []): array
    {
        $query = Order::query();

        if (!empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['assigned_agent'])) {
            $query->where('assigned_agent', $filters['assigned_agent']);
        }

        $orders = $query->get();

        return [
            'total_orders' => $orders->count(),
            'total_revenue' => $orders->sum('price'),
            'delivered_orders' => $orders->where('status', 'delivered')->count(),
            'delivered_revenue' => $orders->where('status', 'delivered')->sum('price'),
            'pending_orders' => $orders->whereIn('status', ['new', 'confirmed', 'processing'])->count(),
            'cancelled_orders' => $orders->where('status', 'cancelled')->count(),
            'daily_breakdown' => $orders->groupBy(function ($order) {
                return $order->created_at->format('Y-m-d');
            })->map(function ($dayOrders) {
                return [
                    'count' => $dayOrders->count(),
                    'revenue' => $dayOrders->sum('price'),
                ];
            }),
        ];
    }

    public function employees(array $filters = []): array
    {
        $query = User::where('status', 'active');

        if (!empty($filters['role'])) {
            $query->where('role', $filters['role']);
        }

        $users = $query->get();

        $dateFrom = $filters['date_from'] ?? now()->startOfMonth()->toDateString();
        $dateTo = $filters['date_to'] ?? now()->endOfMonth()->toDateString();

        return $users->map(function ($user) use ($dateFrom, $dateTo) {
            $orders = Order::where(function ($q) use ($user) {
                $q->where('assigned_agent', $user->id)
                    ->orWhere('assigned_fulfillment', $user->id);
            })
                ->whereBetween('created_at', [$dateFrom, $dateTo])
                ->get();

            return [
                'user' => $user,
                'total_orders' => $orders->count(),
                'total_revenue' => $orders->sum('price'),
                'delivered_orders' => $orders->where('status', 'delivered')->count(),
            ];
        });
    }

    public function orders(array $filters = []): array
    {
        $query = Order::with(['customer', 'agent', 'fulfillment']);

        if (!empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }

        $perPage = $filters['per_page'] ?? 15;

        return $query->latest()->paginate($perPage)->toArray();
    }

    public function telesales(array $filters = []): array
    {
        $query = User::where('role', 'telesales');

        if (!empty($filters['date_from'])) {
            $dateFrom = $filters['date_from'];
            $dateTo = $filters['date_to'] ?? now()->toDateString();
        } else {
            $dateFrom = now()->startOfMonth()->toDateString();
            $dateTo = now()->endOfMonth()->toDateString();
        }

        $telesalesUsers = $query->get();

        return $telesalesUsers->map(function ($user) use ($dateFrom, $dateTo) {
            $callLogs = $user->callLogs()
                ->whereBetween('call_date', [$dateFrom, $dateTo])
                ->get();

            return [
                'user' => $user,
                'total_calls' => $callLogs->count(),
                'successful_calls' => $callLogs->where('call_status', 'success')->count(),
                'total_duration' => $callLogs->sum('call_duration'),
                'follow_ups' => $callLogs->where('call_status', 'follow_up')->count(),
            ];
        });
    }

    public function export(string $type, array $filters = []): array
    {
        return match ($type) {
            'sales' => $this->sales($filters),
            'employees' => $this->employees($filters),
            'orders' => $this->orders($filters),
            'telesales' => $this->telesales($filters),
            default => [],
        };
    }
}
