<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    private const AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
    private const TOKEN_URL = 'https://oauth2.googleapis.com/token';
    private const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

    public function redirect(Request $request): RedirectResponse
    {
        $google = config('services.google');
        if (blank($google['client_id']) || blank($google['client_secret']) || blank($google['redirect_uri'])) {
            return $this->returnToStorefront(['error' => 'not_configured']);
        }
        $challenge = $request->query('challenge');
        if (!is_string($challenge) || !preg_match('/\A[a-f0-9]{64}\z/', $challenge)) {
            return $this->returnToStorefront(['error' => 'invalid_request']);
        }

        $state = Str::random(64);
        $verifier = Str::random(64);
        $request->session()->put('google_oauth', [
            'state' => $state,
            'verifier' => $verifier,
            'storefront_challenge' => $challenge,
            'expires_at' => now()->addMinutes(10)->timestamp,
        ]);

        return redirect()->away(self::AUTHORIZATION_URL.'?'.http_build_query([
            'client_id' => $google['client_id'],
            'redirect_uri' => $google['redirect_uri'],
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
            'code_challenge_method' => 'S256',
        ], '', '&', PHP_QUERY_RFC3986));
    }

    public function callback(Request $request): RedirectResponse
    {
        $flow = $request->session()->get('google_oauth');
        $state = $request->query('state');
        if (!$flow || $flow['expires_at'] <= now()->timestamp
            || !is_string($state) || !hash_equals($flow['state'], $state)) {
            return $this->returnToStorefront(['error' => 'invalid_request']);
        }
        $request->session()->forget('google_oauth');
        $code = $request->query('code');
        if (!is_string($code) || $code === '' || strlen($code) > 2048 || $request->query('error')) {
            return $this->returnToStorefront(['error' => 'cancelled']);
        }

        $google = config('services.google');
        try {
            $token = Http::asForm()->acceptJson()->timeout(10)->post(self::TOKEN_URL, [
                'grant_type' => 'authorization_code',
                'code' => $code,
                'code_verifier' => $flow['verifier'],
                'client_id' => $google['client_id'],
                'client_secret' => $google['client_secret'],
                'redirect_uri' => $google['redirect_uri'],
            ]);
            $accessToken = $token->json('access_token');
            if (!$token->ok() || !is_string($accessToken) || $accessToken === '') {
                return $this->returnToStorefront(['error' => 'google_unavailable']);
            }
            $userinfo = Http::withToken($accessToken)->acceptJson()->timeout(10)->get(self::USERINFO_URL);
        } catch (ConnectionException) {
            return $this->returnToStorefront(['error' => 'google_unavailable']);
        }

        $subject = $userinfo->json('sub');
        $email = $userinfo->json('email');
        if (!$userinfo->ok() || $userinfo->json('email_verified') !== true
            || !is_string($subject) || $subject === '' || strlen($subject) > 255
            || !is_string($email) || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->returnToStorefront(['error' => 'email_unverified']);
        }

        $name = $userinfo->json('name');
        $user = User::where('google_sub', $subject)->first();
        if (!$user) {
            try {
                $user = User::query()->createOrFirst(['google_sub' => $subject], [
                    'email' => strtolower($email),
                    'name' => is_string($name) && trim($name) !== '' ? Str::limit(trim($name), 100, '') : strtolower($email),
                    'password' => Str::random(64),
                    'requires_email_verification' => true,
                ]);
            } catch (UniqueConstraintViolationException) {
                return $this->returnToStorefront(['error' => 'existing_account']);
            }
        }
        if (!$user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        $grant = Str::random(64);
        Cache::put($this->grantKey($grant), [
            'user_id' => $user->id,
            'challenge' => $flow['storefront_challenge'],
        ], now()->addMinutes(2));

        return $this->returnToStorefront(['grant' => $grant]);
    }

    public function exchange(Request $request)
    {
        $data = $request->validate([
            'grant' => ['required', 'string', 'regex:/\A[A-Za-z0-9]{64}\z/'],
            'verifier' => ['required', 'string', 'regex:/\A[a-f0-9]{64}\z/'],
        ]);
        $key = $this->grantKey($data['grant']);
        $userId = Cache::lock($key.':lock', 5)->get(function () use ($key, $data) {
            $grant = Cache::get($key);
            if (!$grant || !hash_equals($grant['challenge'], hash('sha256', $data['verifier']))) {
                return null;
            }

            Cache::forget($key);
            return $grant['user_id'];
        });
        $user = $userId ? User::find($userId) : null;
        if (!$user || !$user->google_sub || !$user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn.'], 401);
        }

        return response()->json([
            'access_token' => $user->createToken('authToken')->plainTextToken,
            'profile_required' => $user->needsDeliveryProfile(),
        ])->header('Cache-Control', 'no-store');
    }

    private function grantKey(string $grant): string
    {
        return 'google-login:'.hash('sha256', $grant);
    }

    private function returnToStorefront(array $params): RedirectResponse
    {
        return redirect()->away(rtrim(config('app.frontend_url'), '/').'/auth/google#'.http_build_query($params))
            ->header('Cache-Control', 'no-store')
            ->header('Referrer-Policy', 'no-referrer');
    }
}
