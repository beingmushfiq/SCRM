<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Shipment;
use App\Services\Integrations\IntegrationManager;
use App\Services\OrderService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogisticsController extends Controller
{
    public function __construct(
        private IntegrationManager $integrationManager,
        private OrderService $orderService,
    ) {}

    public function ship(Request $request, int $orderId): JsonResponse
    {
        $data = $request->validate([
            'provider' => 'required|string|in:steadfast,pathao,redx',
            'cod_amount' => 'nullable|numeric|min:0',
        ]);

        $order = Order::with('customer')->findOrFail($orderId);
        $adapter = $this->integrationManager->courier((int) $order->tenant_id, $data['provider']);

        $result = $adapter->createShipment($order, ['cod_amount' => $data['cod_amount'] ?? $order->price]);

        $shipment = Shipment::create([
            'tenant_id' => $order->tenant_id,
            'order_id' => $order->id,
            'provider' => $data['provider'],
            'consignment_id' => $result['consignment_id'] ?? null,
            'tracking_code' => $result['tracking_code'] ?? null,
            'status' => $result['status'] ?? 'pending',
            'cod_amount' => $result['cod_amount'] ?? $order->price,
            'delivery_charge' => $result['delivery_charge'] ?? 0,
            'is_sandbox' => (bool) ($result['is_sandbox'] ?? true),
            'raw_response' => $result,
            'synced_at' => now(),
        ]);

        $this->orderService->updateStatus($order->id, 'shipped', $request->user()->id);

        return response()->json(['success' => true, 'data' => $shipment], 201);
    }

    public function label(int $orderId): Response
    {
        $order = Order::with(['customer', 'shipments', 'tenant'])->findOrFail($orderId);
        $shipment = $order->shipments->last();
        $merchant = $order->tenant?->name ?? 'Smart CRM';

        $pdf = Pdf::loadView('orders.shipping-label', [
            'order' => $order,
            'shipment' => $shipment,
            'merchant' => $merchant,
        ]);

        return $pdf->download("shipping-label-order-{$order->id}.pdf");
    }
}
