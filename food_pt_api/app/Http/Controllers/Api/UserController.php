<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DeliveryProfileRequest;
use App\Support\CustomerPhone;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
class UserController extends Controller
{
    public function current(Request $request)
    {
        $user = $request->user();
        return response()->json($user->only(['id', 'name', 'email', 'email_verified_at', 'number', 'address']) + [
            'profile_required' => $user->needsDeliveryProfile(),
        ]);
    }

    public function completeProfile(DeliveryProfileRequest $request)
    {
        $user = $request->user();
        if ($user->requires_email_verification && !$user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Vui lòng xác minh địa chỉ email.'], 403);
        }
        $data = $request->validated();
        if (CustomerPhone::normalize($user->number ?? '') === $data['number']) {
            $user->update(['address' => $data['address']]);
        } else {
            try {
                CustomerPhone::saveUnique($data['number'], fn () => $user->update($data), $user->id);
            } catch (LockTimeoutException) {
                return response()->json(['message' => 'Số điện thoại đang được cập nhật. Vui lòng thử lại.'], 429);
            }
        }

        return $this->current($request);
    }
}
