<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Ingredient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AdminIngredientController extends Controller
{
    private const PREFIX = '/images/ingredients/uploads/';

    public function index(Request $request)
    {
        $filters = $request->validate(['q' => 'nullable|string|max:100', 'page' => 'sometimes|integer|min:1']);
        $query = Ingredient::withCount('products')->orderBy('name')->orderBy('id');
        if (filled($filters['q'] ?? null)) {
            $term = '%'.strtr($filters['q'], ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
            $query->whereRaw("name LIKE ? ESCAPE '!'", [$term]);
        }
        return $query->paginate(15);
    }

    public function options()
    {
        return Ingredient::orderBy('name')->get(['id', 'name']);
    }

    public function store(Request $request)
    {
        return response()->json($this->save($request), 201);
    }

    public function update(Request $request, Ingredient $ingredient)
    {
        return $this->save($request, $ingredient->id);
    }

    public function destroy(Ingredient $ingredient)
    {
        $image = DB::transaction(function () use ($ingredient) {
            $row = Ingredient::whereKey($ingredient->id)->lockForUpdate()->firstOrFail();
            abort_if($row->products()->exists(), 409, 'Có món đang sử dụng nguyên liệu này.');
            $row->delete();
            return $row->image;
        });
        $this->removeUpload($image);
        return response()->noContent();
    }

    private function save(Request $request, ?int $id = null): Ingredient
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'image' => 'sometimes|required|image|mimes:jpg,jpeg,png,webp,gif|max:5120',
        ]);
        $image = $request->hasFile('image')
            ? self::PREFIX.Storage::disk('ingredient-images')->putFile('', $request->file('image'))
            : null;

        try {
            [$ingredient, $oldImage] = DB::transaction(function () use ($data, $id, $image) {
                $row = $id ? Ingredient::whereKey($id)->lockForUpdate()->firstOrFail() : new Ingredient();
                $oldImage = $row->image;
                $row->name = $data['name'];
                if (!$row->exists) {
                    $row->slug = Str::slug($data['name']).'-'.Str::lower(Str::random(12));
                }
                if ($image) {
                    $row->fill(['image' => $image, 'image_credit' => null, 'image_source' => null]);
                }
                $row->save();
                return [$row, $oldImage];
            });
        } catch (Throwable $error) {
            $this->removeUpload($image);
            throw $error;
        }
        if ($image) $this->removeUpload($oldImage);
        return $ingredient->loadCount('products');
    }

    private function removeUpload(?string $image): void
    {
        if ($image && str_starts_with($image, self::PREFIX) && !Ingredient::where('image', $image)->exists()) {
            $filename = substr($image, strlen(self::PREFIX));
            if ($filename === '' || basename($filename) !== $filename) return;
            try {
                Storage::disk('ingredient-images')->delete($filename);
            } catch (Throwable $error) {
                report($error);
            }
        }
    }
}
