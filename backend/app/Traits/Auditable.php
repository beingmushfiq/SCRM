<?php

namespace App\Traits;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

trait Auditable
{
    private const REDACTED_KEYS = [
        'password',
        'password_confirmation',
        'remember_token',
        'api_key',
        'credentials',
        'webhook_secret',
        'token',
        'secret',
    ];

    public static function bootAuditable(): void
    {
        static::created(function (Model $model): void {
            static::writeAuditEntry($model, 'created', null, static::redactAttributes($model->getAttributes()));
        });

        static::updated(function (Model $model): void {
            $changes = $model->getChanges();
            unset($changes['updated_at']);

            if (empty($changes)) {
                return;
            }

            $oldValues = [];
            foreach (array_keys($changes) as $key) {
                $oldValues[$key] = $model->getOriginal($key);
            }

            static::writeAuditEntry(
                $model,
                'updated',
                static::redactAttributes($oldValues),
                static::redactAttributes($changes)
            );
        });

        static::deleted(function (Model $model): void {
            static::writeAuditEntry($model, 'deleted', static::redactAttributes($model->getOriginal()), null);
        });
    }

    private static function writeAuditEntry(
        Model $model,
        string $action,
        ?array $oldValues,
        ?array $newValues
    ): void {
        // Avoid infinite recursion when auditing AuditLog itself
        if ($model instanceof AuditLog) {
            return;
        }

        try {
            $request = app()->bound('request') ? request() : null;
            $tenantId = $model->getAttribute('tenant_id')
                ?? (app()->bound('current_tenant') ? app('current_tenant')?->id : null)
                ?? Auth::user()?->tenant_id;

            AuditLog::withoutGlobalScopes()->create([
                'tenant_id' => $tenantId,
                'user_id' => Auth::id(),
                'action' => $action,
                'model_type' => class_basename($model),
                'model_id' => $model->getKey(),
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => $request?->ip(),
                'user_agent' => $request?->userAgent(),
            ]);
        } catch (\Throwable) {
            // Never break domain writes if audit log table isn't ready yet during migrations
        }
    }

    private static function redactAttributes(array $attributes): array
    {
        foreach (self::REDACTED_KEYS as $key) {
            if (array_key_exists($key, $attributes)) {
                $attributes[$key] = '[REDACTED]';
            }
        }

        return $attributes;
    }
}
