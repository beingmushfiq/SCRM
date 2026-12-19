<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SocialComment;
use App\Models\Tenant;
use App\Services\CommentAutomationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CommentAutomationController extends Controller
{
    public function __construct(
        private CommentAutomationService $commentService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = SocialComment::with('conversation');
        if ($platform = $request->query('platform')) {
            if ($platform !== 'all') {
                $query->where('platform', $platform);
            }
        }

        return response()->json([
            'success' => true,
            'data' => $query->latest()->paginate(25),
        ]);
    }

    public function simulate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'platform' => 'sometimes|string|in:facebook,instagram',
            'author_name' => 'nullable|string|max:120',
            'body' => 'required|string|max:2000',
        ]);

        $tenant = Tenant::findOrFail($request->user()->tenant_id);
        $comment = $this->commentService->handleComment($tenant, $data['platform'] ?? 'facebook', [
            'external_comment_id' => 'sim-cmt-' . Str::uuid(),
            'external_post_id' => 'sim-post-live-1',
            'author_id' => 'sim-author-' . Str::random(6),
            'author_name' => $data['author_name'] ?? 'Tanvir Hasan',
            'body' => $data['body'],
        ]);

        return response()->json(['success' => true, 'data' => $comment], 201);
    }
}
