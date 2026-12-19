<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('provider', 32); // steadfast | pathao | redx
            $table->string('consignment_id', 120)->nullable();
            $table->string('tracking_code', 120)->nullable();
            $table->string('status', 48)->default('pending');
            $table->decimal('cod_amount', 12, 2)->default(0);
            $table->decimal('delivery_charge', 10, 2)->default(0);
            $table->boolean('is_sandbox')->default(true);
            $table->json('raw_response')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'provider', 'tracking_code']);
            $table->index(['order_id']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('provider', 32); // bkash | nagad | sslcommerz | cod | manual
            $table->string('type', 32)->default('prepaid'); // prepaid | cod_advance | cod_settlement
            $table->decimal('amount', 12, 2)->default(0);
            $table->string('status', 24)->default('pending'); // pending | paid | failed | refunded | reconciled
            $table->string('transaction_id', 120)->nullable();
            $table->text('payment_url')->nullable();
            $table->boolean('is_sandbox')->default(true);
            $table->json('raw_response')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('reconciled_at')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['order_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('shipments');
    }
};
