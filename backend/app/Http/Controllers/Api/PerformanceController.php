<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PerformanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PerformanceController extends Controller
{
    public function __construct(
        private PerformanceService $performanceService
    ) {}

    public function index(): JsonResponse
    {
        $performance = $this->performanceService->index();
        return response()->json(['success' => true, 'data' => $performance]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        if ($user->role->value !== 'admin' && (int) $user->id !== $id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized to view another employee\'s performance.',
            ], 403);
        }

        $performance = $this->performanceService->show($id);
        return response()->json(['success' => true, 'data' => $performance]);
    }
}
