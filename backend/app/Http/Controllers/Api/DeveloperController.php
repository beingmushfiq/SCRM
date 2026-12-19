<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiKey;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OutboundWebhook;
use App\Services\OutboundWebhookService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class DeveloperController extends Controller
{
    public function __construct(
        private OutboundWebhookService $webhookService,
    ) {}

    public function listApiKeys(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => ApiKey::latest()->get(),
        ]);
    }

    public function createApiKey(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'scopes' => 'required|array|min:1',
            'scopes.*' => 'string|in:orders:read,orders:write,customers:read,*',
        ]);

        $plaintext = 'scrm_' . Str::random(40);
        $key = ApiKey::create([
            'name' => $data['name'],
            'key_prefix' => substr($plaintext, 0, 12),
            'key_hash' => hash('sha256', $plaintext),
            'scopes' => $data['scopes'],
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'api_key' => $key,
                'plaintext_key' => $plaintext,
            ],
        ], 201);
    }

    public function revokeApiKey(int $id): JsonResponse
    {
        $key = ApiKey::findOrFail($id);
        $key->update(['revoked_at' => now()]);

        return response()->json(['success' => true, 'message' => 'API key revoked']);
    }

    public function listWebhooks(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => OutboundWebhook::withCount('deliveries')->latest()->get(),
        ]);
    }

    public function createWebhook(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'url' => 'required|url|max:255',
            'events' => 'required|array|min:1',
        ]);

        $secret = 'whsec_' . Str::random(32);
        $hook = OutboundWebhook::create([
            'name' => $data['name'],
            'url' => $data['url'],
            'secret' => $secret,
            'events' => $data['events'],
            'is_active' => true,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'webhook' => $hook,
                'signing_secret' => $secret,
            ],
        ], 201);
    }

    public function deleteWebhook(int $id): JsonResponse
    {
        OutboundWebhook::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Webhook deleted']);
    }

    public function pingWebhook(int $id): JsonResponse
    {
        $hook = OutboundWebhook::findOrFail($id);
        $delivery = $this->webhookService->send($hook, 'webhook.ping', [
            'message' => 'Smart CRM outbound webhook test ping',
        ]);

        return response()->json(['success' => true, 'data' => $delivery]);
    }

    public function webhookDeliveries(int $id): JsonResponse
    {
        $hook = OutboundWebhook::findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $hook->deliveries()->paginate(20),
        ]);
    }

    // ---- Public API v1 (authenticated via X-API-Key / Bearer scrm_...) ----

    public function v1Orders(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => Order::with('customer')->latest()->paginate(25),
        ]);
    }

    public function v1CreateOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'product_name' => 'required|string|max:255',
            'quantity' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
            'source' => 'nullable|string|in:manual,facebook,whatsapp,messenger,website,phone',
        ]);

        $order = Order::create(array_merge($data, ['status' => 'new', 'source' => $data['source'] ?? 'website']));

        return response()->json(['success' => true, 'data' => $order], 201);
    }

    public function v1Customers(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => Customer::latest()->paginate(25),
        ]);
    }
}
