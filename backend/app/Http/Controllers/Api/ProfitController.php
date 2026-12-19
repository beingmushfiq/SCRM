<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdSpend;
use App\Services\ProfitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfitController extends Controller
{
    public function __construct(
        private ProfitService $profitService,
    ) {}

    public function summary(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->profitService->summary(
                $request->query('date_from'),
                $request->query('date_to')
            ),
        ]);
    }

    public function adSpends(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => AdSpend::latest('date')->paginate(30),
        ]);
    }

    public function storeAdSpend(Request $request): JsonResponse
    {
        $data = $request->validate([
            'date' => 'required|date',
            'platform' => 'required|string|in:meta,google,tiktok,other',
            'campaign_name' => 'nullable|string|max:255',
            'amount' => 'required|numeric|min:0',
            'note' => 'nullable|string|max:255',
        ]);

        $ad = AdSpend::create($data);

        return response()->json(['success' => true, 'data' => $ad], 201);
    }

    public function destroyAdSpend(int $id): JsonResponse
    {
        AdSpend::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Ad spend entry deleted']);
    }
}
