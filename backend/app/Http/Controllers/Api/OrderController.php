<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Requests\UpdateOrderRequest;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function __construct(
        private OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'status', 'source', 'assigned_agent', 'assigned_fulfillment',
            'customer_id', 'risk_level', 'date_from', 'date_to', 'search', 'per_page',
        ]);
        $orders = $this->orderService->index($filters);
        return response()->json(['success' => true, 'data' => $orders]);
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['assigned_agent'] = $data['assigned_agent'] ?? $request->user()->id;
        $order = $this->orderService->store($data);
        return response()->json(['success' => true, 'data' => $order], 201);
    }

    public function show(int $id): JsonResponse
    {
        $order = $this->orderService->show($id);
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function update(UpdateOrderRequest $request, int $id): JsonResponse
    {
        $order = $this->orderService->update($id, $request->validated());
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function destroy(int $id): JsonResponse
    {
        $this->orderService->destroy($id);
        return response()->json(['success' => true, 'message' => 'Order deleted successfully']);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
        ]);
        $order = $this->orderService->updateStatus(
            $id,
            $validated['status'],
            $request->user()->id
        );
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function extract(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => 'required|string',
            'source' => 'nullable|string|in:manual,facebook,whatsapp,messenger,website,phone',
        ]);
        $data = $this->orderService->extract($validated['text'], $validated['source'] ?? null);
        return response()->json(['success' => true, 'data' => $data]);
    }
}
