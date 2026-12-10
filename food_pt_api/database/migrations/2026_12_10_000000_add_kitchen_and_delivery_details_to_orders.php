<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('delivery_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('kitchen_note')->nullable();
            $table->string('delivery_failure_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->dropConstrainedForeignId('delivery_user_id'));
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['kitchen_note', 'delivery_failure_reason']));
    }
};
