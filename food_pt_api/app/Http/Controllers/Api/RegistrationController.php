<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\RegisterCustomerRequest;
use App\Models\User;
use App\Notifications\VerifyRegistrationEmail;
use App\Support\CustomerPhone;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class RegistrationController extends Controller
{
    public function register(RegisterCustomerRequest $request)
    {
        $data = $request->validated();
        try {
            $user = CustomerPhone::saveUnique($data['number'], fn () => User::create([
                'email' => $data['email'],
                'name' => $data['name'],
                'password' => $data['password'],
                'number' => $data['number'],
                'address' => $data['address'],
                'requires_email_verification' => true,
            ]));
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'Địa chỉ email này đã được đăng ký.']);
        } catch (LockTimeoutException) {
            return response()->json(['message' => 'Đăng ký đang được xử lý. Vui lòng thử lại.'], 429);
        }

        return $this->sendLink($user);
    }

    public function resend(Request $request)
    {
        $data = $request->validate(['email' => RegisterCustomerRequest::EMAIL_RULES], [
            'email.email' => 'Địa chỉ email không hợp lệ.',
        ]);
        $user = User::where('email', strtolower($data['email']))
            ->where('requires_email_verification', true)->whereNull('google_sub')->whereNull('email_verified_at')->first();

        return $this->sendLink($user);
    }

    public function verify(Request $request)
    {
        $data = $request->validate([
            'id' => ['required', 'integer', 'min:1'],
            'hash' => ['required', 'string', 'size:40'],
            'password' => ['required', 'string', 'max:72'],
        ]);

        return DB::transaction(function () use ($data) {
            $user = User::whereKey($data['id'])->where('requires_email_verification', true)
                ->whereNull('google_sub')->lockForUpdate()->first();
            if (!$user || !hash_equals(sha1($user->email), $data['hash'])) {
                return response()->json(['message' => 'Liên kết xác minh không còn hợp lệ.'], 403);
            }
            if ($user->hasVerifiedEmail()) {
                return response()->json(['message' => 'Email đã được xác minh. Vui lòng đăng nhập.'], 409);
            }
            if (!Hash::check($data['password'], $user->password)) {
                return response()->json(['message' => 'Mật khẩu đăng ký không đúng.'], 422);
            }

            $user->markEmailAsVerified();

            return response()->json([
                'access_token' => $user->createToken('authToken')->plainTextToken,
                'profile_required' => $user->needsDeliveryProfile(),
            ]);
        });
    }

    private function sendLink(?User $user)
    {
        if ($user) {
            try {
                RateLimiter::attempt('registration-email:'.$user->id, 1, function () use ($user) {
                    $user->notify(new VerifyRegistrationEmail());
                }, 60);
            } catch (TransportExceptionInterface $error) {
                report($error);
                return response()->json(['message' => 'Chưa gửi được email. Bạn có thể thử gửi lại.'], 503);
            }
        }

        return response()->json([
            'message' => app()->isLocal() && config('mail.default') === 'log'
                ? 'Môi trường local đang ghi liên kết xác minh vào log Laravel (storage/logs), chưa gửi thư đến hộp thư của bạn.'
                : 'Nếu địa chỉ email đang chờ xác minh, bạn sẽ nhận được liên kết trong hộp thư. Liên kết có hiệu lực trong 1 giờ.',
        ], 202);
    }
}
