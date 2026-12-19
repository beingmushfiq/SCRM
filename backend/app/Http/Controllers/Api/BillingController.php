<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Services\BillingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    public function __construct(
        private BillingService $billingService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->user()->tenant_id);

        return response()->json([
            'success' => true,
            'data' => $this->billingService->overview($tenant),
        ]);
    }

    public function upgrade(Request $request): JsonResponse
    {
        $data = $request->validate([
            'plan' => 'required|string|in:starter,growth,enterprise',
        ]);

        $tenant = Tenant::findOrFail($request->user()->tenant_id);
        $invoice = $this->billingService->switchPlan($tenant, $data['plan']);

        return response()->json([
            'success' => true,
            'message' => "Switched plan to {$data['plan']}",
            'data' => $invoice,
        ], 201);
    }
}
