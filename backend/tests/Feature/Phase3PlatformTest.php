<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\Customer;
use App\Models\IntegrationConnection;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Phase3PlatformTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'name' => 'Phase3 Shop',
            'slug' => 'phase3-shop',
            'plan' => 'enterprise',
            'status' => 'active',
            'ai_budget_monthly_usd' => 25.00,
        ]);

        $this->admin = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Admin P3',
            'email' => 'p3-admin@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    public function test_inventory_lifecycle_reserves_deducts_restocks_and_alerts(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $prodRes = $this->postJson('/api/products', [
            'name' => 'Herbal Hair Oil',
            'category' => 'Wellness',
            'sku' => 'OIL-500',
            'price' => 600,
            'cogs' => 280,
            'stock_qty' => 10,
            'low_stock_threshold' => 6,
        ])->assertStatus(201);

        $variantId = $prodRes->json('data.variants.0.id');
        $this->assertNotNull($variantId);

        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Sabbir',
            'phone' => '01755667788',
            'address' => 'Dhanmondi, Dhaka',
            'created_by' => $this->admin->id,
        ]);

        $order = Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Herbal Hair Oil',
            'quantity' => 5,
            'price' => 3000,
            'status' => 'new',
            'assigned_agent' => $this->admin->id,
            'source' => 'messenger',
        ]);

        $order->items()->create([
            'tenant_id' => $this->tenant->id,
            'product_variant_id' => $variantId,
            'product_name' => 'Herbal Hair Oil',
            'variant_name' => 'Default',
            'quantity' => 5,
            'unit_price' => 600,
            'unit_cogs' => 280,
            'line_total' => 3000,
        ]);

        // Confirm reserves 5 -> available 5 <= threshold 6 -> low stock alert created!
        $this->postJson("/api/orders/{$order->id}/status", ['status' => 'confirmed'])->assertOk();
        $v = ProductVariant::withoutGlobalScopes()->find($variantId);
        $this->assertSame(10, $v->stock_qty);
        $this->assertSame(5, $v->reserved_qty);
        $this->assertSame(5, $v->available_qty);
        $this->assertGreaterThanOrEqual(1, Notification::withoutGlobalScopes()->where('user_id', $this->admin->id)->count());

        // Ship deducts 5 and releases 5 reserved
        $this->postJson("/api/orders/{$order->id}/status", ['status' => 'shipped'])->assertOk();
        $v->refresh();
        $this->assertSame(5, $v->stock_qty);
        $this->assertSame(0, $v->reserved_qty);

        // Return restocks 5
        $this->postJson("/api/orders/{$order->id}/status", ['status' => 'returned'])->assertOk();
        $v->refresh();
        $this->assertSame(10, $v->stock_qty);
    }

    public function test_webhook_signature_deduplication_and_inbox_ai_copilot(): void
    {
        IntegrationConnection::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'category' => 'channel',
            'provider' => 'messenger',
            'webhook_secret' => 'whsec_test_123',
            'is_active' => true,
            'settings' => ['sandbox' => true],
        ]);

        // Meta challenge verification
        $this->get("/api/webhooks/{$this->tenant->slug}/channel/messenger?hub_verify_token=whsec_test_123&hub_challenge=CHALLENGE_OK")
            ->assertOk()
            ->assertSee('CHALLENGE_OK');

        // Invalid signature blocked with 401
        $payload = json_encode([
            'entry' => [[
                'messaging' => [[
                    'sender' => ['id' => 'fb_123', 'name' => 'Rakib'],
                    'message' => ['mid' => 'mid_unique_1', 'text' => 'Name: Rakib, Phone: 01811223344, Address: Uttara, Dhaka, Product: Serum x2, Price: 1200'],
                ]],
            ]],
        ]);

        $this->call('POST', "/api/webhooks/{$this->tenant->slug}/channel/messenger", [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => 'sha256=wrong',
        ], $payload)->assertStatus(401);

        $sig = 'sha256=' . hash_hmac('sha256', $payload, 'whsec_test_123');

        // First delivery ingests 1 message
        $this->call('POST', "/api/webhooks/{$this->tenant->slug}/channel/messenger", [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sig,
        ], $payload)->assertOk()->assertJsonPath('ingested', 1);

        // Duplicate mid is deduplicated (0 ingested)
        $this->call('POST', "/api/webhooks/{$this->tenant->slug}/channel/messenger", [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $sig,
        ], $payload)->assertOk()->assertJsonPath('ingested', 0);

        $this->actingAs($this->admin, 'sanctum');
        $conv = Conversation::withoutGlobalScopes()->first();
        $this->assertNotNull($conv);

        // AI Draft Reply (template fallback when no key configured)
        $this->postJson("/api/inbox/conversations/{$conv->id}/ai-draft")
            ->assertOk()
            ->assertJsonStructure(['success', 'data' => ['draft', 'source']]);

        // Extract Order from Thread
        $ext = $this->postJson("/api/inbox/conversations/{$conv->id}/extract-order")->assertOk();
        $this->assertSame('01811223344', $ext->json('data.phone'));
        $this->assertSame('Dhaka', $ext->json('data.district'));

        // Simulator endpoint
        $this->postJson('/api/integrations/channel/whatsapp/test')->assertOk();
        $this->assertGreaterThanOrEqual(2, ConversationMessage::withoutGlobalScopes()->count());
    }

    public function test_courier_booking_label_pdf_and_payment_reconciliation(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Kamal',
            'phone' => '01911223344',
            'address' => 'Banani, Dhaka',
            'district' => 'Dhaka',
            'created_by' => $this->admin->id,
        ]);

        $order = Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Smart Watch',
            'quantity' => 1,
            'price' => 2500,
            'status' => 'confirmed',
            'assigned_agent' => $this->admin->id,
            'source' => 'whatsapp',
        ]);

        // Book parcel in sandbox mode via Steadfast
        $ship = $this->postJson("/api/orders/{$order->id}/ship", ['provider' => 'steadfast'])
            ->assertStatus(201);
        $this->assertTrue($ship->json('data.is_sandbox'));
        $this->assertSame('shipped', $order->fresh()->status->value);

        // Download thermal shipping label PDF
        $label = $this->get("/api/orders/{$order->id}/label")->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $label->headers->get('content-type'));

        // Create bKash payment link & reconcile
        $pay = $this->postJson("/api/orders/{$order->id}/payment-link", ['provider' => 'bkash', 'type' => 'cod_advance', 'amount' => 150])
            ->assertStatus(201);
        $payId = $pay->json('data.id');
        $this->assertStringContainsString('bka.sh', (string) $pay->json('data.payment_url'));

        $this->postJson("/api/payments/{$payId}/reconcile")
            ->assertOk()
            ->assertJsonPath('data.status', 'reconciled');
    }
}
