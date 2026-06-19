<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuditController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\FulfillmentController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PerformanceController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected Routes
Route::middleware('auth:sanctum')->group(function () {

    // Auth Routes
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/refresh', [AuthController::class, 'refresh']);
        Route::get('/me', [AuthController::class, 'me']);
    });

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Customers
    Route::prefix('customers')->group(function () {
        Route::get('/check-duplicate', [CustomerController::class, 'checkDuplicate']);
        Route::get('/{id}/timeline', [CustomerController::class, 'timeline']);
    });
    Route::apiResource('customers', CustomerController::class);

    // Orders
    Route::post('/orders/{id}/status', [OrderController::class, 'updateStatus']);
    Route::post('/orders/extract', [OrderController::class, 'extract']);
    Route::apiResource('orders', OrderController::class);

    // Leads
    Route::post('/leads/assign', [LeadController::class, 'assign']);
    Route::get('/leads/{id}/call-logs', [LeadController::class, 'callLogs']);
    Route::post('/leads/{id}/log-call', [LeadController::class, 'logCall']);
    Route::apiResource('leads', LeadController::class);

    // Fulfillment
    Route::prefix('fulfillment')->group(function () {
        Route::get('/', [FulfillmentController::class, 'index']);
        Route::put('/orders/{orderId}/status', [FulfillmentController::class, 'updateStatus']);
        Route::post('/returns', [FulfillmentController::class, 'createReturn']);
        Route::put('/returns/{id}', [FulfillmentController::class, 'updateReturn']);
        Route::post('/exchanges', [FulfillmentController::class, 'createExchange']);
        Route::put('/exchanges/{id}', [FulfillmentController::class, 'updateExchange']);
    });

    // Tasks
    Route::apiResource('tasks', TaskController::class);

    // Attendance
    Route::prefix('attendance')->group(function () {
        Route::get('/my', [AttendanceController::class, 'myAttendance']);
        Route::post('/login', [AttendanceController::class, 'recordLogin']);
        Route::post('/logout', [AttendanceController::class, 'recordLogout']);
    });
    Route::get('/attendance', [AttendanceController::class, 'index']);

    // Performance
    Route::get('/performance', [PerformanceController::class, 'index']);
    Route::get('/performance/{id}', [PerformanceController::class, 'show']);

    // Reports
    Route::prefix('reports')->group(function () {
        Route::get('/sales', [ReportController::class, 'sales']);
        Route::get('/employees', [ReportController::class, 'employees']);
        Route::get('/orders', [ReportController::class, 'orders']);
        Route::get('/telesales', [ReportController::class, 'telesales']);
        Route::get('/export', [ReportController::class, 'export']);
    });

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::put('/notifications/{id}/read', [NotificationController::class, 'markRead']);
    Route::put('/notifications/read-all', [NotificationController::class, 'markAllRead']);

    // Admin Only Routes
    Route::middleware('role:admin')->group(function () {
        // Users
        Route::apiResource('users', UserController::class);

        // Audit Logs
        Route::get('/audit-logs', [AuditController::class, 'index']);

        // Settings
        Route::get('/settings', [SettingsController::class, 'index']);
        Route::put('/settings', [SettingsController::class, 'update']);
    });
});
