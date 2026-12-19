<?php

namespace Tests\Feature;

use App\Models\AiProviderConfig;
use App\Models\Conversation;
use App\Models\Customer;
use App\Models\KnowledgeBaseEntry;
use App\Models\Notification;
use App\Models\Order;
use App\Models\OrderChangeRequest;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\SocialComment;
use App\Models\Task;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Phase6PlatformTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'name' => 'Phase6 Store',
            'slug' => 'phase6-store',
            'plan' => 'enterprise',
            'status' => 'active',
        ]);

        $this->admin = User::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Admin P6',
            'email' => 'p6-admin@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'admin',
            'status' => 'active',
        ]);
    }

    public function test_rag_kb_grounds_comment_auto_reply_without_keyword_gate_and_deduplicates(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        // Seed FAQ & live product
        KnowledgeBaseEntry::create([
            'tenant_id' => $this->tenant->id,
            'category' => 'delivery',
            'title' => 'CTG Delivery Charge',
            'content' => 'Inside Chattogram 100 BDT, delivery within 48 hours.',
            'keywords' => 'ctg, chattogram, delivery, charge',
            'is_active' => true,
        ]);

        $p = Product::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Black Hoodie',
            'slug' => 'black-hoodie',
            'category' => 'Apparel',
            'is_active' => true,
        ]);
        $p->variants()->create([
            'tenant_id' => $this->tenant->id,
            'sku' => 'HD-BLK-L',
            'name' => 'Black / L',
            'price' => 1450,
            'stock_qty' => 12,
        ]);

        // RAG retrieval test
        $rag = $this->postJson('/api/knowledge-base/test-query', ['query' => 'Black Hoodie CTG delivery charge koto?'])
            ->assertOk();
        $this->assertStringContainsString('1450', $rag->json('data.context_text'));
        $this->assertStringContainsString('100 BDT', $rag->json('data.context_text'));

        // Simulate casual comment with NO "price" keyword -> still replies!
        $sim = $this->postJson('/api/social-comments/simulate', [
            'platform' => 'facebook',
            'author_name' => 'Arif',
            'body' => 'Nice hoodie! Black L available?',
        ])->assertStatus(201);

        $this->assertNotEmpty($sim->json('data.public_reply'));
        $this->assertNotEmpty($sim->json('data.private_dm'));
        $this->assertNotNull($sim->json('data.conversation_id'));

        // Webhook idempotency for FB comment
        $payload = json_encode([
            'entry' => [[
                'changes' => [[
                    'field' => 'feed',
                    'value' => [
                        'item' => 'comment',
                        'comment_id' => 'fb_cmt_dup_1',
                        'post_id' => 'post_1',
                        'from' => ['id' => 'u_99', 'name' => 'Mina'],
                        'message' => 'Love this vibe!',
                    ],
                ]],
            ]],
        ]);

        $this->call('POST', "/api/webhooks/{$this->tenant->slug}/channel/messenger", [], [], [], ['CONTENT_TYPE' => 'application/json'], $payload)
            ->assertOk()->assertJsonPath('comments_handled', 1);
        $this->call('POST', "/api/webhooks/{$this->tenant->slug}/channel/messenger", [], [], [], ['CONTENT_TYPE' => 'application/json'], $payload)
            ->assertOk()->assertJsonPath('comments_handled', 0);

        $this->assertSame(2, SocialComment::withoutGlobalScopes()->count());
    }

    public function test_inbox_internal_notes_canned_macros_and_sla_behavior(): void
    {
        $this->actingAs($this->admin, 'sanctum');

        $this->postJson('/api/inbox/canned-responses', [
            'shortcut' => 'delivery',
            'title' => 'Delivery Fee',
            'body' => 'Dhaka 60tk, Outside 120tk.',
        ])->assertStatus(201);

        $conv = Conversation::create([
            'tenant_id' => $this->tenant->id,
            'channel' => 'whatsapp',
            'external_thread_id' => 'wa_sla_1',
            'contact_name' => 'Rina',
            'status' => 'open',
            'first_response_due_at' => now()->addMinutes(15),
        ]);

        // Internal note must NOT satisfy SLA
        $this->postJson("/api/inbox/conversations/{$conv->id}/reply", [
            'body' => 'Check stock before replying',
            'is_internal' => true,
        ])->assertStatus(201)->assertJsonPath('data.is_internal', true);

        $this->assertNull($conv->fresh()->first_responded_at);

        // Real outbound reply satisfies SLA
        $this->postJson("/api/inbox/conversations/{$conv->id}/reply", [
            'body' => 'Dhaka 60tk, Outside 120tk.',
            'is_internal' => false,
        ])->assertStatus(201);

        $this->assertNotNull($conv->fresh()->first_responded_at);
    }

    public function test_public_tracking_verifies_last4_and_creates_change_request_alert(): void
    {
        $customer = Customer::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_name' => 'Fahim',
            'phone' => '01712349876',
            'address' => 'Mirpur, Dhaka',
            'district' => 'Dhaka',
            'created_by' => $this->admin->id,
        ]);

        $order = Order::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'product_name' => 'Jacket',
            'quantity' => 1,
            'price' => 2200,
            'status' => 'confirmed',
            'assigned_agent' => $this->admin->id,
            'source' => 'facebook',
        ]);

        Shipment::withoutGlobalScopes()->create([
            'tenant_id' => $this->tenant->id,
            'order_id' => $order->id,
            'provider' => 'steadfast',
            'tracking_code' => 'SF-TRACK-999',
            'cod_amount' => 2200,
            'status' => 'in_review',
        ]);

        // Wrong last 4 blocked
        $this->getJson('/api/public/track?code=SF-TRACK-999&phone_last4=0000')->assertStatus(404);

        // Valid match returns safe public payload
        $res = $this->getJson('/api/public/track?code=SF-TRACK-999&phone_last4=9876')->assertOk();
        $this->assertSame($order->id, $res->json('data.order_id'));
        $this->assertArrayNotHasKey('risk_score', $res->json('data'));

        // Address fix request creates urgent Task + Notification without silently overwriting address
        $this->postJson('/api/public/track/request', [
            'code' => 'SF-TRACK-999',
            'phone_last4' => '9876',
            'type' => 'address_fix',
            'requested_address' => 'House 10, Gulshan 2, Dhaka',
        ])->assertStatus(201);

        $this->assertSame('Mirpur, Dhaka', $customer->fresh()->address);
        $this->assertSame(1, OrderChangeRequest::withoutGlobalScopes()->count());
        $this->assertSame(1, Task::withoutGlobalScopes()->where('priority', 'urgent')->count());
        $this->assertSame(1, Notification::withoutGlobalScopes()->where('user_id', $this->admin->id)->count());
    }
}
