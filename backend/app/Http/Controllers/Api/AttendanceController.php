<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AttendanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function __construct(
        private AttendanceService $attendanceService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['user_id', 'date', 'date_from', 'date_to', 'status', 'per_page']);
        $attendance = $this->attendanceService->index($filters);
        return response()->json(['success' => true, 'data' => $attendance]);
    }

    public function myAttendance(Request $request): JsonResponse
    {
        $attendance = $this->attendanceService->myAttendance($request->user()->id);
        return response()->json(['success' => true, 'data' => $attendance]);
    }

    public function recordLogin(Request $request): JsonResponse
    {
        $attendance = $this->attendanceService->recordLogin($request->user()->id);
        return response()->json(['success' => true, 'data' => $attendance]);
    }

    public function recordLogout(Request $request): JsonResponse
    {
        $attendance = $this->attendanceService->recordLogout($request->user()->id);

        if (!$attendance) {
            return response()->json([
                'success' => false,
                'message' => 'No attendance record found for today',
            ], 404);
        }

        return response()->json(['success' => true, 'data' => $attendance]);
    }
}
