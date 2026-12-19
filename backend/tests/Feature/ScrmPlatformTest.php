<?php

namespace Tests\Feature;

use App\Models\AiProviderConfig;
use App\Models\AiUsageLog;
use App\Models\Attendance;
use App\Models\Customer;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Tenant;
use App\Models\User;
use App\Services\FraudRiskService;
use App\Services\OrderExtractionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ScrmPlatformTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $adminA;
    private User $agentA;
    private User $adminB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenantA = Tenant::create([
            'name' => 'Tenant Alpha',
            'slug' => 'alpha',
            'plan' => 'pro',
            'status' => 'active',
            'ai_budget_monthly_usd' => 25.00,
        ]);

        $this->tenantB = Tenant::create([
            'name' => 'Tenant Beta',
            'slug' => 'beta',
            'plan' => 'starter',
            'status' => 'active',
            'ai_budget_monthly_usd' => 10.00,
        ]);

        $this->adminA = User::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Admin A',
            'email' => 'admin-a@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);

        $this->agentA = User::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Agent A',
            'email' => 'agent-a@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'agent',
            'status' => 'active',
        ]);

        $this->adminB = User::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Admin B',
            'email' => 'admin-b@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    public function test_inactive_user_cannot_login(): void
    {
        User::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Suspended',
            'email' => 'suspended@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'agent',
            'status' => 'suspended',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'suspended@example.com',
            'password' => 'secret123',
        ])->assertStatus(403);
    }

    public function test_rbac_blocks_agent_from_admin_and_other_role_routes(): void
    {
        $this->actingAs($this->agentA, 'sanctum');

        $this->getJson('/api/reports/sales')->assertStatus(403);
        $this->getJson('/api/reports/summary')->assertStatus(403);
        $this->getJson('/api/attendance')->assertStatus(403);
        $this->getJson('/api/leads')->assertStatus(403);
        $this->getJson('/api/users')->assertStatus(403);
        $this->getJson('/api/users/assignees')->assertOk();
    }

    public function test_notification_idor_is_blocked(): void
    {
        $notif = Notification::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->adminA->id,
            'title' => 'Private',
            'message' => 'Admin only',
            'status' => 'unread',
        ]);

        $this->actingAs($this->agentA, 'sanctum')
            ->putJson("/api/notifications/{$notif->id}/read")
            ->assertStatus(404);
    }

    public function test_tenant_isolation_prevents_cross_tenant_reads(): void
    {
        $customerA = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantA->id,
            'customer_name' => 'Alpha Buyer',
            'phone' => '01711111111',
            'created_by' => $this->adminA->id,
        ]);

        Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantB->id,
            'customer_name' => 'Beta Buyer',
            'phone' => '01722222222',
            'created_by' => $this->adminB->id,
        ]);

        $res = $this->actingAs($this->adminA, 'sanctum')
            ->getJson('/api/customers')
            ->assertOk();

        $names = collect($res->json('data.data'))->pluck('customer_name')->all();
        $this->assertEquals(['Alpha Buyer'], $names);

        $this->actingAs($this->adminB, 'sanctum')
            ->getJson("/api/customers/{$customerA->id}")
            ->assertStatus(404);
    }

    public function test_reports_endpoints_and_exports_work(): void
    {
        $this->actingAs($this->adminA, 'sanctum');

        $this->getJson('/api/reports/summary')->assertOk()->assertJsonPath('success', true);
        $this->getJson('/api/reports/employees')->assertOk()->assertJsonPath('success', true);
        $this->getJson('/api/reports/telesales')->assertOk()->assertJsonPath('success', true);

        $csv = $this->get('/api/reports/export?type=sales&format=csv');
        $csv->assertOk();
        $this->assertStringContainsString('text/csv', (string) $csv->headers->get('content-type'));

        $pdf = $this->get('/api/reports/export?type=orders&format=pdf');
        $pdf->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdf->headers->get('content-type'));

        $xlsx = $this->get('/api/reports/export?type=employees&format=xlsx');
        $xlsx->assertOk();
    }

    public function test_dashboard_builder_mutation_and_order_search_bugs_fixed(): void
    {
        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantA->id,
            'customer_name' => 'Rahim',
            'phone' => '01812345678',
            'address' => 'Gulshan, Dhaka',
            'created_by' => $this->agentA->id,
        ]);

        Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $customer->id,
            'product_name' => 'Herbal Oil',
            'quantity' => 2,
            'price' => 1200,
            'status' => 'new',
            'assigned_agent' => $this->agentA->id,
            'source' => 'messenger',
        ]);

        Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $customer->id,
            'product_name' => 'Herbal Oil',
            'quantity' => 1,
            'price' => 600,
            'status' => 'delivered',
            'assigned_agent' => $this->agentA->id,
            'source' => 'phone',
        ]);

        $dash = $this->actingAs($this->agentA, 'sanctum')
            ->getJson('/api/dashboard')
            ->assertOk();

        $this->assertSame(2, $dash->json('data.my_orders'));
        $this->assertSame(1, $dash->json('data.my_pending_orders'));
        $this->assertSame(1, $dash->json('data.my_delivered_orders'));
        $this->assertCount(2, $dash->json('data.recent_orders'));

        // Search must respect status filter (ungrouped orWhere regression check)
        $orders = $this->actingAs($this->agentA, 'sanctum')
            ->getJson('/api/orders?status=delivered&search=Herbal')
            ->assertOk();
        $this->assertCount(1, $orders->json('data.data'));
    }

    public function test_hybrid_order_extraction_english_district_and_mocked_llm_telemetry(): void
    {
        app()->instance('current_tenant', $this->tenantA);

        // Regex path: English district & Bengali digits
        /** @var OrderExtractionService $extractor */
        $extractor = app(OrderExtractionService::class);
        $regex = $extractor->extract("Name: Karim\nPhone: ০১৭১২৩৪৫৬৭৮\nAddress: Gulshan, Dhaka\nProduct: Serum\nQty: ২\nPrice: ১২০০");
        $this->assertSame('01712345678', $regex['phone']);
        $this->assertSame('Dhaka', $regex['district']);
        $this->assertSame(2, $regex['quantity']);
        $this->assertSame(1200.0, $regex['price']);
        $this->assertSame('regex', $regex['extraction_method']);

        // LLM path with mocked Gemini response + usage telemetry
        AiProviderConfig::create([
            'tenant_id' => $this->tenantA->id,
            'provider' => 'gemini',
            'model' => 'gemini-2.5-flash',
            'api_key' => 'test-key',
            'is_default' => true,
            'is_active' => true,
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [[
                    'content' => ['parts' => [['text' => json_encode([
                        'customer_name' => 'Tanvir',
                        'phone' => '01911223344',
                        'address' => 'Zindabazar, Sylhet',
                        'district' => 'Sylhet',
                        'product_name' => 'Face Wash',
                        'quantity' => 2,
                        'price' => 900,
                    ])]]],
                ]],
                'usageMetadata' => ['promptTokenCount' => 120, 'candidatesTokenCount' => 60],
            ], 200),
        ]);

        $hybrid = $extractor->extract('Tanvir vai, 2ta face wash sylhet zindabazar pathan, 900 taka, 01911223344');
        $logs = AiUsageLog::withoutGlobalScopes()->get()->toArray();
        $this->assertSame('hybrid_gemini', $hybrid['extraction_method'], json_encode($logs));
        $this->assertSame('Tanvir', $hybrid['customer_name']);
        $this->assertSame('Sylhet', $hybrid['district']);
        $this->assertSame(1, AiUsageLog::withoutGlobalScopes()->where('tenant_id', $this->tenantA->id)->count());
    }

    public function test_fraud_risk_service_scores_and_attendance_late_bug_fixed(): void
    {
        app()->instance('current_tenant', $this->tenantA);
        /** @var FraudRiskService $risk */
        $risk = app(FraudRiskService::class);
        $result = $risk->assess(phone: '123', address: 'dhk', orderPrice: 15000);
        $this->assertGreaterThanOrEqual(25, $result['score']);
        $this->assertNotEmpty($result['factors']);

        // 10:00 AM exact should be marked late (not on-time due to minute===0 bug)
        $this->travelTo(now()->setTime(10, 0, 0));
        $this->actingAs($this->agentA, 'sanctum')
            ->postJson('/api/attendance/login')
            ->assertOk();

        $att = Attendance::withoutGlobalScopes()->where('user_id', $this->agentA->id)->first();
        $this->assertSame('late', $att->status->value);
    }
}
