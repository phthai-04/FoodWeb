<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_events', fn (Blueprint $table) => $table->index(['action', 'created_at', 'order_id']));
    }

    public function down(): void
    {
        Schema::table('order_events', fn (Blueprint $table) => $table->dropIndex(['action', 'created_at', 'order_id']));
    }
};
