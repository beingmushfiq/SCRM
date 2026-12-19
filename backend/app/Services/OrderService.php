<?php

namespace App\Services;

use App\Events\OrderStatusChanged;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderHistory;

class OrderService
{
    public function __construct(
        private FraudRiskService $fraudRiskService,
        private NotificationService $notificationService,
        private InventoryService $inventoryService,
    ) {}

    public function index(array $filters = [])
    {
        $query = Order::with(['customer', 'agent', 'fulfillment']);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }

        if (! empty($filters['assigned_agent'])) {
            $query->where('assigned_agent', $filters['assigned_agent']);
        }

        if (! empty($filters['assigned_fulfillment'])) {
            $query->where('assigned_fulfillment', $filters['assigned_fulfillment']);
        }

        if (! empty($filters['customer_id'])) {
            $query->where('customer_id', $filters['customer_id']);
        }

        if (! empty($filters['risk_level'])) {
            $query->where('risk_level', $filters['risk_level']);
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

        $perPage = (int) ($filters['per_page'] ?? 15);

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Order
    {
        $customer = Customer::find($data['customer_id'] ?? null);

        $risk = $this->fraudRiskService->assess(
            phone: $customer?->phone,
            address: $customer?->address,
            orderPrice: isset($data['price']) ? (float) $data['price'] : null,
            customer: $customer,
            persistEvent: false,
        );

        $data['risk_score'] = $risk['score'];
        $data['risk_level'] = $risk['level'];
        $data['risk_factors'] = $risk['factors'];
        $data['status'] = $data['status'] ?? 'new';

        $order = Order::create($data);

        // Create linked order_items for SKU inventory tracking if provided
        if (! empty($data['items']) && is_array($data['items'])) {
            foreach ($data['items'] as $item) {
                $variantId = $item['product_variant_id'] ?? null;
                $variant = $variantId ? \App\Models\ProductVariant::find($variantId) : null;
                $qty = max(1, (int) ($item['quantity'] ?? 1));
                $unitPrice = (float) ($item['unit_price'] ?? $variant?->price ?? 0);
                $unitCogs = (float) ($variant?->cogs ?? 0);

                $order->items()->create([
                    'tenant_id' => $order->tenant_id,
                    'product_variant_id' => $variant?->id,
                    'product_name' => $item['product_name'] ?? $order->product_name,
                    'variant_name' => $variant?->name ?? ($item['variant'] ?? null),
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'unit_cogs' => $unitCogs,
                    'line_total' => $qty * $unitPrice,
                ]);
            }
        }

        // Persist risk event linked to the created order
        $this->fraudRiskService->assess(
            phone: $customer?->phone,
            address: $customer?->address,
            orderPrice: (float) $order->price,
            customer: $customer,
            persistEvent: true,
            orderId: $order->id,
        );

        if ($customer) {
            $customer->update([
                'risk_score' => $risk['score'],
                'risk_level' => $risk['level'],
                'risk_factors' => $risk['factors'],
            ]);
        }

        if (! empty($order->assigned_agent)) {
            $this->notificationService->create([
                'user_id' => $order->assigned_agent,
                'title' => "New Order #{$order->id}",
                'message' => "{$order->product_name} (৳{$order->price}) assigned to you." . (in_array($risk['level'], ['high', 'critical'], true) ? " Risk: {$risk['level']} ({$risk['score']}/100)." : ''),
            ]);
        }

        // Dispatch Workflow Engine triggers (non-blocking)
        try {
            /** @var WorkflowEngineService $engine */
            $engine = app(WorkflowEngineService::class);
            $ctx = [
                'entity_type' => 'order',
                'entity_id' => $order->id,
                'price' => (float) $order->price,
                'quantity' => (int) $order->quantity,
                'source' => $order->source?->value ?? $order->source,
                'status' => $order->status?->value ?? $order->status,
                'risk_score' => (int) $order->risk_score,
                'risk_level' => $order->risk_level,
            ];
            $engine->dispatch('order.created', $ctx, (int) $order->tenant_id);
            if (in_array($order->risk_level, ['high', 'critical'], true)) {
                $engine->dispatch('order.high_risk', $ctx, (int) $order->tenant_id);
            }
        } catch (\Throwable) {
        }

        return $order->load(['customer', 'agent', 'fulfillment']);
    }

    public function show(int $id): Order
    {
        return Order::with(['customer', 'agent', 'fulfillment', 'histories.updater', 'return', 'exchange', 'riskEvents', 'items.variant', 'shipments', 'payments'])->findOrFail($id);
    }

    public function update(int $id, array $data): Order
    {
        $order = Order::findOrFail($id);
        $oldStatus = $order->status instanceof \BackedEnum ? $order->status->value : $order->status;

        $order->update($data);

        if (isset($data['status']) && $data['status'] !== $oldStatus && auth()->id()) {
            OrderHistory::create([
                'order_id' => $order->id,
                'old_status' => $oldStatus,
                'new_status' => $data['status'],
                'updated_by' => auth()->id(),
            ]);

            try {
                event(new OrderStatusChanged($order, $oldStatus, $data['status'], (int) auth()->id()));
            } catch (\Throwable) {
            }
        }

        return $order->fresh(['customer', 'agent', 'fulfillment']);
    }

    public function updateStatus(int $id, string $status, int $userId): Order
    {
        $order = Order::findOrFail($id);
        $oldStatus = $order->status instanceof \BackedEnum ? $order->status->value : $order->status;

        $order->update(['status' => $status]);

        $this->inventoryService->handleOrderStatusTransition($order, $oldStatus, $status);

        OrderHistory::create([
            'order_id' => $order->id,
            'old_status' => $oldStatus,
            'new_status' => $status,
            'updated_by' => $userId,
        ]);

        try {
            event(new OrderStatusChanged($order, $oldStatus, $status, $userId));
        } catch (\Throwable) {
        }

        if ($order->assigned_agent && $order->assigned_agent !== $userId) {
            $this->notificationService->create([
                'user_id' => $order->assigned_agent,
                'title' => "Order #{$order->id} updated",
                'message' => "Status moved from {$oldStatus} to {$status}.",
            ]);
        }

        return $order->fresh(['customer', 'agent', 'fulfillment']);
    }

    public function destroy(int $id): bool
    {
        $order = Order::findOrFail($id);

        return (bool) $order->delete();
    }

    public function extract(string $text, ?string $source = null): array
    {
        /** @var OrderExtractionService $extractor */
        $extractor = app(OrderExtractionService::class);

        return $extractor->extract($text, $source);
    }
}
