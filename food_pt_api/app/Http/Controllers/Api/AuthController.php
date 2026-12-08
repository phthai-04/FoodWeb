<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;
class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:254'],
            'password' => ['required', 'string', 'max:255'],
        ]);
        $user = User::where('email', strtolower($data['name']))->whereNull('google_sub')->first()
            ?? User::where('name', $data['name'])->where('requires_email_verification', false)->first();
        if(!$user || !Hash::check($request->password,$user->password,[])){
            return response()->json(
                [
                    'message'=>'Username hoac mat khau khong dung',
                    'state'=>404,
                ],
            );
        }
        if ($user->requires_email_verification && !$user->hasVerifiedEmail()) {
            return response()->json([
                'code' => 'email_unverified',
                'message' => 'Vui lòng xác minh địa chỉ email trước khi đăng nhập.',
            ], 403);
        }
        $token=$user->createToken('authToken')->plainTextToken;
         return response()->json(
                [
                    'type_token'=>'Bearer',
                    'access_token'=>$token,
                    'username'=>$user->name,
                    'profile_required'=>$user->needsDeliveryProfile(),
                    'state'=>200,
                ],
            );
    }

    public function logout(Request $request)
    {
        $token = $request->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        } elseif ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Đăng xuất thành công']);
    }
}
