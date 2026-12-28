<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Book extends Model
{
    protected $fillable = ['gutenberg_id', 'title', 'author', 'category', 'description', 'year', 'total_copies', 'cover_url', 'read_url'];

    protected $casts = ['total_copies' => 'integer', 'year' => 'integer', 'gutenberg_id' => 'integer'];

    // Gutenberg assigns separate IDs to audio recordings and printed texts.
    public function textId(): ?int
    {
        return match ($this->gutenberg_id) {
            22789 => null, // Audio only.
            26471 => 1280, 26225 => 18362, 28942 => 3152, 21436 => 16436,
            19839 => 158, 22981 => 1941, 26301 => 1342, 22788 => 18,
            26264 => 122, 19640 => 76, 28794 => 2701, 22964 => 161, 20027 => 2591,
            default => $this->gutenberg_id,
        };
    }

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
