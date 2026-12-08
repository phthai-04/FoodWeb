<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminReviewController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'visibility' => 'nullable|in:visible,hidden',
            'page' => 'sometimes|integer|min:1',
        ]);
        $comments = Comment::with(['user:id,name', 'product:id,name'])->latest('id');
        if (($data['visibility'] ?? '') === 'visible') $comments->whereNull('hidden_at');
        if (($data['visibility'] ?? '') === 'hidden') $comments->whereNotNull('hidden_at');

        return $comments->paginate(15);
    }

    public function update(Request $request, Comment $comment)
    {
        $data = $request->validate([
            'hidden' => 'required|boolean',
            'reason' => [Rule::requiredIf(fn () => $request->boolean('hidden')), 'nullable', 'string', 'max:255'],
        ]);
        $comment->forceFill([
            'hidden_at' => $data['hidden'] ? now() : null,
            'moderation_reason' => $data['hidden'] ? ($data['reason'] ?? null) : null,
        ])->save();

        return $comment;
    }
}
