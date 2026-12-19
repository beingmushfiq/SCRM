<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\CallLog;
use App\Models\Order;
use App\Models\ReturnOrder;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;

class PerformanceService
{
    public function index(): array
    {
        return User::forCurrentTenant()
            ->where('status', 'active')
            ->get()
            ->map(fn (User $user) => $this->calculatePerformance($user))
            ->values()
            ->all();
    }

    public function show(int $userId): array
    {
        $user = User::forCurrentTenant()->findOrFail($userId);

        return $this->calculatePerformance($user);
    }

    private function calculatePerformance(User $user): array
    {
        $monthStart = Carbon::now()->startOfMonth();
        $monthEnd = Carbon::now()->endOfMonth();
        $role = $user->role?->value ?? $user->role;

        // Attendance score (weight 20%)
        $attendanceDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->count();
        $presentDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->where('status', 'present')
            ->count();
        $lateDays = Attendance::where('user_id', $user->id)
            ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->where('status', 'late')
            ->count();
        $attendanceScore = $attendanceDays > 0
            ? round((($presentDays + ($lateDays * 0.5)) / $attendanceDays) * 100, 2)
            : null;

        // Task score (weight 20%)
        $totalTasks = Task::where('assigned_to', $user->id)
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();
        $completedTasks = Task::where('assigned_to', $user->id)
            ->where('status', 'completed')
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();
        $taskScore = $totalTasks > 0
            ? round(($completedTasks / $totalTasks) * 100, 2)
            : null;

        // Orders & return rate inverse (weights 40% & 20%)
        $ordersQuery = Order::where(function ($q) use ($user) {
            $q->where('assigned_agent', $user->id)
                ->orWhere('assigned_fulfillment', $user->id);
        })->whereBetween('created_at', [$monthStart, $monthEnd]);

        $totalOrders = (clone $ordersQuery)->count();
        $completedOrders = (clone $ordersQuery)->where('status', 'delivered')->count();
        $orderIds = (clone $ordersQuery)->pluck('id');
        $returnedCount = $orderIds->isNotEmpty()
            ? ReturnOrder::whereIn('order_id', $orderIds)->count()
            : 0;

        $orderScore = $totalOrders > 0
            ? round(($completedOrders / $totalOrders) * 100, 2)
            : null;
        $returnInverseScore = $totalOrders > 0
            ? round(max(0, 100 - (($returnedCount / $totalOrders) * 100)), 2)
            : null;

        // Telesales metrics if role is telesales
        $callsCount = 0;
        $successfulCalls = 0;
        if ($role === 'telesales') {
            $callsQuery = CallLog::where('telesales_id', $user->id)
                ->whereBetween('call_date', [$monthStart, $monthEnd]);
            $callsCount = (clone $callsQuery)->count();
            $successfulCalls = (clone $callsQuery)->whereIn('call_status', ['success', 'confirmed'])->count();

            $conversionScore = $callsCount > 0 ? round(($successfulCalls / $callsCount) * 100, 2) : null;
            $volumeScore = $callsCount > 0 ? min(100, round(($callsCount / 100) * 100, 2)) : null;

            $weighted = [
                ['score' => $conversionScore, 'weight' => 0.40],
                ['score' => $volumeScore, 'weight' => 0.20],
                ['score' => $attendanceScore, 'weight' => 0.20],
                ['score' => $taskScore, 'weight' => 0.20],
            ];
        } else {
            // Formula: Orders (40%) + Attendance (20%) + Return Rate Inverse (20%) + Tasks (20%)
            $weighted = [
                ['score' => $orderScore, 'weight' => 0.40],
                ['score' => $attendanceScore, 'weight' => 0.20],
                ['score' => $returnInverseScore, 'weight' => 0.20],
                ['score' => $taskScore, 'weight' => 0.20],
            ];
        }

        // Normalize weights over active metrics so 0 assigned tasks don't unfairly zero out the employee
        $activeWeight = collect($weighted)->filter(fn ($m) => $m['score'] !== null)->sum('weight');
        $overallScore = $activeWeight > 0
            ? round(collect($weighted)->filter(fn ($m) => $m['score'] !== null)->sum(fn ($m) => $m['score'] * $m['weight']) / $activeWeight, 2)
            : 0.0;

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $role,
                'shift' => $user->shift,
            ],
            'performance' => [
                'attendance_score' => $attendanceScore ?? 0,
                'task_score' => $taskScore ?? 0,
                'order_score' => $orderScore ?? 0,
                'return_rate_score' => $returnInverseScore ?? 100,
                'overall_score' => $overallScore,
                'formula' => $role === 'telesales'
                    ? 'Conversion (40%) + Call Volume (20%) + Attendance (20%) + Tasks (20%)'
                    : 'Orders (40%) + Attendance (20%) + Return Rate (20%) + Tasks (20%)',
                'details' => [
                    'attendance' => ['total_days' => $attendanceDays, 'present' => $presentDays, 'late' => $lateDays],
                    'tasks' => ['total' => $totalTasks, 'completed' => $completedTasks],
                    'orders' => ['total' => $totalOrders, 'completed' => $completedOrders, 'returned' => $returnedCount],
                    'calls' => ['total' => $callsCount, 'successful' => $successfulCalls],
                ],
            ],
        ];
    }
}
