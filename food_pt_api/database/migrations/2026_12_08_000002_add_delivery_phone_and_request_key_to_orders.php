<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('ship_phone', 16)->nullable();
            $table->uuid('request_key')->nullable();
            $table->string('request_fingerprint', 64)->nullable();
            $table->unique(['user_id', 'request_key']);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'request_key']);
            $table->dropColumn(['ship_phone', 'request_key', 'request_fingerprint']);
        });
    }
};
