<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenant
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->tenant_id) {
            $tenant = Tenant::find($user->tenant_id);

            if (! $tenant || $tenant->status !== 'active') {
                return response()->json([
                    'success' => false,
                    'message' => 'Tenant workspace is inactive or suspended.',
                ], 403);
            }

            app()->instance('current_tenant', $tenant);
        } elseif ($slug = $request->header('X-Tenant-Slug')) {
            $tenant = Tenant::where('slug', $slug)->where('status', 'active')->first();
            if ($tenant) {
                app()->instance('current_tenant', $tenant);
            }
        }

        return $next($request);
    }
}
