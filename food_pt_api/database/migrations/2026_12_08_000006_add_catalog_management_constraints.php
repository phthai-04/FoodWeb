<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', fn (Blueprint $table) => $table->unique('name'));
        Schema::table('products', fn (Blueprint $table) => $table->boolean('is_available')->default(true));
    }

    public function down(): void
    {
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('is_available'));
        Schema::table('categories', fn (Blueprint $table) => $table->dropUnique(['name']));
    }
};
