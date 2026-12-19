<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workflows', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('trigger_event', 64); // order.created | order.status_changed | order.high_risk | lead.created | call.logged | inbox.message_received
            $table->json('conditions')->nullable();
            $table->json('actions')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('run_count')->default(0);
            $table->timestamp('last_run_at')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'trigger_event', 'is_active']);
        });

        Schema::create('workflow_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('workflow_id')->constrained('workflows')->cascadeOnDelete();
            $table->string('trigger_event', 64);
            $table->string('entity_type', 48)->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->boolean('is_dry_run')->default(false);
            $table->string('status', 24)->default('executed'); // executed | skipped | failed | dry_run
            $table->json('context')->nullable();
            $table->json('actions_log')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['tenant_id', 'workflow_id', 'created_at']);
        });

        Schema::create('ai_agent_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('conversation_id')->nullable()->constrained('conversations')->nullOnDelete();
            $table->string('agent_type', 40)->default('cod_confirmation');
            $table->string('status', 24)->default('pending'); // pending | awaiting_reply | confirmed | cancelled | escalated
            $table->decimal('confidence', 4, 3)->nullable();
            $table->decimal('confidence_threshold', 4, 3)->default(0.850);
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->text('last_message')->nullable();
            $table->json('parsed_intent')->nullable();
            $table->string('escalation_reason')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['order_id']);
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->unsignedTinyInteger('score')->default(0);
            $table->string('temperature', 16)->default('cold'); // cold | warm | hot
            $table->json('score_factors')->nullable();
            $table->timestamp('scored_at')->nullable();
        });

        Schema::table('call_logs', function (Blueprint $table) {
            $table->longText('transcript')->nullable();
            $table->string('audio_path')->nullable();
            $table->text('ai_summary')->nullable();
            $table->string('sentiment', 16)->nullable(); // positive | neutral | negative
            $table->json('objections')->nullable();
            $table->text('next_best_action')->nullable();
            $table->timestamp('analyzed_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('call_logs', function (Blueprint $table) {
            $table->dropColumn(['transcript', 'audio_path', 'ai_summary', 'sentiment', 'objections', 'next_best_action', 'analyzed_at']);
        });

        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn(['score', 'temperature', 'score_factors', 'scored_at']);
        });

        Schema::dropIfExists('ai_agent_sessions');
        Schema::dropIfExists('workflow_runs');
        Schema::dropIfExists('workflows');
    }
};
