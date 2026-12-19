<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCustomerRequest;
use App\Services\CustomerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function __construct(
        private CustomerService $customerService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['search', 'district', 'created_by', 'per_page']);
        $customers = $this->customerService->index($filters);
        return response()->json(['success' => true, 'data' => $customers]);
    }

    public function store(StoreCustomerRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['created_by'] = $request->user()->id;
        $customer = $this->customerService->store($data);
        return response()->json(['success' => true, 'data' => $customer], 201);
    }

    public function show(int $id): JsonResponse
    {
        $customer = $this->customerService->show($id);
        return response()->json(['success' => true, 'data' => $customer]);
    }

    public function update(StoreCustomerRequest $request, int $id): JsonResponse
    {
        $customer = $this->customerService->update($id, $request->validated());
        return response()->json(['success' => true, 'data' => $customer]);
    }

    public function destroy(int $id): JsonResponse
    {
        $this->customerService->destroy($id);
        return response()->json(['success' => true, 'message' => 'Customer deleted successfully']);
    }

    public function checkDuplicate(Request $request): JsonResponse
    {
        $duplicate = $this->customerService->checkDuplicate($request->only(['phone', 'customer_name', 'address', 'id']));
        return response()->json([
            'success' => true,
            'duplicate' => $duplicate !== null,
            'data' => $duplicate,
        ]);
    }

    public function timeline(int $id): JsonResponse
    {
        $timeline = $this->customerService->timeline($id);
        return response()->json(['success' => true, 'data' => $timeline]);
    }
}
