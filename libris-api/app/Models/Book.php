<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Book extends Model
{
    protected $fillable = ['gutenberg_id', 'title', 'author', 'category', 'description', 'year', 'total_copies', 'cover_url', 'read_url'];

    protected $casts = ['total_copies' => 'integer', 'year' => 'integer', 'gutenberg_id' => 'integer'];

    public function loans(): HasMany
    {
        return $this->hasMany(Loan::class);
    }

    public function activeLoans(): HasMany
    {
        return $this->loans()->whereNull('returned_at');
    }

    public function scopeWithActiveCount(Builder $query): Builder
    {
        return $query->withCount('activeLoans');
    }
}
