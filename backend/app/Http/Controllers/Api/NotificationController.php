<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(
        private NotificationService $notificationService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $notifications = $this->notificationService->index($request->user()->id);
        return response()->json(['success' => true, 'data' => $notifications]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $notification = $this->notificationService->markRead($id, $request->user()->id);
        return response()->json(['success' => true, 'data' => $notification]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $this->notificationService->markAllRead($request->user()->id);
        return response()->json(['success' => true, 'message' => 'All notifications marked as read']);
    }
}
