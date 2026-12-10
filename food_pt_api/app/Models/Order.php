<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'user_id', 'product_amount', 'ship_fee', 'ship_address', 'ship_phone',
        'pay_method', 'state', 'pay_code', 'pay_date', 'request_key', 'request_fingerprint',
        'fulfillment_status', 'cancellation_reason', 'kitchen_note',
    ];

    protected $hidden = ['request_key', 'request_fingerprint', 'delivery_user_id', 'delivery_failure_reason', 'vnpay_transaction_date'];

    protected $casts = ['confirmed_at' => 'datetime'];

    public function order_item(){
        return $this->hasMany(OrderItem::class);
    }
    public function user(){
        return $this->belongsTo(User::class);
    }

    public function events()
    {
        return $this->hasMany(OrderEvent::class)->latest('id');
    }

    public function courier()
    {
        return $this->belongsTo(User::class, 'delivery_user_id');
    }
}
