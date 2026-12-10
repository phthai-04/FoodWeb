<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_read_paginated_orders(): void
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
    }

    public function test_customer_token_cannot_read_or_confirm_admin_orders(): void
    {
        $customer = User::factory()->create();
        $order = $this->createOrder($customer);
        $this->withToken($customer->createToken('customer')->plainTextToken);
        $this->getJson('/api/admin/orders')->assertForbidden();
        $this->getJson('/api/admin/orders/today-progress')->assertForbidden();
        $this->patchJson('/api/admin/kitchen/orders/'.$order->id.'/status', ['status' => 'confirmed'])->assertForbidden();
        $this->assertNull($order->fresh()->confirmed_at);
    }

    public function test_today_progress_matches_the_order_filters_in_vietnam_time(): void
    {
        $zone = 'Asia/Ho_Chi_Minh';
        $this->travelTo(CarbonImmutable::parse('2026-12-10 10:00', $zone));
        $staff = User::factory()->create(['is_admin' => true, 'admin_role' => 'orders']);
        $customer = User::factory()->create();

        foreach ([
            ['2026-12-09 23:59', 'delivered', 1],
            ['2026-12-10 00:00', 'pending', 0],
            ['2026-12-10 08:00', 'delivered', 1],
            ['2026-12-10 09:00', 'delivery_failed', 0],
            ['2026-12-10 10:00', 'cancelled', 0],
            ['2026-12-11 00:00', 'pending', 0],
        ] as [$date, $status, $paid]) {
            $this->createOrder($customer)->forceFill([
                'created_at' => CarbonImmutable::parse($date, $zone)->setTimezone(config('app.timezone')),
                'fulfillment_status' => $status,
                'state' => $paid,
            ])->save();
        }

        $this->withToken($staff->createToken('admin', ['admin'])->plainTextToken);
        $this->getJson('/api/admin/orders/today-progress')->assertOk()
            ->assertJsonPath('date', '2026-12-10')
            ->assertJsonPath('total', 4)
            ->assertJsonPath('counts.pending', 1)
            ->assertJsonPath('counts.delivered', 1)
            ->assertJsonPath('counts.delivery_failed', 1)
            ->assertJsonPath('collected', 70000);
        $this->getJson('/api/admin/orders?date=2026-12-10')->assertOk()->assertJsonPath('total', 4);
        $this->getJson('/api/admin/orders?date=2026-12-10&status=delivered')->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/admin/overview/order-summary?period=quarter&date=2026-12-10')->assertOk()
            ->assertJsonPath('from', '2026-10-01')
            ->assertJsonPath('to', '2026-12-31')
            ->assertJsonPath('summary.delivered', 2)
            ->assertJsonPath('summary.cancelled', 1);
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
