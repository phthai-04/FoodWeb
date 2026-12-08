<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\Request;

class StoreSettingsController extends Controller
{
    public function show()
    {
        return StoreSetting::current()->makeHidden('id');
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'delivery_fee' => 'required|integer|min:0|max:1000000',
            'cod_enabled' => 'required|boolean',
            'contact_phone' => 'required|string|max:30|regex:/^[+0-9 ().-]+$/',
            'contact_email' => 'required|email|max:254',
            'contact_address' => 'required|string|max:255',
            'opening_hours' => 'nullable|string|max:255',
        ]);
        $settings = StoreSetting::current();
        $settings->update($data);
        return $settings->makeHidden('id');
    }
}
