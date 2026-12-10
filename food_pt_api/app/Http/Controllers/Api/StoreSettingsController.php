<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use App\Support\Vnpay;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class StoreSettingsController extends Controller
{
    public function show()
    {
        return $this->settingsResponse(StoreSetting::current());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'delivery_fee' => 'required|integer|min:0|max:1000000',
            'cod_enabled' => 'required|boolean',
            'vnpay_enabled' => 'sometimes|boolean',
            'contact_phone' => 'required|string|max:30|regex:/^[+0-9 ().-]+$/',
            'contact_email' => 'required|email|max:254',
            'contact_address' => 'required|string|max:255',
            'opening_hours' => 'nullable|string|max:255',
        ]);
        if (($data['vnpay_enabled'] ?? false) && !Vnpay::configured()) {
            throw ValidationException::withMessages([
                'vnpay_enabled' => 'Cần cấu hình mã website và khóa bí mật VNPay Sandbox trước khi bật thanh toán.',
            ]);
        }
        $settings = StoreSetting::current();
        $settings->update($data);

        return $this->settingsResponse($settings);
    }

    private function settingsResponse(StoreSetting $settings): array
    {
        $data = $settings->makeHidden('id')->toArray();
        $data['vnpay_enabled'] = $settings->vnpay_enabled && Vnpay::configured();

        return $data;
    }
}
