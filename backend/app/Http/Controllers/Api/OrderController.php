<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'status', 'source', 'assigned_agent', 'assigned_fulfillment',
            'customer_id', 'date_from', 'date_to', 'search', 'per_page',
        ]);
        $orders = $this->orderService->index($filters);
        return response()->json(['success' => true, 'data' => $orders]);
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $order = $this->orderService->store($request->validated());
        return response()->json(['success' => true, 'data' => $order], 201);
    }

    public function show(int $id): JsonResponse
    {
        $order = $this->orderService->show($id);
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function update(StoreOrderRequest $request, int $id): JsonResponse
    {
        $order = $this->orderService->update($id, $request->validated());
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $request->validate(['status' => 'required|string']);
        $order = $this->orderService->updateStatus(
            $id,
            $request->status,
            $request->user()->id
        );
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function extract(Request $request): JsonResponse
    {
        $request->validate(['text' => 'required|string']);
        $data = $this->orderService->extract($request->text);
        return response()->json(['success' => true, 'data' => $data]);
    }
}
