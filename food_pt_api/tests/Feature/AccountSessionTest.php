<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_current_user_requires_a_valid_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('browser');

        $this->getJson('/api/users/current')->assertUnauthorized();
        $this->withToken($token->plainTextToken)->getJson('/api/users/current')
            ->assertOk()->assertJsonPath('name', $user->name);
    }

    public function test_logout_revokes_only_the_current_browser_token(): void
    {
        $user = User::factory()->create();
        $browserToken = $user->createToken('browser');
        $otherToken = $user->createToken('other device');

        $this->withToken($browserToken->plainTextToken)->postJson('/api/logout')->assertOk();
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $browserToken->accessToken->id]);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $otherToken->accessToken->id]);
    }
}
