<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Comment;

class CommentController extends Controller
{
    public function index(Request $request){
        $comments=Comment::with('user:id,name')->where('product_id',$request->product_id)->whereNull('hidden_at')
            ->latest('id')->get(['id', 'user_id', 'product_id', 'content', 'created_at']);
        return response()->json($comments);
    }

    public function store(Request $request){
        $data = $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'content' => 'required|string|max:1000',
        ]);
        $user = $request->user(); 

        Comment::create([
            'user_id'=>$user->id,
            'product_id'=>$data['product_id'],
            'content'=>$data['content'],
        ]);

        return response()->json([
            'message' => 'Thêm comment thành công',
            'state'=>200,
        ]);
    }
}
