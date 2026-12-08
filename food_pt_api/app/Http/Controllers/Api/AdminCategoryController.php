<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminCategoryController extends Controller
{
    public function store(Request $request)
    {
        return response()->json($this->save($request, new Category()), 201);
    }

    public function update(Request $request, Category $category)
    {
        return response()->json($this->save($request, $category));
    }

    public function destroy(Category $category)
    {
        DB::transaction(function () use ($category) {
            $locked = Category::whereKey($category->id)->lockForUpdate()->firstOrFail();
            abort_if($locked->product()->exists(), 409, 'Danh mục còn sản phẩm. Hãy chuyển hoặc xóa các sản phẩm trước.');
            $locked->delete();
        });

        return response()->noContent();
    }

    private function save(Request $request, Category $category): Category
    {
        $unique = Rule::unique('categories', 'name');
        if ($category->exists) {
            $unique->ignore($category);
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255', $unique],
            'position' => 'sometimes|integer|min:0|max:99999',
        ], [
            'name.unique' => 'Tên danh mục đã tồn tại.',
        ]);
        try {
            $category->name = $data['name'];
            if (isset($data['position'])) $category->position = $data['position'];
            $category->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'Tên danh mục đã tồn tại.']);
        }

        return $category;
    }
}
