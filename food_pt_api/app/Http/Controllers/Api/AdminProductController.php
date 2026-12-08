<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class AdminProductController extends Controller
{
    private const IMAGE_PREFIX = '/images/product/uploads/';

    public function index(Request $request)
    {
        $filters = $request->validate([
            'page' => 'sometimes|integer|min:1',
            'per_page' => 'sometimes|integer|min:1|max:50',
            'q' => 'nullable|string|max:100',
            'category_id' => 'nullable|integer|min:1',
            'ingredient_id' => 'nullable|integer|min:1',
            'is_available' => 'nullable|boolean',
        ]);
        $query = Product::with(['category:id,name', 'ingredients:id,name']);
        if (filled($filters['q'] ?? null)) {
            $term = '%'.strtr($filters['q'], ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $query->whereRaw("name LIKE ? ESCAPE '!'", [$term]);
        }
        if (isset($filters['category_id'])) $query->where('category_id', $filters['category_id']);
        if (isset($filters['is_available'])) $query->where('is_available', $filters['is_available']);
        if (isset($filters['ingredient_id'])) {
            $query->whereHas('ingredients', fn ($ingredients) => $ingredients->where('ingredients.id', $filters['ingredient_id']));
        }
        return response()->json($query->latest('id')->paginate($filters['per_page'] ?? 10));
    }

    public function store(Request $request)
    {
        return response()->json($this->save($request), 201);
    }

    public function update(Request $request, Product $product)
    {
        return response()->json($this->save($request, $product->id));
    }

    public function destroy(Product $product)
    {
        $image = DB::transaction(function () use ($product) {
            $locked = Product::whereKey($product->id)->lockForUpdate()->firstOrFail();
            $locked->delete();
            return $locked->image;
        });
        $this->deleteUpload($image);

        return response()->noContent();
    }

    private function save(Request $request, ?int $id = null): Product
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string|max:10000',
            'category_id' => 'required|integer|exists:categories,id',
            'price' => 'required|integer|min:0|max:1000000000',
            'discount_percent' => 'required|integer|min:0|max:100',
            'is_available' => 'required|boolean',
            'image' => 'sometimes|required|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
            'sync_ingredients' => 'sometimes|boolean',
            'ingredient_ids' => 'sometimes|array|max:100',
            'ingredient_ids.*' => 'required|integer|distinct|exists:ingredients,id',
        ]);
        $ingredientIds = $data['ingredient_ids'] ?? (!empty($data['sync_ingredients']) ? [] : null);
        unset($data['image'], $data['ingredient_ids'], $data['sync_ingredients']);
        $uploaded = $request->hasFile('image')
            ? self::IMAGE_PREFIX.Storage::disk('product-images')->putFile('', $request->file('image'))
            : null;
        if ($uploaded) {
            $data['image'] = $uploaded;
        }

        try {
            [$product, $oldImage] = DB::transaction(function () use ($data, $id, $ingredientIds) {
                $product = $id === null ? new Product() : Product::whereKey($id)->lockForUpdate()->firstOrFail();
                $oldImage = $product->image;
                $product->fill($data)->save();
                if ($ingredientIds !== null) {
                    $links = [];
                    foreach (array_values($ingredientIds) as $position => $ingredientId) {
                        $links[$ingredientId] = ['position' => $position];
                    }
                    $product->ingredients()->sync($links);
                }
                return [$product, $oldImage];
            });
        } catch (Throwable $error) {
            $this->deleteUpload($uploaded);
            throw $error;
        }

        if ($uploaded && $oldImage !== $uploaded) {
            $this->deleteUpload($oldImage);
        }

        return $product->load(['category:id,name', 'ingredients:id,name']);
    }

    private function deleteUpload(?string $image): void
    {
        if (!$image || !str_starts_with($image, self::IMAGE_PREFIX) || Product::where('image', $image)->exists()) {
            return;
        }
        $filename = substr($image, strlen(self::IMAGE_PREFIX));
        if ($filename === '' || basename($filename) !== $filename) {
            return;
        }
        try {
            Storage::disk('product-images')->delete($filename);
        } catch (Throwable $error) {
            report($error);
        }
    }
}
