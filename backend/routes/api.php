<?php

use App\Http\Controllers\Api\AiAgentController;
use App\Http\Controllers\Api\AiSettingsController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuditController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BillingController;
use App\Http\Controllers\Api\CommentAutomationController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DeveloperController;
use App\Http\Controllers\Api\FulfillmentController;
use App\Http\Controllers\Api\InboxController;
use App\Http\Controllers\Api\IntegrationController;
use App\Http\Controllers\Api\KnowledgeBaseController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\LogisticsController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PerformanceController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProfitController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TrackingController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\WebhookController;
use App\Http\Controllers\Api\WorkflowController;
use Illuminate\Support\Facades\Route;

// Public Routes (rate limited)
Route::middleware('throttle:10,1')->post('/auth/login', [AuthController::class, 'login']);

// Public Order Tracking Portal (rate limited, phone last-4 verified)
Route::middleware('throttle:30,1')->prefix('public/track')->group(function () {
    Route::get('/', [TrackingController::class, 'lookup']);
    Route::post('/request', [TrackingController::class, 'requestChange']);
});

// Tenant-scoped Public Webhooks (signature verified inside controller)
Route::middleware('throttle:120,1')->prefix('webhooks/{tenantSlug}/{category}/{provider}')->group(function () {
    Route::get('/', [WebhookController::class, 'verify']);
    Route::post('/', [WebhookController::class, 'handle']);
});

// Public REST API v1 (authenticated via X-API-Key or Bearer scrm_...)
Route::middleware('throttle:120,1')->prefix('v1')->group(function () {
    Route::middleware('api.key:orders:read')->get('/orders', [DeveloperController::class, 'v1Orders']);
    Route::middleware('api.key:orders:write')->post('/orders', [DeveloperController::class, 'v1CreateOrder']);
    Route::middleware('api.key:customers:read')->get('/customers', [DeveloperController::class, 'v1Customers']);
});

// Protected Routes (Sanctum + Tenant resolution + Audit trail)
Route::middleware(['auth:sanctum', 'tenant', 'audit'])->group(function () {

    // Auth Routes
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/refresh', [AuthController::class, 'refresh']);
        Route::get('/me', [AuthController::class, 'me']);
    });

    // Dashboard (role-scoped inside service)
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Minimal user list for dropdown assignees (all authenticated roles)
    Route::get('/users/assignees', [UserController::class, 'assignees']);

    // Customers (Admin & Agent)
    Route::middleware('role:admin,agent')->group(function () {
        Route::prefix('customers')->group(function () {
            Route::get('/check-duplicate', [CustomerController::class, 'checkDuplicate']);
            Route::get('/{id}/timeline', [CustomerController::class, 'timeline']);
        });
        Route::apiResource('customers', CustomerController::class);
    });

    // Orders & Logistics (Admin, Agent, Fulfillment)
    Route::middleware('role:admin,agent,fulfillment')->group(function () {
        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{id}', [OrderController::class, 'show']);
        Route::post('/orders/{id}/status', [OrderController::class, 'updateStatus']);
        Route::post('/orders/{orderId}/ship', [LogisticsController::class, 'ship']);
        Route::get('/orders/{orderId}/label', [LogisticsController::class, 'label']);
    });
    Route::middleware('role:admin,agent')->group(function () {
        Route::post('/orders/extract', [OrderController::class, 'extract']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::put('/orders/{id}', [OrderController::class, 'update']);
        Route::patch('/orders/{id}', [OrderController::class, 'update']);
        Route::post('/orders/{orderId}/payment-link', [PaymentController::class, 'createLink']);
    });
    Route::middleware('role:admin')->delete('/orders/{id}', [OrderController::class, 'destroy']);

    // Inventory & Products (Admin, Agent, Fulfillment read; Admin/Fulfillment write)
    Route::middleware('role:admin,agent,fulfillment')->group(function () {
        Route::get('/products', [ProductController::class, 'index']);
        Route::get('/products/{id}', [ProductController::class, 'show']);
        Route::get('/variants/{variantId}/movements', [ProductController::class, 'movements']);
    });
    Route::middleware('role:admin,fulfillment')->group(function () {
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{id}', [ProductController::class, 'update']);
        Route::delete('/products/{id}', [ProductController::class, 'destroy']);
        Route::post('/products/{productId}/variants', [ProductController::class, 'addVariant']);
        Route::post('/variants/{variantId}/adjust-stock', [ProductController::class, 'adjustStock']);
    });

    // Omnichannel Inbox (Admin, Agent, Telesales)
    Route::middleware('role:admin,agent,telesales')->prefix('inbox')->group(function () {
        Route::get('/canned-responses', [InboxController::class, 'cannedResponses']);
        Route::post('/canned-responses', [InboxController::class, 'storeCannedResponse']);
        Route::delete('/canned-responses/{id}', [InboxController::class, 'deleteCannedResponse']);
        Route::get('/conversations', [InboxController::class, 'conversations']);
        Route::get('/conversations/{id}', [InboxController::class, 'show']);
        Route::put('/conversations/{id}', [InboxController::class, 'update']);
        Route::post('/conversations/{id}/reply', [InboxController::class, 'reply']);
        Route::post('/conversations/{id}/ai-draft', [InboxController::class, 'aiDraft']);
        Route::post('/conversations/{id}/extract-order', [InboxController::class, 'extractOrder']);
    });

    // Hybrid RAG Knowledge Base & AI Comment-to-DM Automation
    Route::middleware('role:admin,agent,telesales')->group(function () {
        Route::get('/knowledge-base', [KnowledgeBaseController::class, 'index']);
        Route::post('/knowledge-base', [KnowledgeBaseController::class, 'store']);
        Route::put('/knowledge-base/{id}', [KnowledgeBaseController::class, 'update']);
        Route::delete('/knowledge-base/{id}', [KnowledgeBaseController::class, 'destroy']);
        Route::post('/knowledge-base/test-query', [KnowledgeBaseController::class, 'testQuery']);
        Route::get('/social-comments', [CommentAutomationController::class, 'index']);
        Route::post('/social-comments/simulate', [CommentAutomationController::class, 'simulate']);
    });

    // Payments & COD Reconciliation (Admin & Agent)
    Route::middleware('role:admin,agent')->group(function () {
        Route::get('/payments', [PaymentController::class, 'index']);
    });
    Route::middleware('role:admin')->post('/payments/{id}/reconcile', [PaymentController::class, 'reconcile']);

    // Leads (Admin & Telesales)
    Route::middleware('role:admin,telesales')->group(function () {
        Route::post('/leads/assign', [LeadController::class, 'assign']);
        Route::post('/leads/auto-assign', [LeadController::class, 'autoAssign']);
        Route::post('/leads/{id}/score', [LeadController::class, 'score']);
        Route::get('/leads/{id}/call-logs', [LeadController::class, 'callLogs']);
        Route::post('/leads/{id}/log-call', [LeadController::class, 'logCall']);
        Route::post('/leads/{id}/follow-up', [LeadController::class, 'followUp']);
        Route::post('/call-logs/{callLogId}/analyze', [LeadController::class, 'analyzeCall']);
        Route::apiResource('leads', LeadController::class);
    });

    // Autonomous AI COD-Confirmation Agents (Admin & Agent)
    Route::middleware('role:admin,agent')->prefix('ai-agents')->group(function () {
        Route::get('/sessions', [AiAgentController::class, 'sessions']);
        Route::post('/orders/{orderId}/confirm', [AiAgentController::class, 'initiateCod']);
        Route::post('/sessions/{id}/reply', [AiAgentController::class, 'reply']);
        Route::post('/sessions/{id}/resolve', [AiAgentController::class, 'resolve']);
    });

    // No-Code Workflow Engine (Admin only)
    Route::middleware('role:admin')->prefix('workflows')->group(function () {
        Route::get('/', [WorkflowController::class, 'index']);
        Route::post('/', [WorkflowController::class, 'store']);
        Route::get('/{id}', [WorkflowController::class, 'show']);
        Route::put('/{id}', [WorkflowController::class, 'update']);
        Route::delete('/{id}', [WorkflowController::class, 'destroy']);
        Route::post('/{id}/dry-run', [WorkflowController::class, 'dryRun']);
        Route::get('/{id}/runs', [WorkflowController::class, 'runs']);
    });

    // Fulfillment (Admin & Fulfillment)
    Route::middleware('role:admin,fulfillment')->prefix('fulfillment')->group(function () {
        Route::get('/', [FulfillmentController::class, 'index']);
        Route::put('/orders/{orderId}/status', [FulfillmentController::class, 'updateStatus']);
        Route::get('/returns', [FulfillmentController::class, 'returns']);
        Route::post('/returns', [FulfillmentController::class, 'createReturn']);
        Route::put('/returns/{id}', [FulfillmentController::class, 'updateReturn']);
        Route::get('/exchanges', [FulfillmentController::class, 'exchanges']);
        Route::post('/exchanges', [FulfillmentController::class, 'createExchange']);
        Route::put('/exchanges/{id}', [FulfillmentController::class, 'updateExchange']);
    });

    // Tasks (all authenticated roles)
    Route::apiResource('tasks', TaskController::class);

    // Attendance
    Route::prefix('attendance')->group(function () {
        Route::get('/my', [AttendanceController::class, 'myAttendance']);
        Route::post('/login', [AttendanceController::class, 'recordLogin']);
        Route::post('/logout', [AttendanceController::class, 'recordLogout']);
    });
    Route::middleware('role:admin')->get('/attendance', [AttendanceController::class, 'index']);

    // Performance
    Route::middleware('role:admin')->get('/performance', [PerformanceController::class, 'index']);
    Route::get('/performance/{id}', [PerformanceController::class, 'show']);

    // Reports (Admin only)
    Route::middleware('role:admin')->prefix('reports')->group(function () {
        Route::get('/summary', [ReportController::class, 'summary']);
        Route::get('/sales', [ReportController::class, 'sales']);
        Route::get('/employees', [ReportController::class, 'employees']);
        Route::get('/orders', [ReportController::class, 'orders']);
        Route::get('/telesales', [ReportController::class, 'telesales']);
        Route::get('/export', [ReportController::class, 'export']);
    });

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::put('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::put('/notifications/{id}/read', [NotificationController::class, 'markRead']);

    // Admin Only Routes
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::get('/audit-logs', [AuditController::class, 'index']);
        Route::get('/settings', [SettingsController::class, 'index']);
        Route::put('/settings', [SettingsController::class, 'update']);
        Route::get('/settings/ai', [AiSettingsController::class, 'index']);
        Route::put('/settings/ai', [AiSettingsController::class, 'update']);
        Route::get('/integrations', [IntegrationController::class, 'index']);
        Route::put('/integrations/{category}/{provider}', [IntegrationController::class, 'update']);
        Route::post('/integrations/{category}/{provider}/test', [IntegrationController::class, 'test']);

        // Profit OS Unit Economics
        Route::get('/profit/summary', [ProfitController::class, 'summary']);
        Route::get('/profit/ad-spends', [ProfitController::class, 'adSpends']);
        Route::post('/profit/ad-spends', [ProfitController::class, 'storeAdSpend']);
        Route::delete('/profit/ad-spends/{id}', [ProfitController::class, 'destroyAdSpend']);

        // Developer Portal (API Keys & Outbound Webhooks)
        Route::get('/developer/api-keys', [DeveloperController::class, 'listApiKeys']);
        Route::post('/developer/api-keys', [DeveloperController::class, 'createApiKey']);
        Route::delete('/developer/api-keys/{id}', [DeveloperController::class, 'revokeApiKey']);
        Route::get('/developer/webhooks', [DeveloperController::class, 'listWebhooks']);
        Route::post('/developer/webhooks', [DeveloperController::class, 'createWebhook']);
        Route::delete('/developer/webhooks/{id}', [DeveloperController::class, 'deleteWebhook']);
        Route::post('/developer/webhooks/{id}/ping', [DeveloperController::class, 'pingWebhook']);
        Route::get('/developer/webhooks/{id}/deliveries', [DeveloperController::class, 'webhookDeliveries']);

        // SaaS Billing & Usage Metering
        Route::get('/billing', [BillingController::class, 'index']);
        Route::post('/billing/upgrade', [BillingController::class, 'upgrade']);
    });
});
