<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreLeadRequest;
use App\Services\LeadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeadController extends Controller
{
    public function __construct(
        private LeadService $leadService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['status', 'assigned_to', 'search', 'per_page']);
        $leads = $this->leadService->index($filters);
        return response()->json(['success' => true, 'data' => $leads]);
    }

    public function store(StoreLeadRequest $request): JsonResponse
    {
        $lead = $this->leadService->store($request->validated());
        return response()->json(['success' => true, 'data' => $lead], 201);
    }

    public function show(int $id): JsonResponse
    {
        $lead = $this->leadService->show($id);
        return response()->json(['success' => true, 'data' => $lead]);
    }

    public function update(StoreLeadRequest $request, int $id): JsonResponse
    {
        $lead = $this->leadService->update($id, $request->validated());
        return response()->json(['success' => true, 'data' => $lead]);
    }

    public function assign(Request $request): JsonResponse
    {
        $request->validate([
            'lead_ids' => 'required|array',
            'user_id' => 'required|exists:users,id',
        ]);

        $this->leadService->assign($request->lead_ids, $request->user_id);
        return response()->json(['success' => true, 'message' => 'Leads assigned successfully']);
    }

    public function callLogs(int $id): JsonResponse
    {
        $callLogs = $this->leadService->callLogs($id);
        return response()->json(['success' => true, 'data' => $callLogs]);
    }

    public function logCall(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'call_date' => 'required|date',
            'call_duration' => 'nullable|integer',
            'call_status' => 'required|string',
            'remarks' => 'nullable|string',
        ]);

        $data = $request->only(['call_date', 'call_duration', 'call_status', 'remarks']);
        $data['telesales_id'] = $request->user()->id;

        $callLog = $this->leadService->logCall($id, $data);
        return response()->json(['success' => true, 'data' => $callLog], 201);
    }
}
