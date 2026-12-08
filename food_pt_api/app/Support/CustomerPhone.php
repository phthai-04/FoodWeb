<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

class CustomerPhone
{
    public const IN_USE = 'Số điện thoại này đã được đăng ký.';

    public static function normalize(string $number): string
    {
        $number = preg_replace('/[\s().-]+/u', '', $number);

        return preg_replace('/^(?:\+84|0084|84)([0-9]{9})\z/', '0$1', $number);
    }

    public static function isUsed(string $number, ?int $exceptUserId = null): bool
    {
        $variants = [$number];
        if (preg_match('/^0([0-9]{9})\z/', $number, $match)) {
            $variants = [...$variants, '+84'.$match[1], '0084'.$match[1], '84'.$match[1]];
        }

        $stored = "REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(number, ' ', ''), '-', ''), '.', ''), '(', ''), ')', '')";
        $placeholders = implode(', ', array_fill(0, count($variants), '?'));
        $query = User::whereRaw("$stored IN ($placeholders)", $variants);
        if ($exceptUserId !== null) {
            $query->whereKeyNot($exceptUserId);
        }

        return $query->exists();
    }

    public static function saveUnique(string $number, callable $save, ?int $exceptUserId = null): mixed
    {
        return Cache::lock('customer-phone:'.hash('sha256', $number), 15)->block(5, function () use ($number, $save, $exceptUserId) {
            if (self::isUsed($number, $exceptUserId)) {
                throw ValidationException::withMessages(['number' => self::IN_USE]);
            }

            return $save();
        });
    }
}
