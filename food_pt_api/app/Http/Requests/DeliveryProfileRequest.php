<?php

namespace App\Http\Requests;

use App\Support\CustomerPhone;
use Illuminate\Foundation\Http\FormRequest;

class DeliveryProfileRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('number'))) {
            $this->merge(['number' => CustomerPhone::normalize($this->input('number'))]);
        }
    }

    public function rules(): array
    {
        return [
            'number' => ['bail', 'required', 'string', 'regex:/^\+?[0-9]{8,15}\z/', function ($attribute, $value, $fail) {
                $user = $this->user();
                if ($user && CustomerPhone::normalize($user->number ?? '') === $value) {
                    return;
                }
                if (CustomerPhone::isUsed($value, $user?->id)) {
                    $fail(CustomerPhone::IN_USE);
                }
            }],
            'address' => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'number.required' => 'Vui lòng nhập số điện thoại liên lạc.',
            'number.regex' => 'Số điện thoại phải có từ 8 đến 15 chữ số.',
            'address.required' => 'Vui lòng nhập địa chỉ giao hàng.',
            'address.max' => 'Địa chỉ giao hàng được nhập tối đa 255 ký tự.',
        ];
    }
}
