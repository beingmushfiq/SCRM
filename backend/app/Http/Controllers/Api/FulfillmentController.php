<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\FulfillmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FulfillmentController extends Controller
{
    public function __construct(
        private FulfillmentService $fulfillmentService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['status', 'assigned_fulfillment', 'search', 'per_page']);
        $orders = $this->fulfillmentService->index($filters);
        return response()->json(['success' => true, 'data' => $orders]);
    }

    public function updateStatus(Request $request, int $orderId): JsonResponse
    {
        $request->validate(['status' => 'required|string']);
        $order = $this->fulfillmentService->updateStatus($orderId, $request->status);
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function createReturn(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'reason' => 'required|string',
        ]);

        $data = $request->only(['order_id', 'reason']);
        $data['created_by'] = $request->user()->id;
        $data['status'] = 'pending';

        $return = $this->fulfillmentService->createReturn($data);
        return response()->json(['success' => true, 'data' => $return], 201);
    }

    public function updateReturn(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => 'sometimes|string',
            'resolution' => 'sometimes|string',
        ]);

        $return = $this->fulfillmentService->updateReturn($id, $request->only(['status', 'resolution']));
        return response()->json(['success' => true, 'data' => $return]);
    }

    public function createExchange(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'reason' => 'required|string',
        ]);

        $data = $request->only(['order_id', 'reason']);
        $data['created_by'] = $request->user()->id;
        $data['status'] = 'pending';

        $exchange = $this->fulfillmentService->createExchange($data);
        return response()->json(['success' => true, 'data' => $exchange], 201);
    }

    public function updateExchange(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'status' => 'sometimes|string',
            'resolution' => 'sometimes|string',
        ]);

        $exchange = $this->fulfillmentService->updateExchange($id, $request->only(['status', 'resolution']));
        return response()->json(['success' => true, 'data' => $exchange]);
    }
}
