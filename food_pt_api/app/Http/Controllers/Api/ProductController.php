<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Product;
class ProductController extends Controller
{
    public function index(Request $request)
    {
        if (!$request->has('page')) {
            return Product::all();
        }

        $filters = $request->validate([
            'page' => 'required|integer|min:1',
            'q' => 'nullable|string|max:100',
            'category' => 'nullable|integer|min:1',
            'price' => 'nullable|in:under-30,30-60,over-60',
            'sort' => 'nullable|in:with-photo,newest,price-asc,price-desc,discount',
            'offers' => 'nullable|boolean',
        ]);
        $query = Product::with('category');
        $price = 'ROUND(price * (100 - discount_percent) / 100.0)';

        foreach (preg_split('/\s+/u', trim($filters['q'] ?? ''), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $term = '%'.strtr($word, ['!' => '!!', '%' => '!%', '_' => '!_', 'đ' => 'd', 'Đ' => 'D']).'%';
            $query->where(function ($match) use ($term) {
                $match->whereRaw("REPLACE(REPLACE(name, 'đ', 'd'), 'Đ', 'D') LIKE ? ESCAPE '!'", [$term])
                    ->orWhereRaw("REPLACE(REPLACE(description, 'đ', 'd'), 'Đ', 'D') LIKE ? ESCAPE '!'", [$term]);
            });
        }

        if (isset($filters['category'])) {
            $query->where('category_id', $filters['category']);
        }
        if ($filters['offers'] ?? false) {
            $query->where('discount_percent', '>', 0);
        }

        match ($filters['price'] ?? null) {
            'under-30' => $query->whereRaw("$price < ?", [30000]),
            '30-60' => $query->whereRaw("$price BETWEEN ? AND ?", [30000, 60000]),
            'over-60' => $query->whereRaw("$price > ?", [60000]),
            default => null,
        };
        match ($filters['sort'] ?? null) {
            'with-photo' => $query->orderByRaw("CASE WHEN image IS NULL OR image = '' THEN 1 ELSE 0 END"),
            'price-asc' => $query->orderByRaw("$price ASC"),
            'price-desc' => $query->orderByRaw("$price DESC"),
            'discount' => $query->orderByDesc('discount_percent'),
            default => null,
        };

        return $query->orderByDesc('id')->paginate(8);
    }

    public function show($id){

        $product=Product::with([
            'category',
            'ingredients:id,name,image,image_credit,image_source',
        ])->find($id);
        if (!$product) {
        return response()->json(['message' => 'Không tìm thấy sản phẩm'], 404);
        }
        return response()->json($product);
    }
}
