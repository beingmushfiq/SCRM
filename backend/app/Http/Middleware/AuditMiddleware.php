<?php

namespace App\Http\Middleware;

use App\Services\AuditService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuditMiddleware
{
    public function __construct(
        private AuditService $auditService
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->user() && in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'])) {
            $this->auditService->log(
                userId: $request->user()->id,
                action: $this->getAction($request),
                modelType: $this->getModelType($request),
                modelId: $request->route('id'),
                oldValues: null,
                newValues: $request->except(['password', 'password_confirmation']),
                request: $request
            );
        }

        return $response;
    }

    private function getAction(Request $request): string
    {
        return match ($request->method()) {
            'POST' => 'create',
            'PUT', 'PATCH' => 'update',
            'DELETE' => 'delete',
            default => 'unknown',
        };
    }

    private function getModelType(Request $request): ?string
    {
        $path = $request->path();
        $segments = explode('/', $path);

        // Remove 'api' prefix if present
        $segments = array_values(array_filter($segments, fn($s) => $s !== 'api'));

        return $segments[0] ?? null;
    }
}
