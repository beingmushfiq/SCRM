<?php

namespace App\Events;

use App\Models\Order;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderStatusChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public Order $order,
        public ?string $oldStatus,
        public string $newStatus,
        public int $updatedBy,
    ) {}

    public function broadcastOn(): array
    {
        $tenantId = $this->order->tenant_id ?? 1;
        return [
            new PrivateChannel("tenant.{$tenantId}.orders"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'order.status_changed';
    }

    public function broadcastWith(): array
    {
        return [
            'order_id' => $this->order->id,
            'old_status' => $this->oldStatus,
            'new_status' => $this->newStatus,
            'updated_by' => $this->updatedBy,
            'risk_score' => $this->order->risk_score,
            'risk_level' => $this->order->risk_level,
            'updated_at' => $this->order->updated_at?->toISOString(),
        ];
    }
}
