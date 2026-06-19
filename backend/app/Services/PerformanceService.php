<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Order;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;

class PerformanceService
{
    public function index()
    {
        $users = User::where('status', 'active')->get();

        return $users->map(function ($user) {
            return $this->calculatePerformance($user);
        });
    }

    public function show(int $userId): array
    {
        $user = User::findOrFail($userId);
        return $this->calculatePerformance($user);
    }

    private function calculatePerformance(User $user): array
    {
        $monthStart = Carbon::now()->startOfMonth();
        $monthEnd = Carbon::now()->endOfMonth();

        // Attendance score
        $attendanceDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->count();

        $presentDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->where('status', 'present')
            ->count();

        $lateDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->where('status', 'late')
            ->count();

        $attendanceScore = $attendanceDays > 0
            ? round((($presentDays + ($lateDays * 0.5)) / $attendanceDays) * 100, 2)
            : 0;

        // Task score
        $totalTasks = Task::where('assigned_to', $user->id)
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();

        $completedTasks = Task::where('assigned_to', $user->id)
            ->where('status', 'completed')
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();

        $taskScore = $totalTasks > 0
            ? round(($completedTasks / $totalTasks) * 100, 2)
            : 0;

        // Order score (for agents and fulfillment)
        $totalOrders = Order::where(function ($q) use ($user) {
            $q->where('assigned_agent', $user->id)
                ->orWhere('assigned_fulfillment', $user->id);
        })
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();

        $completedOrders = Order::where(function ($q) use ($user) {
            $q->where('assigned_agent', $user->id)
                ->orWhere('assigned_fulfillment', $user->id);
        })
            ->where('status', 'delivered')
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();

        $orderScore = $totalOrders > 0
            ? round(($completedOrders / $totalOrders) * 100, 2)
            : 0;

        // Overall performance score
        $overallScore = round(($attendanceScore * 0.3) + ($taskScore * 0.3) + ($orderScore * 0.4), 2);

        return [
            'user' => $user,
            'performance' => [
                'attendance_score' => $attendanceScore,
                'task_score' => $taskScore,
                'order_score' => $orderScore,
                'overall_score' => $overallScore,
                'details' => [
                    'attendance' => [
                        'total_days' => $attendanceDays,
                        'present' => $presentDays,
                        'late' => $lateDays,
                    ],
                    'tasks' => [
                        'total' => $totalTasks,
                        'completed' => $completedTasks,
                    ],
                    'orders' => [
                        'total' => $totalOrders,
                        'completed' => $completedOrders,
                    ],
                ],
            ],
        ];
    }
}
