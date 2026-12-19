<?php

namespace App\Services;

use App\Models\CallLog;
use App\Models\Customer;

class CustomerService
{
    public function index(array $filters = [])
    {
        $query = Customer::with('creator');

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('customer_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('secondary_phone', 'like', "%{$search}%")
                    ->orWhere('district', 'like', "%{$search}%")
                    ->orWhere('area', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['district'])) {
            $query->where('district', $filters['district']);
        }

        if (! empty($filters['created_by'])) {
            $query->where('created_by', $filters['created_by']);
        }

        if (! empty($filters['risk_level'])) {
            $query->where('risk_level', $filters['risk_level']);
        }

        $perPage = (int) ($filters['per_page'] ?? 15);

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Customer
    {
        $data['phone'] = $this->normalizePhone($data['phone'] ?? '') ?? $data['phone'];
        if (! empty($data['secondary_phone'])) {
            $data['secondary_phone'] = $this->normalizePhone($data['secondary_phone']);
        }

        return Customer::create($data);
    }

    public function show(int $id): Customer
    {
        return Customer::with(['creator', 'orders'])->findOrFail($id);
    }

    public function update(int $id, array $data): Customer
    {
        $customer = Customer::findOrFail($id);
        if (! empty($data['phone'])) {
            $data['phone'] = $this->normalizePhone($data['phone']) ?? $data['phone'];
        }
        $customer->update($data);

        return $customer->fresh();
    }

    public function destroy(int $id): bool
    {
        $customer = Customer::findOrFail($id);

        return (bool) $customer->delete();
    }

    public function checkDuplicate(array $data): ?Customer
    {
        $phone = $this->normalizePhone($data['phone'] ?? null);
        $excludeId = $data['id'] ?? null;

        if ($phone) {
            $query = Customer::where(function ($q) use ($phone) {
                $q->where('phone', $phone)
                    ->orWhere('secondary_phone', $phone);
            });

            if (! empty($excludeId)) {
                $query->where('id', '!=', $excludeId);
            }

            if ($exact = $query->first()) {
                return $exact;
            }
        }

        // Similarity fallback on customer_name + address
        $name = trim((string) ($data['customer_name'] ?? ''));
        $address = trim((string) ($data['address'] ?? ''));

        if ($name !== '' && mb_strlen($name) >= 3) {
            $candidatesQuery = Customer::where('customer_name', 'like', '%' . mb_substr($name, 0, 4) . '%');
            if (! empty($excludeId)) {
                $candidatesQuery->where('id', '!=', $excludeId);
            }

            foreach ($candidatesQuery->take(25)->get() as $candidate) {
                similar_text(mb_strtolower($name), mb_strtolower($candidate->customer_name), $namePct);
                $addrPct = 0.0;
                if ($address !== '' && ! empty($candidate->address)) {
                    similar_text(mb_strtolower($address), mb_strtolower($candidate->address), $addrPct);
                }

                if ($namePct >= 88 || ($namePct >= 75 && $addrPct >= 70)) {
                    return $candidate;
                }
            }
        }

        return null;
    }

    public function timeline(int $id): array
    {
        $customer = Customer::findOrFail($id);
        $events = collect();

        $orders = $customer->orders()
            ->with(['agent', 'fulfillment', 'histories.updater', 'return', 'exchange'])
            ->latest()
            ->get();

        foreach ($orders as $order) {
            $events->push([
                'id' => "order-{$order->id}",
                'entity_id' => $order->id,
                'type' => 'order',
                'title' => "Order #{$order->id}: {$order->product_name}",
                'description' => "Qty {$order->quantity} · ৳{$order->price} ({$order->source?->value})",
                'status' => $order->status?->value,
                'risk_level' => $order->risk_level,
                'created_at' => $order->created_at?->toISOString(),
            ]);

            foreach ($order->histories as $history) {
                $events->push([
                    'id' => "history-{$history->id}",
                    'entity_id' => $order->id,
                    'type' => 'status_change',
                    'title' => "Order #{$order->id} status changed",
                    'description' => "{$history->old_status} → {$history->new_status}" . ($history->updater ? " by {$history->updater->name}" : ''),
                    'status' => $history->new_status,
                    'created_at' => $history->created_at?->toISOString(),
                ]);
            }

            if ($order->return) {
                $events->push([
                    'id' => "return-{$order->return->id}",
                    'entity_id' => $order->return->id,
                    'type' => 'return',
                    'title' => "Return request for Order #{$order->id}",
                    'description' => $order->return->reason,
                    'status' => $order->return->status,
                    'created_at' => $order->return->created_at?->toISOString(),
                ]);
            }

            if ($order->exchange) {
                $events->push([
                    'id' => "exchange-{$order->exchange->id}",
                    'entity_id' => $order->exchange->id,
                    'type' => 'exchange',
                    'title' => "Exchange request for Order #{$order->id}",
                    'description' => $order->exchange->reason,
                    'status' => $order->exchange->status,
                    'created_at' => $order->exchange->created_at?->toISOString(),
                ]);
            }
        }

        // Match call logs by normalized phone
        $callLogs = CallLog::whereHas('lead', fn ($q) => $q->where('phone', $customer->phone))
            ->with('telesales')
            ->latest('call_date')
            ->get();

        foreach ($callLogs as $call) {
            $events->push([
                'id' => "call-{$call->id}",
                'entity_id' => $call->id,
                'type' => 'call',
                'title' => 'Telesales Call' . ($call->telesales ? " ({$call->telesales->name})" : ''),
                'description' => trim(($call->remarks ?? '') . " · {$call->call_duration}s"),
                'status' => $call->call_status?->value,
                'created_at' => $call->call_date?->toISOString(),
            ]);
        }

        return [
            'customer' => $customer,
            'timeline' => $events->sortByDesc('created_at')->values()->all(),
        ];
    }

    private function normalizePhone(?string $phone): ?string
    {
        if (! $phone) {
            return null;
        }

        $bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        $en = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        $digits = preg_replace('/\D+/', '', str_replace($bn, $en, $phone));

        if (! $digits) {
            return null;
        }

        if (str_starts_with($digits, '8801') && strlen($digits) === 13) {
            return substr($digits, 2);
        }

        if (str_starts_with($digits, '1') && strlen($digits) === 10) {
            return '0' . $digits;
        }

        return $digits;
    }
}
