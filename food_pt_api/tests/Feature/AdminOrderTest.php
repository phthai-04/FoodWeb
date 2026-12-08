<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_read_paginated_orders_and_confirm_without_marking_them_paid(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $customer = User::factory()->create();
        $older = $this->createOrder($customer);
        $latest = $this->createOrder($customer, '0900000000');
        $latest->order_item()->create(['product_name' => 'Cơm gà', 'price' => 25000, 'quantity' => 2]);

        $this->withToken($admin->createToken('admin', ['admin'])->plainTextToken);
        $this->getJson('/api/admin/orders?per_page=1')->assertOk()
            ->assertJsonPath('last_page', 2)
            ->assertJsonPath('data.0.id', $latest->id)
            ->assertJsonPath('data.0.user.name', $customer->name)
            ->assertJsonPath('data.0.ship_phone', '0900000000')
            ->assertJsonPath('data.0.order_item.0.product_name', 'Cơm gà')
            ->assertJsonMissingPath('data.0.user.email');
        $this->getJson('/api/admin/orders?page=2&per_page=1')->assertOk()
            ->assertJsonPath('data.0.id', $older->id)
            ->assertJsonPath('data.0.ship_phone', null);

        $path = '/api/admin/orders/'.$latest->id.'/confirm';
        $confirmedAt = $this->patchJson($path)->assertOk()->json('confirmed_at');
        $this->assertNotNull($confirmedAt);
        $this->travel(1)->minutes();
        $this->patchJson($path)->assertOk()->assertJsonPath('confirmed_at', $confirmedAt);
        $this->assertSame(0, (int) $latest->fresh()->state);
    }

    public function test_customer_token_cannot_read_or_confirm_admin_orders(): void
    {
        $customer = User::factory()->create();
        $order = $this->createOrder($customer);
        $this->withToken($customer->createToken('customer')->plainTextToken);
        $this->getJson('/api/admin/orders')->assertForbidden();
        $this->patchJson('/api/admin/orders/'.$order->id.'/confirm')->assertForbidden();
        $this->assertNull($order->fresh()->confirmed_at);
    }

    private function createOrder(User $customer, ?string $phone = null): Order
    {
        return Order::create([
            'user_id' => $customer->id,
            'product_amount' => 50000,
            'ship_fee' => 20000,
            'ship_address' => '12 Test Street',
            'ship_phone' => $phone,
            'pay_method' => 0,
            'state' => 0,
        ]);
    }
}
