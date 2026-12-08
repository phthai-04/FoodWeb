<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_manage_catalog_and_preserve_images_until_replaced(): void
    {
        Storage::fake('product-images');
        $admin = User::factory()->create(['is_admin' => true]);
        $this->withToken($admin->createToken('admin', ['admin'])->plainTextToken);

        $category = $this->postJson('/api/admin/categories', ['name' => 'Món mới'])->assertCreated()->json('id');
        $this->postJson('/api/admin/categories', ['name' => 'Món mới'])
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->patchJson('/api/admin/categories/'.$category, ['name' => 'Món chính'])
            ->assertOk()->assertJsonPath('name', 'Món chính');

        $fields = [
            'name' => 'Cơm gà', 'category_id' => $category, 'price' => 45000,
            'description' => 'Cơm với gà', 'discount_percent' => 10, 'is_available' => '1',
        ];
        $photo = file_get_contents(public_path('images/ingredients/1F35A.png'));
        $firstFile = UploadedFile::fake()->createWithContent('first.png', $photo);
        $created = $this->post('/api/admin/products', $fields + ['image' => $firstFile], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonPath('category.name', 'Món chính');
        $id = $created->json('id');
        $uri = '/api/admin/products/'.$id;
        $original = $created->json('image');
        Storage::disk('product-images')->assertExists(basename($original));

        $this->deleteJson('/api/admin/categories/'.$category)->assertConflict();
        $this->getJson('/api/admin/products?per_page=1')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->post($uri, ['_method' => 'PATCH'] + array_replace($fields, ['price' => 50000, 'is_available' => '0']), ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('image', $original)->assertJsonPath('is_available', false);
        $this->getJson('/api/products/'.$id)->assertOk()->assertJsonPath('is_available', false);
        $updated = $this->post($uri, ['_method' => 'PATCH'] + $fields + [
            'image' => UploadedFile::fake()->createWithContent('second.png', $photo),
        ], ['Accept' => 'application/json'])
            ->assertOk();
        $replacement = $updated->json('image');
        $this->assertNotSame($replacement, $original);
        Storage::disk('product-images')->assertMissing(basename($original));
        Storage::disk('product-images')->assertExists(basename($replacement));
        $this->deleteJson($uri)->assertNoContent();
        $this->assertDatabaseMissing('products', ['id' => $id]);
        Storage::disk('product-images')->assertMissing(basename($replacement));
        $this->deleteJson('/api/admin/categories/'.$category)->assertNoContent();
    }

    public function test_customers_cannot_edit_catalog_or_add_an_unavailable_product(): void
    {
        $customer = User::factory()->create();
        $category = Category::forceCreate(['name' => 'Món']);
        $product = Product::create([
            'category_id' => $category->id, 'name' => 'Món hết hàng', 'description' => 'Mô tả',
            'price' => 30000, 'discount_percent' => 0, 'is_available' => false,
        ]);

        $this->withToken($customer->createToken('customer')->plainTextToken);
        $this->postJson('/api/admin/categories', ['name' => 'Món chính'])->assertForbidden();
        $this->deleteJson('/api/admin/products/'.$product->id)->assertForbidden();
        $this->postJson('/api/carts', ['product_id' => $product->id, 'quantity' => 1])
            ->assertUnprocessable()->assertJsonValidationErrors('product_id');
    }
}
