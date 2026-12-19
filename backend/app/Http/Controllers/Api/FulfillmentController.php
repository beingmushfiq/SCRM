<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Services\FulfillmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FulfillmentController extends Controller
{
    public function __construct(
        private FulfillmentService $fulfillmentService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'status', 'assigned_agent', 'assigned_fulfillment',
            'date_from', 'date_to', 'search', 'per_page',
        ]);
        $orders = $this->fulfillmentService->index($filters);
        return response()->json(['success' => true, 'data' => $orders]);
    }

    public function updateStatus(Request $request, int $orderId): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
        ]);
        $order = $this->fulfillmentService->updateStatus($orderId, $validated['status'], $request->user()->id);
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function returns(Request $request): JsonResponse
    {
        $filters = $request->only(['status', 'search', 'per_page']);
        return response()->json(['success' => true, 'data' => $this->fulfillmentService->listReturns($filters)]);
    }

    public function createReturn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => 'required|exists:orders,id',
            'reason' => 'required|string',
        ]);

        $data = [
            'order_id' => $validated['order_id'],
            'reason' => $validated['reason'],
            'created_by' => $request->user()->id,
            'status' => 'pending',
        ];

        $return = $this->fulfillmentService->createReturn($data);
        return response()->json(['success' => true, 'data' => $return], 201);
    }

    public function updateReturn(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'sometimes|string|in:pending,approved,rejected,completed',
            'resolution' => 'sometimes|nullable|string',
        ]);

        $return = $this->fulfillmentService->updateReturn($id, $validated);
        return response()->json(['success' => true, 'data' => $return]);
    }

    public function exchanges(Request $request): JsonResponse
    {
        $filters = $request->only(['status', 'search', 'per_page']);
        return response()->json(['success' => true, 'data' => $this->fulfillmentService->listExchanges($filters)]);
    }

    public function createExchange(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => 'required|exists:orders,id',
            'reason' => 'required|string',
        ]);

        $data = [
            'order_id' => $validated['order_id'],
            'reason' => $validated['reason'],
            'created_by' => $request->user()->id,
            'status' => 'pending',
        ];

        $exchange = $this->fulfillmentService->createExchange($data);
        return response()->json(['success' => true, 'data' => $exchange], 201);
    }

    public function updateExchange(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'sometimes|string|in:pending,approved,rejected,completed',
            'resolution' => 'sometimes|nullable|string',
        ]);

        $exchange = $this->fulfillmentService->updateExchange($id, $validated);
        return response()->json(['success' => true, 'data' => $exchange]);
    }
}
