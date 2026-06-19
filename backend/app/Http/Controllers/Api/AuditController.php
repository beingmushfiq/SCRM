<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditController extends Controller
{
    public function __construct(
        private AuditService $auditService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['user_id', 'action', 'model_type', 'date_from', 'date_to', 'per_page']);
        $logs = $this->auditService->index($filters);
        return response()->json(['success' => true, 'data' => $logs]);
    }
}
