<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_admin_can_receive_an_admin_token(): void
    {
        $customer = User::factory()->create();
        $this->postJson('/api/admin/login', ['email' => $customer->email, 'password' => 'password'])
            ->assertUnauthorized();
        $this->getJson('/api/admin/current')->assertUnauthorized();

        $customerToken = $customer->createToken('customer')->plainTextToken;
        $this->withToken($customerToken)->getJson('/api/admin/dashboard')->assertForbidden();
    }

    public function test_admin_can_sign_in_and_load_dashboard(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->postJson('/api/admin/login', ['email' => $admin->email, 'password' => 'wrong'])->assertUnauthorized();
        $response = $this->postJson('/api/admin/login', ['email' => $admin->email, 'password' => 'password'])
            ->assertOk()->assertJsonStructure(['token']);

        $this->withToken($response->json('token'))->getJson('/api/admin/current')
            ->assertOk()->assertJsonPath('email', $admin->email);
        $this->getJson('/api/admin/dashboard')->assertOk()->assertJsonPath('today.paidOrders', 0);
        $tokenId = $admin->tokens()->sole()->id;
        $this->postJson('/api/admin/logout')->assertOk();
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $tokenId]);
    }
}
