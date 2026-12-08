<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'delivery_fee', 'cod_enabled', 'vnpay_enabled', 'contact_phone',
        'contact_email', 'contact_address', 'opening_hours',
    ];

    protected $casts = ['cod_enabled' => 'boolean', 'vnpay_enabled' => 'boolean'];

    public static function current(): self
    {
        return static::findOrFail(1);
    }
}
