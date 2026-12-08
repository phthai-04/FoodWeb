<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\VerifyRegistrationEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'A-test-password-884';

    public function test_school_email_registration_saves_delivery_details_and_requires_verification(): void
    {
        Notification::fake();
        $form = [
            'name' => 'New Customer',
            'email' => 'new.customer@student.ctuet.edu.vn',
            'password' => self::PASSWORD,
            'password_confirmation' => self::PASSWORD,
            'number' => '090 123 4567',
            'address' => '12 Test Street',
        ];

        $this->postJson('/api/register', [...$form, 'number' => 'invalid', 'address' => ''])
            ->assertUnprocessable()->assertJsonValidationErrors(['number', 'address']);
        $this->assertDatabaseCount('users', 0);

        $this->postJson('/api/register', $form)->assertAccepted();
        $user = User::where('email', $form['email'])->firstOrFail();
        $this->assertSame('0901234567', $user->number);
        $this->assertSame($form['address'], $user->address);
        $this->assertNull($user->email_verified_at);
        $this->postJson('/api/login', ['name' => $user->email, 'password' => self::PASSWORD])
            ->assertForbidden();

        $this->postJson('/api/register', [...$form, 'number' => '0907654321', 'address' => 'Different Street'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/api/register', [...$form, 'email' => 'another.customer@gmail.com', 'number' => '+84 (90) 123-4567'])
            ->assertUnprocessable()->assertJsonValidationErrors('number');
        $this->postJson('/api/register', [...$form, 'email' => strtoupper($form['email'])])
            ->assertUnprocessable()->assertJsonValidationErrors(['email', 'number']);
        $this->assertSame('0901234567', $user->fresh()->number);
        $this->assertSame($form['address'], $user->fresh()->address);
        Notification::assertSentToTimes($user, VerifyRegistrationEmail::class, 1);

        $verification = $this->postJson($this->verificationUrl($user), ['password' => self::PASSWORD])
            ->assertOk()->assertJsonPath('profile_required', false);
        $this->withToken($verification->json('access_token'))->getJson('/api/users/current')
            ->assertOk()->assertJsonPath('address', $form['address']);
        $this->getJson('/api/carts')->assertOk();
    }

    public function test_gmail_registration_requires_verification_then_delivery_details(): void
    {
        Notification::fake();
        $user = $this->registerCustomer();
        $this->assertNull($user->email_verified_at);
        $this->postJson('/api/login', ['name' => $user->email, 'password' => self::PASSWORD])
            ->assertForbidden()->assertJsonPath('code', 'email_unverified');

        $url = $this->verificationUrl($user);
        $this->postJson($url.'&extra=changed', ['password' => self::PASSWORD])->assertForbidden();
        $this->postJson($url, ['password' => 'incorrect'])->assertUnprocessable();
        $response = $this->postJson($url, ['password' => self::PASSWORD])
            ->assertOk()->assertJsonPath('profile_required', true);
        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->postJson($url, ['password' => self::PASSWORD])->assertConflict();
        $this->assertDatabaseCount('personal_access_tokens', 1);

        $this->withToken($response->json('access_token'));
        $this->getJson('/api/users/current')->assertOk()->assertJsonPath('profile_required', true);
        $this->getJson('/api/carts')->assertForbidden()->assertJsonPath('code', 'profile_required');
        $this->putJson('/api/users/current/profile', ['number' => 'invalid', 'address' => ''])
            ->assertUnprocessable()->assertJsonValidationErrors(['number', 'address']);
        $this->putJson('/api/users/current/profile', ['number' => '090 123 4567', 'address' => '12 Test Street'])
            ->assertOk()->assertJsonPath('profile_required', false)->assertJsonPath('number', '0901234567');
        $this->assertDatabaseHas('users', ['id' => $user->id, 'address' => '12 Test Street']);
        $this->getJson('/api/carts')->assertOk();
    }

    public function test_expired_link_can_be_replaced_and_existing_accounts_still_log_in(): void
    {
        Notification::fake();
        $user = $this->registerCustomer('pending@student.ctuet.edu.vn');
        $expired = $this->verificationUrl($user);

        $this->travel(61)->minutes();
        $this->postJson($expired, ['password' => self::PASSWORD])->assertForbidden();
        $this->postJson('/api/register/resend', ['email' => $user->email])->assertAccepted();
        Notification::assertSentToTimes($user, VerifyRegistrationEmail::class, 2);
        $this->postJson($this->verificationUrl($user), ['password' => self::PASSWORD])->assertOk();

        $legacy = User::factory()->unverified()->create(['name' => 'legacy', 'password' => self::PASSWORD]);
        $this->postJson('/api/login', ['name' => $legacy->name, 'password' => self::PASSWORD])
            ->assertOk()->assertJsonPath('profile_required', false);
        $this->postJson('/api/register/resend', ['email' => 'invalid-address'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    private function registerCustomer(string $email = 'demo.foodpt@gmail.com'): User
    {
        $user = User::factory()->unverified()->create([
            'name' => 'Demo Customer',
            'email' => $email,
            'password' => self::PASSWORD,
            'requires_email_verification' => true,
        ]);
        $this->postJson('/api/register/resend', ['email' => $user->email])->assertAccepted();

        return $user;
    }

    private function verificationUrl(User $user): string
    {
        $notification = Notification::sent($user, VerifyRegistrationEmail::class)->last();
        $url = $notification->toMail($user)->actionUrl;
        $this->assertSame('/verify-email', parse_url($url, PHP_URL_PATH));

        return '/api/register/verify?'.parse_url($url, PHP_URL_QUERY);
    }
}
