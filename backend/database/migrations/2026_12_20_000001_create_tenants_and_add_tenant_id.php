<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $tenantTables = [
        'users',
        'customers',
        'orders',
        'order_histories',
        'returns',
        'exchanges',
        'tasks',
        'leads',
        'call_logs',
        'attendance',
        'notifications',
        'audit_logs',
        'settings',
    ];

    public function up(): void
    {
        if (! Schema::hasTable('tenants')) {
            Schema::create('tenants', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('plan')->default('starter');
                $table->string('status')->default('active');
                $table->string('currency', 10)->default('BDT');
                $table->string('timezone', 64)->default('Asia/Dhaka');
                $table->json('settings')->nullable();
                $table->decimal('ai_budget_monthly_usd', 10, 4)->default(10.0000);
                $table->timestamps();
            });
        }

        // Ensure default tenant exists for non-destructive backfill
        $defaultTenantId = DB::table('tenants')->where('slug', 'default')->value('id');
        if (! $defaultTenantId) {
            $defaultTenantId = DB::table('tenants')->insertGetId([
                'name' => 'Smart CRM Default Workspace',
                'slug' => 'default',
                'plan' => 'enterprise',
                'status' => 'active',
                'currency' => 'BDT',
                'timezone' => 'Asia/Dhaka',
                'ai_budget_monthly_usd' => 50.0000,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Fix settings unique key to be scoped per tenant (driver-safe)
        if (Schema::hasTable('settings') && DB::getDriverName() === 'mysql') {
            $indexes = collect(DB::select('SHOW INDEX FROM settings'))->pluck('Key_name')->unique();
            if ($indexes->contains('settings_key_unique')) {
                Schema::table('settings', function (Blueprint $table) {
                    $table->dropUnique('settings_key_unique');
                });
            }
        }

        foreach ($this->tenantTables as $tableName) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            if (! Schema::hasColumn($tableName, 'tenant_id')) {
                Schema::table($tableName, function (Blueprint $table) use ($defaultTenantId) {
                    $table->foreignId('tenant_id')
                        ->nullable()
                        ->default($defaultTenantId)
                        ->constrained('tenants')
                        ->cascadeOnDelete();
                    $table->index('tenant_id');
                });
            }

            DB::table($tableName)
                ->whereNull('tenant_id')
                ->update(['tenant_id' => $defaultTenantId]);
        }

        if (Schema::hasTable('settings') && DB::getDriverName() === 'mysql') {
            $indexes = collect(DB::select('SHOW INDEX FROM settings'))->pluck('Key_name')->unique();
            if (! $indexes->contains('settings_tenant_key_unique')) {
                Schema::table('settings', function (Blueprint $table) {
                    $table->unique(['tenant_id', 'key'], 'settings_tenant_key_unique');
                });
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('settings') && DB::getDriverName() === 'mysql') {
            $indexes = collect(DB::select('SHOW INDEX FROM settings'))->pluck('Key_name')->unique();
            if ($indexes->contains('settings_tenant_key_unique')) {
                Schema::table('settings', function (Blueprint $table) {
                    $table->dropUnique('settings_tenant_key_unique');
                });
            }
        }

        foreach ($this->tenantTables as $tableName) {
            if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'tenant_id')) {
                Schema::table($tableName, function (Blueprint $table) {
                    $table->dropConstrainedForeignId('tenant_id');
                });
            }
        }

        Schema::dropIfExists('tenants');
    }
};
