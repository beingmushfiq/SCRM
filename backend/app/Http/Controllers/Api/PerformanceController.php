<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PerformanceService;
use Illuminate\Http\JsonResponse;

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

    public function show(int $id): JsonResponse
    {
        $performance = $this->performanceService->show($id);
        return response()->json(['success' => true, 'data' => $performance]);
    }
}
