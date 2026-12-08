<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Product extends Model
{
    protected $fillable = ['name', 'description', 'price', 'discount_percent', 'category_id', 'is_available', 'image'];

    protected $casts = ['is_available' => 'boolean'];

    public function ingredients(): BelongsToMany
    {
        return $this->belongsToMany(Ingredient::class)->withPivot('position')
            ->orderByPivot('position')->orderBy('ingredients.id');
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }
    public function cart()
    {
        return $this->hasMany(Cart::class);
    }
    public function comment(){
        return $this->hasMany(Comment::class);
    }

}
