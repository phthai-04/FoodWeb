<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrderEvent extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['action', 'note', 'user_id'];

    public function actor()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
