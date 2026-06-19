<?php

namespace App\Services;

use App\Models\Notification;

class NotificationService
{
    public function index(int $userId)
    {
        return Notification::where('user_id', $userId)
            ->latest()
            ->paginate(20);
    }

    public function markRead(int $id): Notification
    {
        $notification = Notification::findOrFail($id);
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
        return Notification::create($data);
    }
}
