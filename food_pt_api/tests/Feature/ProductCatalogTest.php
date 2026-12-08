<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Ingredient;
use App\Models\Product;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_detail_returns_ingredients_and_their_images_in_recipe_order(): void
    {
        $this->seed(MenuSeeder::class);
        $this->seed(MenuSeeder::class);
        $product = Product::where('name', 'Mì Ý sốt bò bằm')->firstOrFail();

        $this->getJson('/api/products/'.$product->id)->assertOk()
            ->assertJsonCount(3, 'ingredients')
            ->assertJsonPath('ingredients.0.name', 'Mì Ý')
            ->assertJsonPath('ingredients.1.name', 'Thịt bò')
            ->assertJsonPath('ingredients.2.name', 'Cà chua')
            ->assertJsonPath('ingredients.2.image', '/images/ingredients/tomato.jpg');

        $this->assertSame(26, Product::has('ingredients')->count());
        $this->assertGreaterThan(1, Ingredient::where('slug', 'thit-bo')->firstOrFail()->products()->count());
        $this->assertSame(0, Ingredient::whereNull('image')->count());
    }

    public function test_menu_seed_is_repeatable_and_catalog_pages_do_not_overlap(): void
    {
        $this->seed(MenuSeeder::class);
        $this->seed(MenuSeeder::class);
        $this->assertDatabaseCount('categories', 5);
        $this->assertDatabaseCount('products', 26);

        $this->getJson('/api/products')->assertOk()->assertJsonCount(26);
        $first = $this->getJson('/api/products?page=1&sort=with-photo')
            ->assertOk()->assertJsonCount(8, 'data')->assertJsonPath('total', 26);
        $second = $this->getJson('/api/products?page=2&sort=with-photo')
            ->assertOk()->assertJsonCount(8, 'data')->assertJsonPath('current_page', 2);

        $firstIds = array_column($first->json('data'), 'id');
        $secondIds = array_column($second->json('data'), 'id');
        $this->assertSame([], array_intersect($firstIds, $secondIds));
    }

    public function test_catalog_combines_search_category_and_discounted_price_filters(): void
    {
        $this->seed(MenuSeeder::class);
        $category = Category::where('name', 'Bánh mì & đồ ăn nhẹ')->value('id');
        $parameters = http_build_query([
            'page' => 1,
            'q' => 'Bánh mì',
            'category' => $category,
            'price' => 'under-30',
            'offers' => 1,
            'sort' => 'price-asc',
        ]);

        $this->getJson('/api/products?'.$parameters)->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.name', 'Bánh mì gà xé');
        $this->getJson('/api/products?page=1&q=%25')->assertOk()->assertJsonPath('total', 0);
        $this->getJson('/api/products?page=0')->assertUnprocessable();
    }
}
