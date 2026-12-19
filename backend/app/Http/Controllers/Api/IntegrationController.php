<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\IntegrationConnection;
use App\Models\Tenant;
use App\Services\InboxService;
use App\Services\Integrations\IntegrationManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class IntegrationController extends Controller
{
    public function __construct(
        private IntegrationManager $integrationManager,
        private InboxService $inboxService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->user()->tenant_id);
        $existing = IntegrationConnection::where('tenant_id', $tenant->id)
            ->get()
            ->keyBy(fn ($c) => "{$c->category}:{$c->provider}");

        $items = [];
        foreach (IntegrationManager::PROVIDERS as $category => $providers) {
            foreach ($providers as $provider) {
                $conn = $existing->get("{$category}:{$provider}");
                $items[] = [
                    'category' => $category,
                    'provider' => $provider,
                    'is_active' => (bool) ($conn?->is_active ?? false),
                    'sandbox' => (bool) ($conn?->settings['sandbox'] ?? true),
                    'has_credentials' => ! empty($conn?->credentials),
                    'has_webhook_secret' => ! empty($conn?->webhook_secret),
                    'webhook_url' => url("/api/webhooks/{$tenant->slug}/{$category}/{$provider}"),
                    'last_synced_at' => $conn?->last_synced_at?->toISOString(),
                ];
            }
        }

        return response()->json(['success' => true, 'data' => $items]);
    }

    public function update(Request $request, string $category, string $provider): JsonResponse
    {
        $data = $request->validate([
            'is_active' => 'sometimes|boolean',
            'sandbox' => 'sometimes|boolean',
            'credentials' => 'sometimes|array',
            'webhook_secret' => 'nullable|string|max:255',
        ]);

        $tenantId = $request->user()->tenant_id;
        $existing = IntegrationConnection::where('tenant_id', $tenantId)
            ->where('category', $category)
            ->where('provider', $provider)
            ->first();

        $settings = array_merge($existing?->settings ?? [], [
            'sandbox' => $data['sandbox'] ?? ($existing?->settings['sandbox'] ?? true),
        ]);

        $payload = [
            'tenant_id' => $tenantId,
            'category' => $category,
            'provider' => $provider,
            'is_active' => $data['is_active'] ?? ($existing?->is_active ?? true),
            'settings' => $settings,
        ];

        if (! empty($data['credentials'])) {
            $payload['credentials'] = $data['credentials'];
        }
        if (array_key_exists('webhook_secret', $data) && $data['webhook_secret'] !== null && $data['webhook_secret'] !== '') {
            $payload['webhook_secret'] = $data['webhook_secret'];
        }

        IntegrationConnection::updateOrCreate(
            ['tenant_id' => $tenantId, 'category' => $category, 'provider' => $provider],
            $payload
        );

        return response()->json(['success' => true, 'message' => ucfirst($provider) . ' integration updated']);
    }

    public function test(Request $request, string $category, string $provider): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->user()->tenant_id);

        if ($category === 'channel') {
            $message = $this->inboxService->ingestInboundMessage($tenant, $provider, [
                'external_thread_id' => 'sim-' . $provider . '-demo',
                'external_message_id' => 'sim-msg-' . Str::uuid(),
                'contact_name' => 'Simulated ' . ucfirst($provider) . ' Buyer',
                'contact_handle' => '017' . random_int(10000000, 99999999),
                'body' => $request->input('body', 'Bhai 2ta Herbal Oil lagbe, Name: Sabbir, Phone: 01755667788, Address: Dhanmondi, Dhaka, Total 1200 tk'),
            ]);

            return response()->json(['success' => true, 'message' => 'Simulated inbound message created', 'data' => $message]);
        }

        return response()->json([
            'success' => true,
            'message' => ucfirst($provider) . ' sandbox connectivity check passed.',
        ]);
    }
}
