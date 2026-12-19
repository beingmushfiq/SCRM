<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Setting;
use Carbon\Carbon;

class AttendanceService
{
    public function index(array $filters = [])
    {
        $query = Attendance::with('user');

        if (! empty($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }

        if (! empty($filters['date'])) {
            $query->whereDate('date', $filters['date']);
        }

        if (! empty($filters['date_from'])) {
            $query->whereDate('date', '>=', $filters['date_from']);
        }

        if (! empty($filters['date_to'])) {
            $query->whereDate('date', '<=', $filters['date_to']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $perPage = (int) ($filters['per_page'] ?? 15);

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
                'present' => $monthAttendance->filter(fn ($a) => ($a->status?->value ?? $a->status) === 'present')->count(),
                'late' => $monthAttendance->filter(fn ($a) => ($a->status?->value ?? $a->status) === 'late')->count(),
                'partial' => $monthAttendance->filter(fn ($a) => ($a->status?->value ?? $a->status) === 'partial')->count(),
                'absent' => $monthAttendance->filter(fn ($a) => ($a->status?->value ?? $a->status) === 'absent')->count(),
            ],
            'history' => $monthAttendance->sortByDesc('date')->values()->all(),
        ];
    }

    public function recordLogin(int $userId): Attendance
    {
        $today = today();
        $now = Carbon::now();

        $shiftStartStr = (string) Setting::getValue('shift_start_time', '09:00');
        $lateThreshold = (int) Setting::getValue('late_threshold_minutes', 15);
        $defaultShift = (string) Setting::getValue('default_shift', 'general');

        [$hour, $minute] = array_pad(explode(':', $shiftStartStr), 2, 0);
        $shiftStart = $today->copy()->setTime((int) $hour, (int) $minute);
        $isLate = $now->gt($shiftStart->copy()->addMinutes($lateThreshold));

        $attendance = Attendance::firstOrCreate(
            ['user_id' => $userId, 'date' => $today->toDateString()],
            [
                'login_time' => $now,
                'status' => $isLate ? 'late' : 'present',
                'shift' => $defaultShift,
            ]
        );

        return $attendance->fresh();
    }

    public function recordLogout(int $userId): ?Attendance
    {
        $attendance = Attendance::where('user_id', $userId)
            ->whereDate('date', today())
            ->first();

        if (! $attendance) {
            return null;
        }

        $now = Carbon::now();
        $minHours = (float) Setting::getValue('min_working_hours', 6);
        $currentStatus = $attendance->status?->value ?? $attendance->status;

        $update = ['logout_time' => $now];

        if ($attendance->login_time) {
            $hours = $attendance->login_time->diffInMinutes($now) / 60;
            // Preserve 'late' status instead of silently overwriting it with 'partial'
            if ($hours < $minHours && $currentStatus !== 'late') {
                $update['status'] = 'partial';
            }
        }

        $attendance->update($update);

        return $attendance->fresh();
    }
}
