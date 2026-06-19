<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('customer_name');
            $table->string('phone');
            $table->string('secondary_phone')->nullable();
            $table->text('address')->nullable();
            $table->string('district')->nullable();
            $table->string('area')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->timestamps();

            $table->index('phone');
            $table->index('district');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
