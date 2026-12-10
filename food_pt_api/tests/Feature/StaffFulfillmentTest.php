<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StaffFulfillmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_order_goes_directly_to_kitchen_and_only_admin_can_cancel_before_ready(): void
    {
        $buyer = User::factory()->create();
        $category = Category::forceCreate(['name' => 'Món thử']);
        $product = Product::create(['category_id' => $category->id, 'name' => 'Cơm gà',
            'description' => 'Thử', 'price' => 45000, 'discount_percent' => 0, 'is_available' => true]);
        $line = Cart::create(['user_id' => $buyer->id, 'product_id' => $product->id, 'quantity' => 2]);
        $this->withToken($buyer->createToken('customer')->plainTextToken);
        $id = $this->postJson('/api/orders', [
            'pay_method' => 0, 'ship_phone' => '0900000000', 'ship_address' => 'Địa chỉ thử',
            'kitchen_note' => 'Không thêm ớt', 'order_items' => [['id' => $line->id, 'quantity' => 2]],
        ])->assertOk()->json('order.id');
        $unpaid = $this->order('pending');
        $unpaid->update(['pay_method' => 1]);
        $kitchen = $this->staff('kitchen');
        $this->useStaff($kitchen);

        $this->getJson('/api/admin/kitchen/orders')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id)
            ->assertJsonPath('data.0.fulfillment_status', 'pending')
            ->assertJsonPath('data.0.kitchen_note', 'Không thêm ớt')
            ->assertJsonPath('data.0.order_item.0.quantity', 2)
            ->assertJsonMissingPath('data.0.ship_address')
            ->assertJsonMissingPath('data.0.ship_phone')
            ->assertJsonMissingPath('data.0.product_amount');
        $this->getJson('/api/admin/orders')->assertForbidden();
        $this->patchJson('/api/admin/kitchen/orders/'.$unpaid->id.'/status', ['status' => 'confirmed'])->assertConflict();
        $adminPath = '/api/admin/orders/'.$id.'/status';
        $this->patchJson($adminPath, ['status' => 'cancelled', 'reason' => 'Thử'])->assertForbidden();
        $path = '/api/admin/kitchen/orders/'.$id.'/status';
        $this->patchJson($path, ['status' => 'cancelled'])->assertUnprocessable();
        $this->patchJson($path, ['status' => 'preparing'])->assertConflict();
        $this->patchJson($path, ['status' => 'confirmed'])->assertOk()->assertJsonPath('fulfillment_status', 'confirmed');
        $timestamp = Order::findOrFail($id)->confirmed_at;
        $this->assertNotNull($timestamp);
        $this->travel(1)->minutes();
        $this->patchJson($path, ['status' => 'confirmed'])->assertOk();
        $this->assertEquals($timestamp, Order::findOrFail($id)->confirmed_at);
        $this->patchJson($path, ['status' => 'ready'])->assertConflict();
        $this->patchJson($path, ['status' => 'preparing'])->assertOk()->assertJsonPath('fulfillment_status', 'preparing');
        $this->patchJson($path, ['status' => 'ready'])->assertOk()->assertJsonPath('fulfillment_status', 'ready')
            ->assertJsonMissingPath('ship_address');
        $this->getJson('/api/admin/kitchen/orders')->assertOk()->assertJsonCount(0, 'data');
        $this->assertDatabaseHas('order_events', ['order_id' => $id, 'user_id' => $kitchen->id, 'action' => 'ready']);

        $this->useStaff($this->staff('orders'));
        $this->patchJson($adminPath, ['status' => 'cancelled', 'reason' => 'Thử'])->assertConflict();
        $this->patchJson('/api/admin/orders/'.$unpaid->id.'/status', ['status' => 'cancelled', 'reason' => 'Khách yêu cầu'])
            ->assertOk()->assertJsonPath('fulfillment_status', 'cancelled');
    }

    public function test_kitchen_counts_and_lists_orders_prepared_today_even_after_delivery(): void
    {
        $previousDay = CarbonImmutable::parse('2026-12-09 23:59:59', 'Asia/Ho_Chi_Minh');
        $this->travelTo($previousDay->setTimezone(config('app.timezone')));
        $finishedLast = $this->order('preparing');
        $finishedFirst = $this->order('preparing');
        $finishedYesterday = $this->order('preparing');
        $finishedLast->order_item()->create(['product_name' => 'Bánh mì', 'price' => 45000, 'quantity' => 2]);

        $kitchen = $this->staff('kitchen');
        $this->useStaff($kitchen);
        $queue = '/api/admin/kitchen/orders';
        $ready = ['status' => 'ready'];
        $this->patchJson($queue.'/'.$finishedYesterday->id.'/status', $ready)->assertOk();
        $this->travelTo($previousDay->addSecond()->setTimezone(config('app.timezone')));
        $this->patchJson($queue.'/'.$finishedFirst->id.'/status', $ready)->assertOk();
        $this->travelTo($previousDay->addHour()->setTimezone(config('app.timezone')));
        $this->patchJson($queue.'/'.$finishedLast->id.'/status', $ready)->assertOk();
        $this->patchJson($queue.'/'.$finishedLast->id.'/status', $ready)->assertOk();

        $this->useStaff($this->staff('delivery'));
        $delivery = '/api/admin/delivery/orders/'.$finishedLast->id;
        $this->postJson($delivery.'/claim')->assertOk();
        $this->patchJson($delivery.'/status', ['status' => 'delivered'])->assertOk();
        $this->getJson($queue.'?queue=prepared')->assertForbidden();

        $this->useStaff($kitchen);
        $this->getJson($queue)->assertOk()->assertJsonCount(0, 'data')->assertJsonPath('prepared_today_count', 2);
        $this->getJson($queue.'?queue=prepared')->assertOk()
            ->assertJsonPath('total', 2)
            ->assertJsonPath('prepared_today_count', 2)
            ->assertJsonPath('data.0.id', $finishedLast->id)
            ->assertJsonPath('data.0.prepared_at', $previousDay->addHour()->toISOString())
            ->assertJsonPath('data.0.fulfillment_status', 'delivered')
            ->assertJsonPath('data.0.order_item.0.quantity', 2)
            ->assertJsonPath('data.1.id', $finishedFirst->id)
            ->assertJsonMissingPath('data.0.ship_phone')
            ->assertJsonMissingPath('data.0.ship_address');
        $this->travelTo($previousDay->addDays(2)->startOfDay()->setTimezone(config('app.timezone')));
        $this->getJson($queue.'?queue=prepared')->assertOk()
            ->assertJsonCount(0, 'data')->assertJsonPath('prepared_today_count', 0);
    }

    public function test_couriers_share_ready_orders_and_only_the_first_claimant_can_deliver(): void
    {
        $order = $this->order('ready');
        $pending = $this->order('pending');
        $courier = $this->staff('delivery');
        $replacement = $this->staff('delivery');
        $base = '/api/admin/delivery/orders';
        $path = $base.'/'.$order->id;
        foreach ([$courier, $replacement] as $employee) {
            $this->useStaff($employee);
            $this->getJson($base.'?queue=available')->assertOk()->assertJsonCount(1, 'data')
                ->assertJsonPath('data.0.id', $order->id)->assertJsonMissingPath('data.0.ship_address')
                ->assertJsonMissingPath('data.0.ship_phone');
        }
        $this->postJson($base.'/'.$pending->id.'/claim')->assertConflict();
        $this->useStaff($courier);
        $this->postJson($path.'/claim')->assertOk()->assertJsonPath('fulfillment_status', 'delivering');
        $this->postJson($path.'/claim')->assertOk();
        $this->assertDatabaseCount('order_events', 1);
        $this->useStaff($replacement);
        $this->getJson($base)->assertOk()->assertJsonCount(0, 'data');
        $this->postJson($path.'/claim')->assertConflict();
        $this->getJson($base.'?queue=mine')->assertOk()->assertJsonCount(0, 'data');
        $this->patchJson($path.'/status', ['status' => 'delivered'])->assertNotFound();
        $this->postJson($path.'/cash')->assertNotFound();

        $this->useStaff($courier);
        $this->getJson($base.'?queue=mine')->assertOk()->assertJsonPath('data.0.ship_address', 'Địa chỉ thử')
            ->assertJsonMissingPath('data.0.kitchen_note');
        $this->patchJson($path.'/status', ['status' => 'delivery_failed'])->assertUnprocessable();
        $this->patchJson($path.'/status', ['status' => 'delivery_failed', 'reason' => 'Khách hẹn giao lại'])->assertOk();
        $this->assertDatabaseHas('order_events', ['order_id' => $order->id, 'note' => 'Khách hẹn giao lại']);

        $this->useStaff($this->staff('orders'));
        $this->postJson('/api/admin/orders/'.$order->id.'/reopen-delivery')
            ->assertOk()->assertJsonPath('fulfillment_status', 'ready')->assertJsonPath('delivery_failure_reason', null);

        $this->useStaff($courier);
        $this->getJson($base.'?queue=mine')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($base)->assertOk()->assertJsonPath('data.0.id', $order->id);
        $this->useStaff($replacement);
        $this->postJson($path.'/claim')->assertOk();
        $this->patchJson($path.'/status', ['status' => 'delivered'])->assertOk();
        $this->assertSame(0, (int) $order->fresh()->state);
        $this->getJson($base.'?queue=mine')->assertOk()->assertJsonPath('data.0.fulfillment_status', 'delivered')->assertJsonMissingPath('data.0.ship_phone');
        $this->postJson($path.'/cash')->assertOk()->assertJsonPath('state', 1);
        $this->getJson($base.'?queue=history')->assertOk()->assertJsonPath('data.0.id', $order->id)->assertJsonMissingPath('data.0.ship_address');

        $this->useStaff($this->staff('owner'));
        $staff = collect($this->getJson('/api/admin/staff')->assertOk()->json())->keyBy('id');
        $this->assertSame(1, $staff[$replacement->id]['delivered_orders_count']);
        $this->assertSame(0, $staff[$courier->id]['delivered_orders_count']);
        $this->getJson('/api/admin/orders?status=delivered&courier_id='.$replacement->id)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $order->id);
        $this->getJson('/api/admin/orders?status=delivered&courier_id='.$courier->id)
            ->assertOk()->assertJsonCount(0, 'data');
    }

    private function order(string $status): Order
    {
        return Order::create([
            'user_id' => User::factory()->create()->id, 'product_amount' => 45000, 'ship_fee' => 20000,
            'ship_address' => 'Địa chỉ thử', 'ship_phone' => '0900000000', 'pay_method' => 0,
            'state' => 0, 'fulfillment_status' => $status, 'kitchen_note' => 'Không thêm ớt',
        ]);
    }

    private function staff(string $role): User
    {
        return User::factory()->create(['is_admin' => true, 'admin_role' => $role]);
    }

    private function useStaff(User $user): void
    {
        app('auth')->forgetGuards();
        $this->withToken($user->createToken('admin', ['admin'])->plainTextToken);
    }
}
