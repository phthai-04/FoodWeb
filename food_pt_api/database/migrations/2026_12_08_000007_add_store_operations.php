<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->string('admin_role', 20)->nullable());
        Schema::table('categories', fn (Blueprint $table) => $table->unsignedInteger('position')->default(0));
        Schema::table('comments', function (Blueprint $table) {
            $table->timestamp('hidden_at')->nullable();
            $table->string('moderation_reason')->nullable();
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->string('fulfillment_status', 20)->default('pending')->index();
            $table->string('cancellation_reason')->nullable();
        });
        DB::table('orders')->whereNotNull('confirmed_at')->update(['fulfillment_status' => 'confirmed']);
        Schema::create('order_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 24);
            $table->string('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('delivery_fee')->default(20000);
            $table->boolean('cod_enabled')->default(true);
            $table->boolean('vnpay_enabled')->default(false);
            $table->string('contact_phone', 30);
            $table->string('contact_email');
            $table->string('contact_address');
            $table->string('opening_hours')->nullable();
        });
        DB::table('store_settings')->insert([
            'id' => 1, 'contact_phone' => '0359846960', 'contact_email' => 'foodpt@gmail.com',
            'contact_address' => 'Ninh Kiều, Cần Thơ',
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('store_settings');
        Schema::dropIfExists('order_events');
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['fulfillment_status']);
            $table->dropColumn(['fulfillment_status', 'cancellation_reason']);
        });
        Schema::table('comments', fn (Blueprint $table) => $table->dropColumn(['hidden_at', 'moderation_reason']));
        Schema::table('categories', fn (Blueprint $table) => $table->dropColumn('position'));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('admin_role'));
    }
};
