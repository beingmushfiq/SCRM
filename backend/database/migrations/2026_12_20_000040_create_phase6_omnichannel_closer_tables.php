<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('knowledge_base_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('category', 32)->default('faq'); // faq | policy | delivery | product_note
            $table->string('title');
            $table->text('content');
            $table->text('keywords')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['tenant_id', 'is_active', 'category']);
        });

        Schema::create('social_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('platform', 24)->default('facebook'); // facebook | instagram
            $table->string('external_comment_id', 160);
            $table->string('external_post_id', 160)->nullable();
            $table->string('author_id', 160)->nullable();
            $table->string('author_name')->nullable();
            $table->text('body');
            $table->text('public_reply')->nullable();
            $table->text('private_dm')->nullable();
            $table->foreignId('conversation_id')->nullable()->constrained('conversations')->nullOnDelete();
            $table->string('reply_status', 24)->default('sandbox_replied'); // replied | sandbox_replied | failed
            $table->boolean('is_sandbox')->default(true);
            $table->json('raw_payload')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->timestamps();

            $table->unique(['tenant_id', 'external_comment_id'], 'social_comments_tenant_ext_unique');
            $table->index(['tenant_id', 'platform', 'created_at']);
        });

        Schema::create('canned_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('shortcut', 48);
            $table->string('title');
            $table->text('body');
            $table->string('category', 48)->nullable();
            $table->unsignedInteger('usage_count')->default(0);
            $table->timestamps();

            $table->unique(['tenant_id', 'shortcut'], 'canned_tenant_shortcut_unique');
        });

        Schema::create('order_change_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('type', 24); // address_fix | cancel_request
            $table->text('requested_address')->nullable();
            $table->text('reason')->nullable();
            $table->string('status', 24)->default('pending'); // pending | approved | rejected
            $table->timestamp('created_at')->useCurrent();

            $table->index(['tenant_id', 'order_id', 'status']);
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->timestamp('first_response_due_at')->nullable();
            $table->timestamp('first_responded_at')->nullable();
            $table->boolean('sla_breached')->default(false);
        });

        Schema::table('conversation_messages', function (Blueprint $table) {
            $table->boolean('is_internal')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('conversation_messages', function (Blueprint $table) {
            $table->dropColumn('is_internal');
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->dropColumn(['first_response_due_at', 'first_responded_at', 'sla_breached']);
        });

        Schema::dropIfExists('order_change_requests');
        Schema::dropIfExists('canned_responses');
        Schema::dropIfExists('social_comments');
        Schema::dropIfExists('knowledge_base_entries');
    }
};
