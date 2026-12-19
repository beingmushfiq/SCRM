<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ProductVariant;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class InventoryService
{
    public function __construct(
        private NotificationService $notificationService,
    ) {}

    public function adjustStock(
        int $variantId,
        int $qtyDelta,
        string $type = 'adjustment',
        ?int $orderId = null,
        ?string $note = null,
        ?int $userId = null,
    ): StockMovement {
        return DB::transaction(function () use ($variantId, $qtyDelta, $type, $orderId, $note, $userId) {
            /** @var ProductVariant $variant */
            $variant = ProductVariant::lockForUpdate()->findOrFail($variantId);

            if ($type === 'reserve') {
                $variant->reserved_qty = max(0, (int) $variant->reserved_qty + abs($qtyDelta));
            } elseif ($type === 'release') {
                $variant->reserved_qty = max(0, (int) $variant->reserved_qty - abs($qtyDelta));
            } elseif ($type === 'out') {
                $abs = abs($qtyDelta);
                $variant->stock_qty = max(0, (int) $variant->stock_qty - $abs);
                $variant->reserved_qty = max(0, (int) $variant->reserved_qty - $abs);
            } elseif ($type === 'in' || $type === 'return_restock') {
                $variant->stock_qty = (int) $variant->stock_qty + abs($qtyDelta);
            } else {
                $variant->stock_qty = max(0, (int) $variant->stock_qty + $qtyDelta);
            }

            $variant->save();

            $signedQty = in_array($type, ['out', 'reserve'], true) ? -abs($qtyDelta) : ($type === 'adjustment' ? $qtyDelta : abs($qtyDelta));
            $availableAfter = max(0, (int) $variant->stock_qty - (int) $variant->reserved_qty);

            $movement = StockMovement::create([
                'tenant_id' => $variant->tenant_id,
                'product_variant_id' => $variant->id,
                'order_id' => $orderId,
                'user_id' => $userId ?? Auth::id(),
                'type' => $type,
                'quantity' => $signedQty,
                'balance_after' => $availableAfter,
                'note' => $note,
                'created_at' => now(),
            ]);

            if ($availableAfter <= (int) $variant->low_stock_threshold && in_array($type, ['reserve', 'out', 'adjustment'], true)) {
                $this->notifyLowStock($variant, $availableAfter);
            }

            return $movement;
        });
    }

    public function handleOrderStatusTransition(Order $order, ?string $oldStatus, string $newStatus): void
    {
        $items = $order->items()->whereNotNull('product_variant_id')->get();
        if ($items->isEmpty()) {
            return;
        }

        if ($newStatus === 'confirmed' && $oldStatus !== 'confirmed') {
            foreach ($items as $item) {
                $this->adjustStock(
                    variantId: (int) $item->product_variant_id,
                    qtyDelta: (int) $item->quantity,
                    type: 'reserve',
                    orderId: $order->id,
                    note: "Reserved for Order #{$order->id}"
                );
            }
        } elseif ($newStatus === 'shipped' && $oldStatus !== 'shipped') {
            foreach ($items as $item) {
                $this->adjustStock(
                    variantId: (int) $item->product_variant_id,
                    qtyDelta: (int) $item->quantity,
                    type: 'out',
                    orderId: $order->id,
                    note: "Deducted on dispatch of Order #{$order->id}"
                );
            }
        } elseif ($newStatus === 'cancelled' && in_array($oldStatus, ['confirmed', 'processing', 'packed'], true)) {
            foreach ($items as $item) {
                $this->adjustStock(
                    variantId: (int) $item->product_variant_id,
                    qtyDelta: (int) $item->quantity,
                    type: 'release',
                    orderId: $order->id,
                    note: "Released from cancelled Order #{$order->id}"
                );
            }
        } elseif ($newStatus === 'returned' && $oldStatus !== 'returned') {
            foreach ($items as $item) {
                $this->adjustStock(
                    variantId: (int) $item->product_variant_id,
                    qtyDelta: (int) $item->quantity,
                    type: 'return_restock',
                    orderId: $order->id,
                    note: "Restocked from returned Order #{$order->id}"
                );
            }
        }
    }

    private function notifyLowStock(ProductVariant $variant, int $available): void
    {
        $admins = User::where('tenant_id', $variant->tenant_id)
            ->where('role', 'admin')
            ->where('status', 'active')
            ->get();

        foreach ($admins as $admin) {
            $this->notificationService->create([
                'user_id' => $admin->id,
                'title' => "Low Stock Alert: {$variant->sku}",
                'message' => "{$variant->name} has only {$available} unit(s) available (threshold: {$variant->low_stock_threshold}).",
            ]);
        }
    }
}
