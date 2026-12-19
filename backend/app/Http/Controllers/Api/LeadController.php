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

    public function followUp(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'due_date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $task = $this->leadService->scheduleFollowUp(
            $id,
            $request->user()->id,
            $validated['due_date'],
            $validated['notes'] ?? null
        );

        return response()->json(['success' => true, 'data' => $task], 201);
    }

    public function score(int $id): JsonResponse
    {
        $lead = \App\Models\Lead::findOrFail($id);
        $scored = app(\App\Services\LeadScoringService::class)->score($lead);

        return response()->json(['success' => true, 'data' => $scored]);
    }

    public function autoAssign(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;
        $scorer = app(\App\Services\LeadScoringService::class);
        $unassigned = \App\Models\Lead::whereNull('assigned_to')->get();
        $assigned = 0;

        foreach ($unassigned as $lead) {
            $rep = $scorer->pickLeastLoadedAssignee('telesales', $tenantId);
            if (! $rep) {
                break;
            }
            $lead->update(['assigned_to' => $rep->id]);
            $assigned++;
        }

        return response()->json(['success' => true, 'assigned_count' => $assigned]);
    }

    public function analyzeCall(Request $request, int $callLogId): JsonResponse
    {
        $data = $request->validate([
            'transcript' => 'nullable|string|max:15000',
            'audio' => 'nullable|file|max:20480',
        ]);

        $callLog = \App\Models\CallLog::with('lead')->findOrFail($callLogId);
        $intel = app(\App\Services\CallIntelligenceService::class);

        $transcript = $data['transcript'] ?? null;
        $audioPath = null;

        if ($request->hasFile('audio')) {
            $stored = $request->file('audio')->store('call-recordings', 'local');
            $audioPath = $stored;
            if (! $transcript) {
                $tx = $intel->transcribeAudio(storage_path('app/private/' . $stored));
                $transcript = $tx['transcript'];
            }
        }

        $analyzed = $intel->analyzeCallLog($callLog, $transcript, $audioPath);

        return response()->json(['success' => true, 'data' => $analyzed]);
    }

    public function logCall(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'call_date' => 'required|date',
            'call_duration' => 'nullable|integer|min:0',
            'call_status' => 'required|string|in:success,rejected,no_response,busy,follow_up,confirmed',
            'remarks' => 'nullable|string',
        ]);

        $data = $request->only(['call_date', 'call_duration', 'call_status', 'remarks']);
        $data['telesales_id'] = $request->user()->id;

        $callLog = $this->leadService->logCall($id, $data);
        return response()->json(['success' => true, 'data' => $callLog], 201);
    }
}
