<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Rule;

class RegisterCustomerRequest extends DeliveryProfileRequest
{
    public const EMAIL_RULES = ['required', 'string', 'email:rfc', 'max:254'];

    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        if (is_string($this->input('email'))) {
            $this->merge(['email' => strtolower(trim($this->input('email')))]);
        }
    }

    public function rules(): array
    {
        return parent::rules() + [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['bail', ...self::EMAIL_RULES, Rule::unique('users', 'email')],
            'password' => [
                'bail', 'required', 'string', 'max:72', 'confirmed', Password::min(8),
                function ($attribute, $value, $fail) {
                    if (strlen($value) > 72) {
                        $fail('Mật khẩu vượt quá độ dài cho phép.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return parent::messages() + [
            'email.email' => 'Địa chỉ email không hợp lệ.',
            'email.unique' => 'Địa chỉ email này đã được đăng ký.',
            'password.confirmed' => 'Hai mật khẩu chưa khớp.',
            'password.min' => 'Mật khẩu phải có ít nhất 8 ký tự.',
        ];
    }
}
