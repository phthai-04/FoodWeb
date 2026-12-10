<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Cart;
use Illuminate\Validation\Rule;

class CartController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $cartItems = Cart::with('product')
                    ->where('user_id', $user->id)
                    ->get();
        return response()->json($cartItems);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'product_id' => ['required', 'integer', Rule::exists('products', 'id')->where('is_available', true)],
            'quantity' => 'required|integer|min:1',
        ], ['product_id.exists' => 'Món không còn bán.']);
        $user = $request->user(); 
        // Kiểm tra nếu sản phẩm đã có trong giỏ thì cập nhật số lượng
        $cartItem = Cart::where('user_id', $user->id)
                        ->where('product_id', $request->product_id)
                        ->first();

        if ($cartItem) {
            $cartItem->quantity += $request->quantity;
            $cartItem->save();
        } else {
            $cartItem = Cart::create([
                'user_id' => $user->id,
                'product_id' => $request->product_id,
                'quantity' => $request->quantity
            ]);
        }
        return response()->json([
            'message' => 'Thêm vào giỏ hàng thành công',
            'state'=>200,
        ]);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Cart $cart)
    {
        if ($request->user()->id !== $cart->user_id) {
            return response()->json(['message' => 'Không có quyền'], 403);
        }
        $data = $request->validate(['quantity' => 'required|integer|min:1']);
        $cart->quantity = (int) $data['quantity'];
        $cart->save();

        return response()->json([
            'message' => 'Cập nhật thành công',
            'id' => $cart->id,
            'quantity' => $cart->quantity,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, Cart $cart)
    {
        if ($request->user()->id !== $cart->user_id) {
            return response()->json(['message' => 'Không có quyền'], 403);
        }
        $cart->delete();
        return response()->json(['message' => 'Đã xoá khỏi giỏ hàng']);
    }
}
