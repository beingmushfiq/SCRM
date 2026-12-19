<?php

namespace App\Services;

use App\Models\Exchange;
use App\Models\Order;
use App\Models\ReturnOrder;

class FulfillmentService
{
    public function __construct(
        private OrderService $orderService,
        private NotificationService $notificationService,
    ) {}

    public function index(array $filters = [])
    {
        $query = Order::with(['customer', 'agent', 'fulfillment']);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['assigned_agent'])) {
            $query->where('assigned_agent', $filters['assigned_agent']);
        }

        if (! empty($filters['assigned_fulfillment'])) {
            $query->where('assigned_fulfillment', $filters['assigned_fulfillment']);
        }

        if (! empty($filters['date_from'])) {
            $query->whereDate('created_at', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to'])) {
            $query->whereDate('created_at', '<=', $filters['date_to']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($outer) use ($search) {
                $outer->whereHas('customer', function ($q) use ($search) {
                    $q->where('customer_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                })->orWhere('product_name', 'like', "%{$search}%");
            });
        }

        $perPage = (int) ($filters['per_page'] ?? 100);

        return $query->latest()->paginate($perPage);
    }

    public function updateStatus(int $orderId, string $status, int $userId): Order
    {
        return $this->orderService->updateStatus($orderId, $status, $userId);
    }

    public function listReturns(array $filters = [])
    {
        $query = ReturnOrder::with(['order.customer', 'creator']);

        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('reason', 'like', "%{$search}%")
                    ->orWhere('resolution', 'like', "%{$search}%")
                    ->orWhere('order_id', 'like', "%{$search}%");
            });
        }

        return $query->latest()->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function createReturn(array $data): ReturnOrder
    {
        $return = ReturnOrder::create($data);
        $order = Order::find($data['order_id']);

        if ($order && $order->assigned_agent) {
            $this->notificationService->create([
                'user_id' => $order->assigned_agent,
                'title' => "Return Requested (Order #{$order->id})",
                'message' => $data['reason'],
            ]);
        }

        return $return->load(['order.customer', 'creator']);
    }

    public function updateReturn(int $id, array $data): ReturnOrder
    {
        $return = ReturnOrder::findOrFail($id);
        $return->update($data);

        if (($data['status'] ?? null) === 'completed' && $return->order) {
            $this->orderService->updateStatus($return->order_id, 'returned', (int) (auth()->id() ?? $return->created_by));
        }

        return $return->fresh(['order.customer', 'creator']);
    }

    public function listExchanges(array $filters = [])
    {
        $query = Exchange::with(['order.customer', 'creator']);

        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('reason', 'like', "%{$search}%")
                    ->orWhere('resolution', 'like', "%{$search}%")
                    ->orWhere('order_id', 'like', "%{$search}%");
            });
        }

        return $query->latest()->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function createExchange(array $data): Exchange
    {
        $exchange = Exchange::create($data);
        $order = Order::find($data['order_id']);

        if ($order && $order->assigned_agent) {
            $this->notificationService->create([
                'user_id' => $order->assigned_agent,
                'title' => "Exchange Requested (Order #{$order->id})",
                'message' => $data['reason'],
            ]);
        }

        return $exchange->load(['order.customer', 'creator']);
    }

    public function updateExchange(int $id, array $data): Exchange
    {
        $exchange = Exchange::findOrFail($id);
        $exchange->update($data);

        if (($data['status'] ?? null) === 'completed' && $exchange->order) {
            $this->orderService->updateStatus($exchange->order_id, 'exchanged', (int) (auth()->id() ?? $exchange->created_by));
        }

        return $exchange->fresh(['order.customer', 'creator']);
    }
}
