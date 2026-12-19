<?php

namespace App\Http\Middleware;

use App\Services\AuditService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuditMiddleware
{
    private const REDACTED_FIELDS = [
        'password',
        'password_confirmation',
        'api_key',
        'credentials',
        'webhook_secret',
        'token',
        'secret',
    ];

    public function __construct(
        private AuditService $auditService
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if (
            $request->user()
            && in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)
            && ! str_starts_with($request->path(), 'api/auth/')
            && ! str_starts_with($request->path(), 'api/notifications/')
            && $request->path() !== 'api/orders/extract'
            && $response->isSuccessful()
        ) {
            $routeId = $request->route('id')
                ?? $request->route('orderId')
                ?? $request->route('customer')
                ?? $request->route('order')
                ?? $request->route('lead')
                ?? $request->route('task')
                ?? $request->route('user');

            $modelId = is_numeric($routeId) ? (int) $routeId : null;

            $this->auditService->log(
                userId: $request->user()->id,
                action: $this->getAction($request),
                modelType: $this->getModelType($request),
                modelId: $modelId,
                oldValues: null,
                newValues: $request->except(self::REDACTED_FIELDS),
                request: $request
            );
        }

        return $response;
    }

    private function getAction(Request $request): string
    {
        return match ($request->method()) {
            'POST' => 'api_create',
            'PUT', 'PATCH' => 'api_update',
            'DELETE' => 'api_delete',
            default => 'unknown',
        };
    }

    private function getModelType(Request $request): ?string
    {
        $segments = array_values(array_filter(
            explode('/', $request->path()),
            fn ($s) => $s !== 'api'
        ));

        return $segments[0] ?? null;
    }
}
