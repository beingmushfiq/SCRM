<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::routes(['middleware' => ['auth:sanctum']]);

Broadcast::channel('users.{userId}', function ($user, int $userId) {
    return (int) $user->id === $userId;
});

Broadcast::channel('tenant.{tenantId}.orders', function ($user, int $tenantId) {
    return (int) $user->tenant_id === $tenantId;
});

Broadcast::channel('tenant.{tenantId}.inbox', function ($user, int $tenantId) {
    return (int) $user->tenant_id === $tenantId;
});
