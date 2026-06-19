<?php

namespace App\Services;

use App\Models\Customer;
use Illuminate\Support\Facades\DB;

class CustomerService
{
    public function index(array $filters = [])
    {
        $query = Customer::with('creator');

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('customer_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('district', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['district'])) {
            $query->where('district', $filters['district']);
        }

        if (!empty($filters['created_by'])) {
            $query->where('created_by', $filters['created_by']);
        }

        $perPage = $filters['per_page'] ?? 15;

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Customer
    {
        return Customer::create($data);
    }

    public function show(int $id): Customer
    {
        return Customer::with(['creator', 'orders'])->findOrFail($id);
    }

    public function update(int $id, array $data): Customer
    {
        $customer = Customer::findOrFail($id);
        $customer->update($data);
        return $customer->fresh();
    }

    public function destroy(int $id): bool
    {
        $customer = Customer::findOrFail($id);
        return $customer->delete();
    }

    public function checkDuplicate(array $data): ?Customer
    {
        $query = Customer::where('phone', $data['phone']);

        if (!empty($data['id'])) {
            $query->where('id', '!=', $data['id']);
        }

        return $query->first();
    }

    public function timeline(int $id): array
    {
        $customer = Customer::findOrFail($id);
        $orders = $customer->orders()
            ->with(['agent', 'fulfillment'])
            ->latest()
            ->get()
            ->map(function ($order) {
                return [
                    'id' => $order->id,
                    'type' => 'order',
                    'product_name' => $order->product_name,
                    'price' => $order->price,
                    'status' => $order->status,
                    'source' => $order->source,
                    'created_at' => $order->created_at,
                ];
            });

        return [
            'customer' => $customer,
            'timeline' => $orders,
        ];
    }
}
