<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\Category;
use App\Models\Comment;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminOperationsTest extends TestCase
{
    use RefreshDatabase;

    public function test_order_progress_cod_and_export_use_real_order_data(): void
    {
        $this->signIn();
        $order = $this->order();
        $path = '/api/admin/orders/'.$order->id;
        $this->patchJson($path.'/status', ['status' => 'delivered'])->assertConflict();
        $this->patchJson($path.'/status', ['status' => 'cancelled'])->assertUnprocessable();
        $this->postJson($path.'/cash')->assertConflict();
        foreach (['confirmed', 'preparing', 'delivering', 'delivered'] as $progress) {
            $this->patchJson($path.'/status', ['status' => $progress])->assertOk()
                ->assertJsonPath('fulfillment_status', $progress);
        }
        $this->postJson($path.'/cash')->assertOk()->assertJsonPath('state', 1);
        $this->postJson($path.'/cash')->assertOk()->assertJsonCount(5, 'events');
        $this->getJson('/api/admin/orders?status=delivered&q=%23'.$order->id)
            ->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/admin/reports')->assertOk()
            ->assertJsonPath('summary.delivered', 1)->assertJsonPath('summary.collected', 70000);
        $response = $this->get('/api/admin/reports/export')->assertOk();
        $this->assertStringContainsString('70000', $response->streamedContent());
        $this->assertStringNotContainsString($order->ship_phone, $response->streamedContent());

        $cancellable = $this->order();
        $this->patchJson('/api/admin/orders/'.$cancellable->id.'/status', ['status' => 'cancelled', 'reason' => 'Khách yêu cầu'])
            ->assertOk()->assertJsonPath('cancellation_reason', 'Khách yêu cầu')->assertJsonPath('state', 0);
    }

    public function test_ingredient_assignments_and_review_moderation_are_visible_on_the_storefront(): void
    {
        $this->signIn('catalog');
        Storage::fake('ingredient-images');
        $photo = file_get_contents(public_path('images/ingredients/1F35A.png'));
        $ingredient = $this->post('/api/admin/ingredients', [
            'name' => 'Gạo thử', 'image' => UploadedFile::fake()->createWithContent('rice.png', $photo),
        ], ['Accept' => 'application/json'])->assertCreated()->json();
        Storage::disk('ingredient-images')->assertExists(basename($ingredient['image']));
        $category = Category::forceCreate(['name' => 'Món mới']);
        $product = $this->postJson('/api/admin/products', [
            'category_id' => $category->id, 'name' => 'Món thử', 'description' => 'Mô tả',
            'price' => 50000, 'discount_percent' => 0, 'is_available' => true, 'ingredient_ids' => [$ingredient['id']],
        ])->assertCreated()->json('id');
        $this->getJson('/api/products/'.$product)->assertOk()->assertJsonPath('ingredients.0.name', 'Gạo thử');
        $this->deleteJson('/api/admin/ingredients/'.$ingredient['id'])->assertConflict();

        $comment = Comment::create(['user_id' => User::factory()->create()->id, 'product_id' => $product, 'content' => 'Nhận xét thử']);
        $this->patchJson('/api/admin/reviews/'.$comment->id, ['hidden' => true])->assertUnprocessable();
        $this->patchJson('/api/admin/reviews/'.$comment->id, ['hidden' => true, 'reason' => 'Nội dung mẫu'])
            ->assertOk()->assertJsonPath('moderation_reason', 'Nội dung mẫu');
        $this->getJson('/api/comments?product_id='.$product)->assertOk()->assertJsonCount(0);
        $this->patchJson('/api/admin/reviews/'.$comment->id, ['hidden' => false])->assertOk();
        $this->getJson('/api/comments?product_id='.$product)->assertOk()->assertJsonCount(1);

        $this->getJson('/api/admin/orders')->assertForbidden();
        $this->getJson('/api/admin/customers')->assertForbidden();
        $this->getJson('/api/admin/reports')->assertForbidden();
    }

    public function test_store_settings_control_checkout_and_staff_cannot_promote_themselves(): void
    {
        $owner = $this->signIn();
        $settings = ['contact_phone' => '0900000000', 'contact_email' => 'store@example.test',
            'contact_address' => 'Cần Thơ', 'opening_hours' => '08:00–20:00', 'delivery_fee' => 32000, 'cod_enabled' => true];
        $this->putJson('/api/admin/settings', $settings)->assertOk()->assertJsonPath('delivery_fee', 32000);
        $this->getJson('/api/store-settings')->assertOk()->assertJsonPath('opening_hours', $settings['opening_hours']);
        $staff = User::factory()->create(['is_admin' => true, 'admin_role' => 'reports']);
        $token = $staff->createToken('admin', ['admin']);
        $this->patchJson('/api/admin/staff/'.$owner->id, ['role' => 'disabled'])->assertForbidden();
        $this->patchJson('/api/admin/staff/'.$staff->id, ['role' => 'disabled'])->assertOk();
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->accessToken->id]);
        $this->getJson('/api/admin/staff')->assertOk()->assertJsonFragment(['role' => 'disabled']);

        $customer = User::factory()->create();
        $category = Category::forceCreate(['name' => 'Món']);
        $product = Product::create(['category_id' => $category->id, 'name' => 'Món', 'description' => 'Thử',
            'price' => 30000, 'discount_percent' => 0, 'is_available' => true]);
        $line = Cart::create(['user_id' => $customer->id, 'product_id' => $product->id, 'quantity' => 1]);
        app('auth')->forgetGuards();
        $this->withToken($customer->createToken('customer')->plainTextToken);
        $pay = ['pay_method' => 0, 'ship_phone' => '0900000000', 'ship_address' => 'Cần Thơ',
            'order_items' => [['id' => $line->id, 'quantity' => 1]]];
        $this->postJson('/api/orders', $pay + ['expected_delivery_fee' => 20000])->assertUnprocessable()
            ->assertJsonValidationErrors('expected_delivery_fee');
        $this->postJson('/api/orders', $pay + ['expected_delivery_fee' => 32000])->assertOk()
            ->assertJsonPath('order.ship_fee', 32000);
    }

    private function signIn(string $role = 'owner'): User
    {
        $user = User::factory()->create(['is_admin' => true, 'admin_role' => $role]);
        $this->withToken($user->createToken('admin', ['admin'])->plainTextToken);
        return $user;
    }

    private function order(): Order
    {
        return Order::create([
            'user_id' => User::factory()->create()->id, 'product_amount' => 50000,
            'ship_fee' => 20000, 'ship_address' => 'Địa chỉ thử', 'ship_phone' => '0900000000',
            'pay_method' => 0, 'state' => 0,
        ]);
    }
}
