<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CashOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_cash_order_uses_selected_cart_items_and_keeps_them_for_reordering(): void
    {
        $user = User::factory()->create(['number' => '0987654321', 'address' => 'Profile Street']);
        $otherUser = User::factory()->create();
        $category = DB::table('categories')->insertGetId(['name' => 'Meals']);
        $product = DB::table('products')->insertGetId([
            'category_id' => $category,
            'name' => 'Rice',
            'price' => 25000,
            'discount_percent' => 10,
            'description' => 'Rice bowl',
        ]);
        $selected = Cart::create(['user_id' => $user->id, 'product_id' => $product, 'quantity' => 2]);
        $otherProduct = DB::table('products')->insertGetId([
            'category_id' => $category,
            'name' => 'Soup',
            'price' => 20000,
            'description' => 'Soup bowl',
        ]);
        $unselected = Cart::create(['user_id' => $user->id, 'product_id' => $otherProduct, 'quantity' => 1]);
        $otherCart = Cart::create(['user_id' => $otherUser->id, 'product_id' => $product, 'quantity' => 2]);
        Sanctum::actingAs($user);

        $payload = [
            'pay_method' => 0,
            'ship_address' => '123 Main Street',
            'ship_phone' => '090 123 4567',
            'request_key' => (string) Str::uuid(),
            'product_amount' => 1,
            'ship_fee' => 1,
            'order_items' => [['id' => $selected->id, 'quantity' => 2]],
        ];

        $this->postJson('/api/orders', [...$payload, 'order_items' => []])
            ->assertUnprocessable()->assertJsonValidationErrors('order_items');
        $this->postJson('/api/orders', [...$payload, 'ship_phone' => 'invalid', 'ship_address' => ''])
            ->assertUnprocessable()->assertJsonValidationErrors(['ship_phone', 'ship_address']);
        $this->postJson('/api/orders', [...$payload, 'order_items' => [['id' => $selected->id, 'quantity' => 1]]])
            ->assertUnprocessable()->assertJsonValidationErrors('order_items');
        $this->postJson('/api/orders', [...$payload, 'order_items' => [['id' => $otherCart->id, 'quantity' => 2]]])
            ->assertUnprocessable()->assertJsonValidationErrors('order_items');
        $this->assertDatabaseCount('orders', 0);

        $response = $this->postJson('/api/orders', $payload)
            ->assertOk()
            ->assertJsonPath('order.product_amount', 45000)
            ->assertJsonPath('order.ship_fee', 20000)
            ->assertJsonPath('order.ship_phone', '0901234567')
            ->assertJsonPath('order.ship_address', '123 Main Street')
            ->assertJsonCount(1, 'order.order_item')
            ->assertJsonPath('order.order_item.0.price', 22500);

        $this->assertDatabaseHas('carts', ['id' => $selected->id, 'quantity' => 2]);
        $this->assertDatabaseHas('carts', ['id' => $unselected->id]);
        $this->assertDatabaseHas('carts', ['id' => $otherCart->id]);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'number' => '0987654321', 'address' => 'Profile Street']);
        $orderId = $response->json('order.id');
        $this->getJson('/api/orders')->assertOk()->assertJsonPath('0.id', $orderId)
            ->assertJsonPath('0.ship_phone', '0901234567');
        $this->postJson('/api/orders', $payload)->assertOk()->assertJsonPath('order.id', $orderId);
        $this->postJson('/api/orders', [...$payload, 'ship_address' => 'New Address'])->assertConflict();
        $this->assertDatabaseCount('orders', 1);

        $this->postJson('/api/orders', [...$payload, 'request_key' => (string) Str::uuid()])
            ->assertOk();
        $this->assertDatabaseCount('orders', 2);
        $this->assertDatabaseHas('carts', ['id' => $selected->id, 'quantity' => 2]);
    }
}
