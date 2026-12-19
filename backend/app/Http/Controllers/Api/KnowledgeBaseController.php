<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KnowledgeBaseEntry;
use App\Services\KnowledgeBaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KnowledgeBaseController extends Controller
{
    public function __construct(
        private KnowledgeBaseService $kbService,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => KnowledgeBaseEntry::latest()->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => 'required|string|in:faq,policy,delivery,product_note',
            'title' => 'required|string|max:255',
            'content' => 'required|string',
            'keywords' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $entry = KnowledgeBaseEntry::create($data);

        return response()->json(['success' => true, 'data' => $entry], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $entry = KnowledgeBaseEntry::findOrFail($id);
        $data = $request->validate([
            'category' => 'sometimes|string|in:faq,policy,delivery,product_note',
            'title' => 'sometimes|string|max:255',
            'content' => 'sometimes|string',
            'keywords' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);
        $entry->update($data);

        return response()->json(['success' => true, 'data' => $entry->fresh()]);
    }

    public function destroy(int $id): JsonResponse
    {
        KnowledgeBaseEntry::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Entry deleted']);
    }

    public function testQuery(Request $request): JsonResponse
    {
        $data = $request->validate(['query' => 'required|string|max:500']);
        $result = $this->kbService->retrieveContext((int) $request->user()->tenant_id, $data['query'], 6);

        return response()->json(['success' => true, 'data' => $result]);
    }
}
