<?php

namespace App\Http\Middleware;

use App\Support\AdminAccess;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class RequireAdmin
{
    public function handle(Request $request, Closure $next, ?string $permission = null): Response
    {
        $user = $request->user();
        $token = $user->currentAccessToken();
        abort_unless($user->is_admin && $token instanceof PersonalAccessToken
            && in_array('admin', $token->abilities, true), 403, 'Bạn không có quyền quản trị.');
        abort_if($permission && !in_array($permission, AdminAccess::permissions($user), true),
            403, 'Tài khoản không có quyền thực hiện thao tác này.');

        return $next($request);
    }
}
