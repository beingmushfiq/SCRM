<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderChangeRequest;
use App\Models\Shipment;
use App\Models\Task;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrackingController extends Controller
{
    public function __construct(
        private NotificationService $notificationService,
    ) {}

    public function lookup(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => 'required|string|max:120',
            'phone_last4' => 'required|string|size:4',
        ]);

        $order = $this->resolveOrder($data['code'], $data['phone_last4']);
        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'No matching order found. Please check your tracking code/order ID and last 4 phone digits.',
            ], 404);
        }

        $shipment = $order->shipments->last();
        $timeline = $order->histories->sortBy('created_at')->map(fn ($h) => [
            'status' => $h->new_status,
            'at' => $h->created_at?->toISOString(),
        ])->values()->all();

        return response()->json([
            'success' => true,
            'data' => [
                'order_id' => $order->id,
                'product_name' => $order->product_name,
                'quantity' => $order->quantity,
                'cod_amount' => (float) ($shipment?->cod_amount ?? $order->price),
                'status' => $order->status?->value ?? $order->status,
                'district' => $order->customer?->district,
                'merchant_name' => $order->tenant?->name ?? 'Smart CRM Store',
                'courier' => $shipment ? [
                    'provider' => $shipment->provider,
                    'tracking_code' => $shipment->tracking_code,
                    'status' => $shipment->status,
                ] : null,
                'timeline' => $timeline,
                'can_request_change' => in_array($order->status?->value ?? $order->status, ['new', 'confirmed', 'processing', 'packed'], true),
                'pending_requests' => OrderChangeRequest::withoutGlobalScopes()
                    ->where('order_id', $order->id)
                    ->where('status', 'pending')
                    ->get(['id', 'type', 'status', 'created_at']),
            ],
        ]);
    }

    public function requestChange(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => 'required|string|max:120',
            'phone_last4' => 'required|string|size:4',
            'type' => 'required|string|in:address_fix,cancel_request',
            'requested_address' => 'nullable|string|max:500',
            'reason' => 'nullable|string|max:500',
        ]);

        $order = $this->resolveOrder($data['code'], $data['phone_last4']);
        if (! $order) {
            return response()->json(['success' => false, 'message' => 'Order verification failed.'], 404);
        }

        $req = OrderChangeRequest::withoutGlobalScopes()->create([
            'tenant_id' => $order->tenant_id,
            'order_id' => $order->id,
            'type' => $data['type'],
            'requested_address' => $data['requested_address'] ?? null,
            'reason' => $data['reason'] ?? null,
            'status' => 'pending',
            'created_at' => now(),
        ]);

        $label = $data['type'] === 'address_fix' ? 'Address Fix Request' : 'Cancel Before Dispatch Request';
        $detail = $data['requested_address'] ?: ($data['reason'] ?: 'Submitted from public tracking portal');

        if ($order->assigned_agent) {
            Task::withoutGlobalScopes()->create([
                'tenant_id' => $order->tenant_id,
                'assigned_to' => $order->assigned_agent,
                'assigned_by' => $order->assigned_agent,
                'title' => "Order #{$order->id}: {$label}",
                'description' => $detail,
                'due_date' => now()->toDateString(),
                'status' => 'pending',
                'priority' => 'urgent',
            ]);

            $this->notificationService->create([
                'tenant_id' => $order->tenant_id,
                'user_id' => $order->assigned_agent,
                'title' => "Portal Alert: {$label} (#{$order->id})",
                'message' => $detail,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Your request has been sent to our support team for review.',
            'data' => $req,
        ], 201);
    }

    private function resolveOrder(string $code, string $phoneLast4): ?Order
    {
        $order = null;
        $shipment = Shipment::withoutGlobalScopes()->where('tracking_code', $code)->first();

        if ($shipment) {
            $order = Order::withoutGlobalScopes()->with(['customer', 'shipments', 'histories', 'tenant'])->find($shipment->order_id);
        } elseif (is_numeric($code)) {
            $order = Order::withoutGlobalScopes()->with(['customer', 'shipments', 'histories', 'tenant'])->find((int) $code);
        }

        if (! $order || ! $order->customer?->phone) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $order->customer->phone);
        if (substr((string) $digits, -4) !== $phoneLast4) {
            return null;
        }

        return $order;
    }
}
