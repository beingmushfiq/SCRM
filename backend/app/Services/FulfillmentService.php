<?php

namespace App\Services;

use App\Models\Exchange;
use App\Models\Order;
use App\Models\ReturnOrder;

class FulfillmentService
{
    public function index(array $filters = [])
    {
        $query = Order::with(['customer', 'agent']);

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['assigned_fulfillment'])) {
            $query->where('assigned_fulfillment', $filters['assigned_fulfillment']);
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

    public function updateStatus(int $orderId, string $status): Order
    {
        $order = Order::findOrFail($orderId);
        $order->update(['status' => $status]);
        return $order->fresh(['customer', 'agent', 'fulfillment']);
    }

    public function createReturn(array $data): ReturnOrder
    {
        return ReturnOrder::create($data);
    }

    public function updateReturn(int $id, array $data): ReturnOrder
    {
        $return = ReturnOrder::findOrFail($id);
        $return->update($data);
        return $return->fresh('order');
    }

    public function createExchange(array $data): Exchange
    {
        return Exchange::create($data);
    }

    public function updateExchange(int $id, array $data): Exchange
    {
        $exchange = Exchange::findOrFail($id);
        $exchange->update($data);
        return $exchange->fresh('order');
    }
}
