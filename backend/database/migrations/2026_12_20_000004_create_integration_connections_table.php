<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('integration_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('category', 32); // courier | channel | payment
            $table->string('provider', 48); // steadfast | pathao | redx | messenger | whatsapp | instagram | bkash | nagad | sslcommerz
            $table->text('credentials')->nullable(); // encrypted JSON cast
            $table->text('webhook_secret')->nullable(); // encrypted cast
            $table->boolean('is_active')->default(false);
            $table->json('settings')->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();

            $table->unique(['tenant_id', 'category', 'provider'], 'integration_tenant_cat_prov_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('integration_connections');
    }
};
