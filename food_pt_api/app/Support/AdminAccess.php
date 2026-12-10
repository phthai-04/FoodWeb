<?php

namespace App\Support;

use App\Models\User;

class AdminAccess
{
    public const ROLES = [
        'owner' => ['orders', 'catalog', 'customers', 'reviews', 'reports', 'settings', 'staff'],
        'orders' => ['orders', 'customers'],
        'catalog' => ['catalog', 'reviews'],
        'reports' => ['reports'],
        'kitchen' => ['kitchen'],
        'delivery' => ['delivery'],
    ];

    public const STAFF_ROLES = ['orders', 'catalog', 'reports', 'kitchen', 'delivery'];

    public static function role(User $user): ?string
    {
        return $user->is_admin ? ($user->admin_role ?? 'owner') : null;
    }

    public static function permissions(User $user): array
    {
        return self::ROLES[self::role($user)] ?? [];
    }
}
