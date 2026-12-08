<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRegistrationComplete
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user->requires_email_verification && !$user->hasVerifiedEmail()) {
            return response()->json([
                'code' => 'email_unverified',
                'message' => 'Vui lòng xác minh địa chỉ email.',
            ], 403);
        }
        if ($user->needsDeliveryProfile()) {
            return response()->json([
                'code' => 'profile_required',
                'message' => 'Vui lòng bổ sung thông tin giao hàng.',
            ], 403);
        }

        return $next($request);
    }
}
