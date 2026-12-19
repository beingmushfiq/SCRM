<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Workflow;
use App\Services\WorkflowEngineService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkflowController extends Controller
{
    public function __construct(
        private WorkflowEngineService $engine,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => Workflow::latest()->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'trigger_event' => 'required|string|in:order.created,order.status_changed,order.high_risk,lead.created,call.logged,inbox.message_received',
            'conditions' => 'nullable|array',
            'actions' => 'required|array|min:1',
            'is_active' => 'sometimes|boolean',
        ]);

        $workflow = Workflow::create($data);

        return response()->json(['success' => true, 'data' => $workflow], 201);
    }

    public function show(int $id): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => Workflow::with('runs')->findOrFail($id),
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $workflow = Workflow::findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'trigger_event' => 'sometimes|string|in:order.created,order.status_changed,order.high_risk,lead.created,call.logged,inbox.message_received',
            'conditions' => 'nullable|array',
            'actions' => 'sometimes|array',
            'is_active' => 'sometimes|boolean',
        ]);
        $workflow->update($data);

        return response()->json(['success' => true, 'data' => $workflow->fresh()]);
    }

    public function destroy(int $id): JsonResponse
    {
        Workflow::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Workflow deleted']);
    }

    public function dryRun(Request $request, int $id): JsonResponse
    {
        $workflow = Workflow::findOrFail($id);
        $context = $request->input('context', []);
        $run = $this->engine->runWorkflow($workflow, is_array($context) ? $context : [], true);

        return response()->json(['success' => true, 'data' => $run]);
    }

    public function runs(int $id): JsonResponse
    {
        $workflow = Workflow::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $workflow->runs()->paginate(20),
        ]);
    }
}
