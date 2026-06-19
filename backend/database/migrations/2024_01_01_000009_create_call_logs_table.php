<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('call_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained('leads');
            $table->foreignId('telesales_id')->constrained('users');
            $table->datetime('call_date');
            $table->integer('call_duration')->nullable()->comment('Duration in seconds');
            $table->string('call_status');
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->index('call_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('call_logs');
    }
};
