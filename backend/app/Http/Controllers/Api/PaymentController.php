<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Services\Integrations\IntegrationManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(
        private IntegrationManager $integrationManager,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Payment::with('order.customer');

        if ($status = $request->query('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }
        if ($provider = $request->query('provider')) {
            if ($provider !== 'all') {
                $query->where('provider', $provider);
            }
        }

        $summary = [
            'total_amount' => (float) Payment::sum('amount'),
            'paid_amount' => (float) Payment::where('status', 'paid')->sum('amount'),
            'pending_amount' => (float) Payment::where('status', 'pending')->sum('amount'),
            'reconciled_amount' => (float) Payment::where('status', 'reconciled')->sum('amount'),
        ];

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate((int) ($request->query('per_page', 20))),
            'summary' => $summary,
        ]);
    }

    public function createLink(Request $request, int $orderId): JsonResponse
    {
        $data = $request->validate([
            'provider' => 'required|string|in:bkash,nagad,sslcommerz',
            'type' => 'sometimes|string|in:prepaid,cod_advance',
            'amount' => 'nullable|numeric|min:1',
        ]);

        $order = Order::with('customer')->findOrFail($orderId);
        $amount = (float) ($data['amount'] ?? $order->price);

        $adapter = $this->integrationManager->payment((int) $order->tenant_id, $data['provider']);
        $res = $adapter->createPaymentLink($order, $amount);

        $payment = Payment::create([
            'tenant_id' => $order->tenant_id,
            'order_id' => $order->id,
            'provider' => $data['provider'],
            'type' => $data['type'] ?? 'prepaid',
            'amount' => $amount,
            'status' => $res['status'] ?? 'pending',
            'transaction_id' => $res['transaction_id'] ?? null,
            'payment_url' => $res['payment_url'] ?? null,
            'is_sandbox' => (bool) ($res['is_sandbox'] ?? true),
            'raw_response' => $res,
        ]);

        return response()->json(['success' => true, 'data' => $payment], 201);
    }

    public function reconcile(int $id): JsonResponse
    {
        $payment = Payment::findOrFail($id);
        $payment->update([
            'status' => 'reconciled',
            'paid_at' => $payment->paid_at ?? now(),
            'reconciled_at' => now(),
        ]);

        return response()->json(['success' => true, 'data' => $payment->fresh()]);
    }
}
