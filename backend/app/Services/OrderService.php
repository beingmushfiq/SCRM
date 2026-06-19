<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderHistory;

class OrderService
{
    public function index(array $filters = [])
    {
        $query = Order::with(['customer', 'agent', 'fulfillment']);

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }

        if (!empty($filters['assigned_agent'])) {
            $query->where('assigned_agent', $filters['assigned_agent']);
        }

        if (!empty($filters['assigned_fulfillment'])) {
            $query->where('assigned_fulfillment', $filters['assigned_fulfillment']);
        }

        if (!empty($filters['customer_id'])) {
            $query->where('customer_id', $filters['customer_id']);
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->whereHas('customer', function ($q) use ($search) {
                $q->where('customer_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            })->orWhere('product_name', 'like', "%{$search}%");
        }

        $perPage = $filters['per_page'] ?? 15;

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Order
    {
        return Order::create($data);
    }

    public function show(int $id): Order
    {
        return Order::with(['customer', 'agent', 'fulfillment', 'histories.updater', 'return', 'exchange'])->findOrFail($id);
    }

    public function update(int $id, array $data): Order
    {
        $order = Order::findOrFail($id);
        $order->update($data);
        return $order->fresh(['customer', 'agent', 'fulfillment']);
    }

    public function updateStatus(int $id, string $status, int $userId): Order
    {
        $order = Order::findOrFail($id);
        $oldStatus = $order->status;

        $order->update(['status' => $status]);

        OrderHistory::create([
            'order_id' => $order->id,
            'old_status' => $oldStatus,
            'new_status' => $status,
            'updated_by' => $userId,
        ]);

        return $order->fresh(['customer', 'agent', 'fulfillment']);
    }

    public function extract(string $text): array
    {
        $orderExtractionService = app(OrderExtractionService::class);
        return $orderExtractionService->extract($text);
    }
}
