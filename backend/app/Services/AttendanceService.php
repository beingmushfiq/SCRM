<?php

namespace App\Services;

use App\Models\Attendance;
use Carbon\Carbon;

class AttendanceService
{
    public function index(array $filters = [])
    {
        $query = Attendance::with('user');

        if (!empty($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }

        if (!empty($filters['date'])) {
            $query->whereDate('date', $filters['date']);
        }

        if (!empty($filters['date_from'])) {
            $query->whereDate('date', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->whereDate('date', '<=', $filters['date_to']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $perPage = $filters['per_page'] ?? 15;

        return $query->latest('date')->paginate($perPage);
    }

    public function myAttendance(int $userId): array
    {
        $today = Attendance::where('user_id', $userId)
            ->whereDate('date', today())
            ->first();

        $monthAttendance = Attendance::where('user_id', $userId)
            ->whereMonth('date', now()->month)
            ->whereYear('date', now()->year)
            ->get();

        return [
            'today' => $today,
            'month_summary' => [
                'total_days' => $monthAttendance->count(),
                'present' => $monthAttendance->where('status', 'present')->count(),
                'late' => $monthAttendance->where('status', 'late')->count(),
                'partial' => $monthAttendance->where('status', 'partial')->count(),
                'absent' => $monthAttendance->where('status', 'absent')->count(),
            ],
            'history' => $monthAttendance->sortByDesc('date'),
        ];
    }

    public function recordLogin(int $userId): Attendance
    {
        $today = today();
        $now = Carbon::now();

        $attendance = Attendance::firstOrCreate(
            ['user_id' => $userId, 'date' => $today],
            [
                'login_time' => $now,
                'status' => 'present',
                'shift' => 'general',
            ]
        );

        // Determine if late (assuming 9 AM start)
        if ($now->hour >= 9 && $now->minute > 0 && $attendance->status === 'present') {
            $attendance->update(['status' => 'late']);
        }

        if ($now->hour >= 9 && $attendance->login_time->diffInMinutes($now) < 1) {
            // Just created
        }

        return $attendance->fresh();
    }

    public function recordLogout(int $userId): ?Attendance
    {
        $attendance = Attendance::where('user_id', $userId)
            ->whereDate('date', today())
            ->first();

        if (!$attendance) {
            return null;
        }

        $attendance->update(['logout_time' => Carbon::now()]);

        // Check if partial day
        if ($attendance->login_time && $attendance->logout_time) {
            $hours = $attendance->login_time->diffInMinutes($attendance->logout_time) / 60;
            if ($hours < 6) {
                $attendance->update(['status' => 'partial']);
            }
        }

        return $attendance->fresh();
    }
}
