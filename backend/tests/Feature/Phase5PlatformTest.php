<?php

namespace Tests\Feature;

use App\Models\AdSpend;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase5PlatformTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'name' => 'Phase5 Corp',
            'slug' => 'phase5-corp',
            'plan' => 'starter',
            'status' => 'active',
            'ai_budget_monthly_usd' => 5.00,
        ]);

        $this->admin = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Admin P5',
            'email' => 'p5-admin@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    public function test_profit_os_calculates_net_profit_roas_and_margin(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Buyer',
            'phone' => '01700001111',
            'created_by' => $this->admin->id,
        ]);

        $delivered = Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Bundle',
            'quantity' => 2,
            'price' => 2000,
            'status' => 'delivered',
            'source' => 'facebook',
        ]);

        $delivered->items()->create([
            'tenant_id' => $this->tenant->id,
            'product_name' => 'Bundle',
            'quantity' => 2,
            'unit_price' => 1000,
            'unit_cogs' => 400,
            'line_total' => 2000,
        ]);

        Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Returned Item',
            'quantity' => 1,
            'price' => 500,
            'status' => 'returned',
            'source' => 'whatsapp',
        ]);

        Shipment::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'order_id' => $delivered->id,
            'provider' => 'steadfast',
            'delivery_charge' => 100,
            'cod_amount' => 2000,
            'status' => 'delivered',
        ]);

        AdSpend::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'date' => now()->toDateString(),
            'platform' => 'meta',
            'amount' => 300,
        ]);

        // Net Profit = 2000 (delivered) - 800 (COGS) - 100 (delivery) - 500 (return) - 300 (ads) = 300
        $res = $this->getJson('/api/profit/summary')->assertOk();
        $this->assertEquals(300.0, $res->json('data.net_profit'));
        $this->assertEquals(15.0, $res->json('data.margin_pct'));
        $this->assertNotNull($res->json('data.roas'));
    }

    public function test_public_api_keys_scopes_revocation_and_outbound_webhooks(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $keyRes = $this->postJson('/api/developer/api-keys', [
            'name' => 'Read Only Sync',
            'scopes' => ['orders:read'],
        ])->assertStatus(201);

        $plainKey = $keyRes->json('data.plaintext_key');
        $keyId = $keyRes->json('data.api_key.id');

        // Clear Sanctum session and test pure API key auth
        $this->app['auth']->forgetGuards();

        $this->withHeader('X-API-Key', $plainKey)
            ->getJson('/api/v1/orders')
            ->assertOk();

        // Missing orders:write scope -> 403
        $this->withHeader('X-API-Key', $plainKey)
            ->postJson('/api/v1/orders', [])
            ->assertStatus(403);

        // Revoke key -> 401
        $this->actingAs($this->admin, 'sanctum')
            ->deleteJson("/api/developer/api-keys/{$keyId}")
            ->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withHeader('X-API-Key', $plainKey)
            ->getJson('/api/v1/orders')
            ->assertStatus(401);

        // Outbound webhook signed ping
        Http::fake(['https://hooks.example.com/*' => Http::response(['ok' => true], 200)]);

        $this->actingAs($this->admin, 'sanctum');
        $hookId = $this->postJson('/api/developer/webhooks', [
            'name' => 'ERP Hook',
            'url' => 'https://hooks.example.com/scrm',
            'events' => ['*'],
        ])->assertStatus(201)->json('data.webhook.id');

        $ping = $this->postJson("/api/developer/webhooks/{$hookId}/ping")->assertOk();
        $this->assertTrue($ping->json('data.success'));
        $this->assertSame(200, $ping->json('data.status_code'));
    }

    public function test_billing_usage_and_plan_upgrade(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $overview = $this->getJson('/api/billing')->assertOk();
        $this->assertSame('starter', $overview->json('data.current_plan.id'));
        $this->assertSame(1, $overview->json('data.usage.seats.used'));

        $this->postJson('/api/billing/upgrade', ['plan' => 'growth'])
            ->assertStatus(201)
            ->assertJsonPath('data.plan', 'growth');

        $this->assertSame('growth', $this->tenant->fresh()->plan);
        $this->assertEquals(25.0, (float) $this->tenant->fresh()->ai_budget_monthly_usd);
    }
}
