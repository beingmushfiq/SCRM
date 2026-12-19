<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->unsignedTinyInteger('risk_score')->default(0);
            $table->string('risk_level', 16)->default('low');
            $table->json('risk_factors')->nullable();
            $table->decimal('delivery_success_rate', 5, 2)->nullable();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->unsignedTinyInteger('risk_score')->default(0);
            $table->string('risk_level', 16)->default('low');
            $table->json('risk_factors')->nullable();
            $table->json('extracted_items')->nullable();
        });

        Schema::create('order_risk_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('phone', 32)->nullable();
            $table->unsignedTinyInteger('score');
            $table->string('level', 16);
            $table->json('factors');
            $table->json('courier_snapshot')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['tenant_id', 'level']);
            $table->index(['phone']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_risk_events');

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['risk_score', 'risk_level', 'risk_factors', 'extracted_items']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn(['risk_score', 'risk_level', 'risk_factors', 'delivery_success_rate']);
        });
    }
};
