<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.google.client_id' => 'test-client',
            'services.google.client_secret' => 'test-secret',
            'services.google.redirect_uri' => 'http://127.0.0.1:8000/auth/google/callback',
            'app.frontend_url' => 'http://localhost:3000',
        ]);
        Http::preventStrayRequests();
    }

    public function test_google_signup_requires_browser_proof_and_delivery_profile(): void
    {
        $this->fakeGoogleProfile();
        $verifier = str_repeat('a', 64);
        $authorization = $this->beginAuthorization($verifier);

        $this->get('/auth/google/callback?state=wrong&code=google-code')
            ->assertRedirect('http://localhost:3000/auth/google#error=invalid_request');
        Http::assertNothingSent();

        $grant = $this->finishAuthorization($authorization['state']);
        $user = User::where('google_sub', 'google-subject')->firstOrFail();
        $this->assertTrue($user->hasVerifiedEmail());
        $this->assertTrue($user->needsDeliveryProfile());
        Http::assertSent(function (Request $request) use ($authorization) {
            return $request->url() === 'https://oauth2.googleapis.com/token'
                && rtrim(strtr(base64_encode(hash('sha256', $request['code_verifier'], true)), '+/', '-_'), '=')
                    === $authorization['code_challenge'];
        });

        $data = ['grant' => $grant, 'verifier' => $verifier];
        $this->postJson('/api/auth/google/exchange', [...$data, 'verifier' => str_repeat('b', 64)])->assertUnauthorized();
        $response = $this->postJson('/api/auth/google/exchange', $data)
            ->assertOk()->assertJsonPath('profile_required', true);
        $this->postJson('/api/auth/google/exchange', $data)->assertUnauthorized();
        $this->withToken($response->json('access_token'));
        $this->getJson('/api/carts')->assertForbidden()->assertJsonPath('code', 'profile_required');
        $this->putJson('/api/users/current/profile', ['number' => '0901234567', 'address' => '12 Test Street'])
            ->assertOk()->assertJsonPath('profile_required', false);
        $this->getJson('/api/carts')->assertOk();
    }

    public function test_google_subject_is_reused_and_an_existing_password_account_is_not_linked_by_email(): void
    {
        $this->fakeGoogleProfile('existing@example.com');
        User::factory()->create(['email' => 'existing@example.com']);
        $verifier = str_repeat('a', 64);
        $authorization = $this->beginAuthorization($verifier);

        $this->get('/auth/google/callback?state='.$authorization['state'].'&code=google-code')
            ->assertRedirect('http://localhost:3000/auth/google#error=existing_account');
        $this->assertDatabaseMissing('users', ['google_sub' => 'google-subject']);

        $connected = User::factory()->create([
            'email' => 'previous@example.com',
            'google_sub' => 'google-subject',
            'requires_email_verification' => true,
            'number' => '0901234567',
            'address' => '12 Test Street',
        ]);
        $authorization = $this->beginAuthorization($verifier);
        $grant = $this->finishAuthorization($authorization['state']);
        $response = $this->postJson('/api/auth/google/exchange', ['grant' => $grant, 'verifier' => $verifier])
            ->assertOk()->assertJsonPath('profile_required', false);
        $this->withToken($response->json('access_token'))->getJson('/api/users/current')
            ->assertOk()->assertJsonPath('id', $connected->id);
        $this->assertDatabaseCount('users', 2);
    }

    public function test_google_reports_missing_configuration_and_rejects_unverified_email(): void
    {
        $verifier = str_repeat('a', 64);
        config(['services.google.client_secret' => null]);
        $this->get('/auth/google/redirect?challenge='.hash('sha256', $verifier))
            ->assertRedirect('http://localhost:3000/auth/google#error=not_configured');
        config(['services.google.client_secret' => 'test-secret']);
        $this->fakeGoogleProfile(verified: false);
        $authorization = $this->beginAuthorization($verifier);
        $this->get('/auth/google/callback?state='.$authorization['state'].'&code=google-code')
            ->assertRedirect('http://localhost:3000/auth/google#error=email_unverified');
        $this->assertDatabaseCount('users', 0);
    }

    private function fakeGoogleProfile(string $email = 'new@example.com', bool $verified = true): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'google-token']),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => 'google-subject',
                'email' => $email,
                'email_verified' => $verified,
                'name' => 'Google Customer',
            ]),
        ]);
    }

    private function beginAuthorization(string $verifier): array
    {
        $response = $this->get('/auth/google/redirect?challenge='.hash('sha256', $verifier))->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertSame('accounts.google.com', parse_url($location, PHP_URL_HOST));
        parse_str(parse_url($location, PHP_URL_QUERY), $params);
        $this->assertSame('S256', $params['code_challenge_method']);
        return $params;
    }

    private function finishAuthorization(string $state): string
    {
        $response = $this->get('/auth/google/callback?state='.$state.'&code=google-code')->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertStringStartsWith('http://localhost:3000/auth/google#grant=', $location);
        parse_str(parse_url($location, PHP_URL_FRAGMENT), $params);
        return $params['grant'];
    }
}
