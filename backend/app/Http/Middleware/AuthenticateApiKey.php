<?php

namespace App\Http\Middleware;

use App\Models\ApiKey;
use App\Models\Tenant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiKey
{
    public function handle(Request $request, Closure $next, ?string $requiredScope = null): Response
    {
        $rawKey = $request->header('X-API-Key');
        if (! $rawKey) {
            $bearer = $request->bearerToken();
            if ($bearer && str_starts_with($bearer, 'scrm_')) {
                $rawKey = $bearer;
            }
        }

        if (! $rawKey) {
            return response()->json(['success' => false, 'message' => 'Missing API key'], 401);
        }

        $hash = hash('sha256', $rawKey);
        $apiKey = ApiKey::withoutGlobalScopes()
            ->where('key_hash', $hash)
            ->whereNull('revoked_at')
            ->first();

        if (! $apiKey) {
            return response()->json(['success' => false, 'message' => 'Invalid or revoked API key'], 401);
        }

        if ($requiredScope && ! $apiKey->hasScope($requiredScope)) {
            return response()->json([
                'success' => false,
                'message' => "API key missing required scope: {$requiredScope}",
            ], 403);
        }

        $tenant = Tenant::find($apiKey->tenant_id);
        if (! $tenant || $tenant->status !== 'active') {
            return response()->json(['success' => false, 'message' => 'Tenant workspace inactive'], 403);
        }

        app()->instance('current_tenant', $tenant);
        $apiKey->update(['last_used_at' => now()]);
        $request->attributes->set('api_key', $apiKey);

        return $next($request);
    }
}
