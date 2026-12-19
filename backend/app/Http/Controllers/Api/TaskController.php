<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Services\TaskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    public function __construct(
        private TaskService $taskService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'status', 'priority', 'assigned_to', 'assigned_by',
            'search', 'due_date_from', 'due_date_to', 'per_page',
        ]);
        $tasks = $this->taskService->index($filters);
        return response()->json(['success' => true, 'data' => $tasks]);
    }

    public function store(StoreTaskRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['assigned_by'] = $request->user()->id;
        $task = $this->taskService->store($data);
        return response()->json(['success' => true, 'data' => $task], 201);
    }

    public function show(int $id): JsonResponse
    {
        $task = $this->taskService->show($id);
        return response()->json(['success' => true, 'data' => $task]);
    }

    public function update(StoreTaskRequest $request, int $id): JsonResponse
    {
        $task = $this->taskService->update($id, $request->validated());
        return response()->json(['success' => true, 'data' => $task]);
    }

    public function destroy(int $id): JsonResponse
    {
        \App\Models\Task::findOrFail($id)->delete();
        return response()->json(['success' => true, 'message' => 'Task deleted successfully']);
    }
}
