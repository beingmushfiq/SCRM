<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(
        private ReportService $reportService
    ) {}

    public function sales(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to', 'status', 'assigned_agent']);
        $report = $this->reportService->sales($filters);
        return response()->json(['success' => true, 'data' => $report]);
    }

    public function employees(Request $request): JsonResponse
    {
        $filters = $request->only(['role', 'date_from', 'date_to']);
        $report = $this->reportService->employees($filters);
        return response()->json(['success' => true, 'data' => $report]);
    }

    public function orders(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to', 'status', 'source', 'per_page']);
        $report = $this->reportService->orders($filters);
        return response()->json(['success' => true, 'data' => $report]);
    }

    public function telesales(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to']);
        $report = $this->reportService->telesales($filters);
        return response()->json(['success' => true, 'data' => $report]);
    }

    public function export(Request $request): JsonResponse
    {
        $request->validate(['type' => 'required|string|in:sales,employees,orders,telesales']);
        $filters = $request->only(['date_from', 'date_to', 'status', 'source', 'role', 'assigned_agent']);
        $report = $this->reportService->export($request->type, $filters);
        return response()->json(['success' => true, 'data' => $report]);
    }
}
