<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Services\InboxService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InboxController extends Controller
{
    public function __construct(
        private InboxService $inboxService,
    ) {}

    public function conversations(Request $request): JsonResponse
    {
        $query = Conversation::with(['customer', 'assignee']);

        if ($channel = $request->query('channel')) {
            if ($channel !== 'all') {
                $query->where('channel', $channel);
            }
        }
        if ($status = $request->query('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('last_message_at')->paginate(30),
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $conversation = Conversation::with(['customer', 'assignee', 'messages.sender'])->findOrFail($id);
        $conversation->update(['unread_count' => 0]);

        return response()->json(['success' => true, 'data' => $conversation]);
    }

    public function reply(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'body' => 'required|string|max:4000',
            'ai_generated' => 'sometimes|boolean',
            'is_internal' => 'sometimes|boolean',
        ]);

        $conversation = Conversation::findOrFail($id);
        $message = $this->inboxService->sendReply(
            $conversation,
            $data['body'],
            $request->user()->id,
            (bool) ($data['ai_generated'] ?? false),
            (bool) ($data['is_internal'] ?? false),
        );

        return response()->json(['success' => true, 'data' => $message], 201);
    }

    public function cannedResponses(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => \App\Models\CannedResponse::orderBy('shortcut')->get(),
        ]);
    }

    public function storeCannedResponse(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shortcut' => 'required|string|max:48|alpha_dash',
            'title' => 'required|string|max:120',
            'body' => 'required|string|max:2000',
            'category' => 'nullable|string|max:48',
        ]);

        $macro = \App\Models\CannedResponse::updateOrCreate(
            ['tenant_id' => $request->user()->tenant_id, 'shortcut' => strtolower($data['shortcut'])],
            ['title' => $data['title'], 'body' => $data['body'], 'category' => $data['category'] ?? null]
        );

        return response()->json(['success' => true, 'data' => $macro], 201);
    }

    public function deleteCannedResponse(int $id): JsonResponse
    {
        \App\Models\CannedResponse::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Macro deleted']);
    }

    public function aiDraft(int $id): JsonResponse
    {
        $conversation = Conversation::findOrFail($id);

        return response()->json(['success' => true, 'data' => $this->inboxService->draftAiReply($conversation)]);
    }

    public function extractOrder(int $id): JsonResponse
    {
        $conversation = Conversation::findOrFail($id);

        return response()->json(['success' => true, 'data' => $this->inboxService->extractOrderFromThread($conversation)]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $conversation = Conversation::findOrFail($id);
        $data = $request->validate([
            'status' => 'sometimes|string|in:open,pending,resolved',
            'assigned_to' => 'nullable|exists:users,id',
            'customer_id' => 'nullable|exists:customers,id',
        ]);
        $conversation->update($data);

        return response()->json(['success' => true, 'data' => $conversation->fresh(['customer', 'assignee'])]);
    }
}
