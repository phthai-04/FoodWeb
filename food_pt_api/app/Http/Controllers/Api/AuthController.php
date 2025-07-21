<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
class AuthController extends Controller
{
    public function login(Request $request)
    {
        $user=User::where('name',$request->name)->first();
        if(!$user || !Hash::check($request->password,$user->password,[])){
            return response()->json(
                [
                    'message'=>'Username hoac mat khau khong dung',
                    'state'=>404,
                ],
            );
        }
        $token=$user->createToken('authToken')->plainTextToken;
         return response()->json(
                [
                    'type_token'=>'Bearer',
                    'access_token'=>$token,
                    'username'=>$request->name,
                    'state'=>200,
                ],
            );
    }

    public function register(Request $request)
    {
        $message=[
            'email.email'=>'error email',
        ];

        $validate=Validator::make($request->all(),[
            'email'=>'email'
        ],$message);

        if($validate->fails()){
            return 'error';
        }

        User::create([
            'name'=>$request->name,
            'email'=>$request->email,
            'password'=>Hash::make($request->password),
        ]);
        return 'Account created!';
    }

    public function logout(Request $request)
    {
        auth()->user()->tokens()->delete();
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Đăng xuất thành công']);
    }
}
