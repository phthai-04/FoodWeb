<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Comment;

class CommentController extends Controller
{
    public function index(Request $request){
        $comments=Comment::with('user')->where('product_id',$request->product_id)->get();
        return response()->json($comments);
    }

    public function store(Request $request){
        $user = $request->user(); 

        Comment::create([
            'user_id'=>$user->id,
            'product_id'=>$request->product_id,
            'content'=>$request->content,
        ]);

        return response()->json([
            'message' => 'Thêm comment thành công',
            'state'=>200,
        ]);
    }
}
