<?php

namespace Tests\Feature;

use App\Models\AiAgentSession;
use App\Models\CallLog;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Workflow;
use App\Models\WorkflowRun;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Phase4PlatformTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $admin;
    private User $rep1;
    private User $rep2;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'name' => 'Phase4 Shop',
            'slug' => 'phase4-shop',
            'plan' => 'enterprise',
            'status' => 'active',
        ]);

        $this->admin = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Admin P4',
            'email' => 'p4-admin@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);

        $this->rep1 = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Rep One',
            'email' => 'rep1@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'telesales',
            'status' => 'active',
        ]);

        $this->rep2 = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Rep Two',
            'email' => 'rep2@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'telesales',
            'status' => 'active',
        ]);
    }

    public function test_workflow_dry_run_and_live_order_trigger(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $wfRes = $this->postJson('/api/workflows', [
            'name' => 'High Value COD Alert',
            'trigger_event' => 'order.created',
            'conditions' => [['field' => 'price', 'operator' => 'gte', 'value' => 1000]],
            'actions' => [
                ['type' => 'notify_role', 'config' => ['role' => 'admin', 'title' => 'High Value Order']],
                ['type' => 'start_cod_confirmation', 'config' => ['confidence_threshold' => 0.85]],
            ],
            'is_active' => true,
        ])->assertStatus(201);

        $wfId = $wfRes->json('data.id');

        // Dry run creates zero side-effect notifications
        $this->postJson("/api/workflows/{$wfId}/dry-run", ['context' => ['price' => 2500]])
            ->assertOk()
            ->assertJsonPath('data.status', 'dry_run');
        $this->assertSame(0, Notification::withoutGlobalScopes()->count());

        // Live order matching price >= 1000 triggers workflow
        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Nabil',
            'phone' => '01799887766',
            'address' => 'Mirpur, Dhaka',
            'created_by' => $this->admin->id,
        ]);

        $this->postJson('/api/orders', [
            'customer_id' => $customer->id,
            'product_name' => 'Combo Pack',
            'quantity' => 1,
            'price' => 2500,
            'source' => 'messenger',
        ])->assertStatus(201);

        $this->assertGreaterThanOrEqual(1, Notification::withoutGlobalScopes()->where('user_id', $this->admin->id)->count());
        $this->assertSame(1, AiAgentSession::withoutGlobalScopes()->count());
        $this->assertSame(2, WorkflowRun::withoutGlobalScopes()->where('workflow_id', $wfId)->count());
    }

    public function test_cod_agent_confirms_cancels_and_escalates(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Sadia',
            'phone' => '01855443322',
            'address' => 'Banani, Dhaka',
            'created_by' => $this->admin->id,
        ]);

        $order1 = Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Serum',
            'quantity' => 1,
            'price' => 900,
            'status' => 'new',
            'risk_level' => 'low',
            'assigned_agent' => $this->admin->id,
            'source' => 'whatsapp',
        ]);

        $s1 = $this->postJson("/api/ai-agents/orders/{$order1->id}/confirm")->assertStatus(201)->json('data.id');
        $this->postJson("/api/ai-agents/sessions/{$s1}/reply", ['text' => 'Yes confirm'])
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');
        $this->assertSame('confirmed', $order1->fresh()->status->value);

        // Ambiguous reply escalates to human
        $s2 = $this->postJson("/api/ai-agents/orders/{$order1->id}/confirm")->assertStatus(201)->json('data.id');
        $this->postJson("/api/ai-agents/sessions/{$s2}/reply", ['text' => 'maybe next week not sure'])
            ->assertOk()
            ->assertJsonPath('data.status', 'escalated');
    }

    public function test_call_intelligence_lead_scoring_and_least_loaded_auto_assign(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        // Give rep1 2 open leads so rep2 is least-loaded
        Lead::withoutGlobalScopes()->create(['tenant_id' => $this->tenant->id, 'name' => 'A', 'phone' => '01700000001', 'status' => 'new', 'assigned_to' => $this->rep1->id]);
        Lead::withoutGlobalScopes()->create(['tenant_id' => $this->tenant->id, 'name' => 'B', 'phone' => '01700000002', 'status' => 'new', 'assigned_to' => $this->rep1->id]);

        $lead = Lead::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Target Lead',
            'phone' => '01700000003',
            'status' => 'interested',
            'assigned_to' => null,
        ]);

        $this->postJson('/api/leads/auto-assign')->assertOk()->assertJsonPath('assigned_count', 1);
        $this->assertSame($this->rep2->id, $lead->fresh()->assigned_to);

        $call = CallLog::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'lead_id' => $lead->id,
            'telesales_id' => $this->rep2->id,
            'call_date' => now(),
            'call_duration' => 240,
            'call_status' => 'success',
            'remarks' => 'Customer loved the product',
        ]);

        $analyzed = $this->postJson("/api/call-logs/{$call->id}/analyze", [
            'transcript' => 'Customer is very interested and wants to confirm, just asked about delivery charge.',
        ])->assertOk();

        $this->assertSame('positive', $analyzed->json('data.sentiment'));
        $this->assertNotEmpty($analyzed->json('data.objections'));
        $this->assertGreaterThanOrEqual(70, $lead->fresh()->score);
        $this->assertSame('hot', $lead->fresh()->temperature);
    }
}
