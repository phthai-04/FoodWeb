<?php

use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('admin:create-owner {email}', function () {
    $email = strtolower(trim($this->argument('email')));
    $password = $this->secret('Mật khẩu quản trị');
    $data = Validator::make(['email' => $email, 'password' => $password], [
        'email' => 'required|email|max:254|unique:users,email',
        'password' => 'required|string|min:12',
    ]);
    if ($data->fails() || strlen((string) $password) > 72) {
        $this->error($data->errors()->first() ?: 'Mật khẩu vượt quá độ dài cho phép.');
        return 1;
    }
    try {
        (new User(['name' => 'Food PT Admin', 'email' => $email, 'password' => $password]))
            ->forceFill(['is_admin' => true, 'admin_role' => 'owner', 'email_verified_at' => now()])->save();
    } catch (UniqueConstraintViolationException) {
        $this->error('Email đã được sử dụng.');
        return 1;
    }
    $this->info('Đã tạo tài khoản quản trị chính.');
    return 0;
})->purpose('Tạo tài khoản quản trị chính Food PT');
