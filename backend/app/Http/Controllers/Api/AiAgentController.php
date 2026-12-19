<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiAgentSession;
use App\Models\Order;
use App\Services\CodConfirmationAgentService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiAgentController extends Controller
{
    public function __construct(
        private CodConfirmationAgentService $agentService,
        private OrderService $orderService,
    ) {}

    public function sessions(Request $request): JsonResponse
    {
        $query = AiAgentSession::with('order.customer');
        if ($status = $request->query('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate(25),
        ]);
    }

    public function initiateCod(Request $request, int $orderId): JsonResponse
    {
        $data = $request->validate([
            'confidence_threshold' => 'nullable|numeric|min:0.5|max:1',
        ]);

        $order = Order::with('customer')->findOrFail($orderId);
        $session = $this->agentService->initiate(
            $order,
            null,
            (float) ($data['confidence_threshold'] ?? 0.85)
        );

        return response()->json(['success' => true, 'data' => $session->load('order.customer')], 201);
    }

    public function reply(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['text' => 'required|string|max:2000']);
        $session = AiAgentSession::findOrFail($id);
        $updated = $this->agentService->processReply($session, $data['text']);

        return response()->json(['success' => true, 'data' => $updated]);
    }

    public function resolve(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'action' => 'required|string|in:confirm,cancel',
        ]);

        $session = AiAgentSession::findOrFail($id);
        $status = $data['action'] === 'confirm' ? 'confirmed' : 'cancelled';
        $this->orderService->updateStatus($session->order_id, $status, $request->user()->id);
        $session->update(['status' => $status, 'escalation_reason' => null]);

        return response()->json(['success' => true, 'data' => $session->fresh('order.customer')]);
    }
}
