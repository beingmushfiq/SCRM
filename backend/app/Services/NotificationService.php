<?php

namespace App\Services;

use App\Events\NotificationCreated;
use App\Models\Notification;

class NotificationService
{
    public function index(int $userId)
    {
        return Notification::where('user_id', $userId)
            ->latest()
            ->paginate(20);
    }

    public function markRead(int $id, int $userId): Notification
    {
        $notification = Notification::where('id', $id)
            ->where('user_id', $userId)
            ->firstOrFail();

        $notification->update(['status' => 'read']);

        return $notification->fresh();
    }

    public function markAllRead(int $userId): bool
    {
        Notification::where('user_id', $userId)
            ->where('status', 'unread')
            ->update(['status' => 'read']);

        return true;
    }

    public function create(array $data): Notification
    {
        $data['status'] = $data['status'] ?? 'unread';
        $notification = Notification::create($data);

        try {
            event(new NotificationCreated($notification));
        } catch (\Throwable) {
            // Never break domain writes if broadcast server isn't running
        }

        return $notification;
    }
}
