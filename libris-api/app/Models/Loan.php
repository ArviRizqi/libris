<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class Loan extends Model
{
    protected $fillable = ['code', 'book_id', 'borrower_name', 'borrower_email', 'loaned_at', 'due_at', 'returned_at', 'fine'];

    protected $casts = ['loaned_at' => 'date:Y-m-d', 'due_at' => 'date:Y-m-d', 'returned_at' => 'date:Y-m-d', 'fine' => 'integer'];

    public static function today(): string
    {
        return Carbon::today(config('libris.timezone'))->toDateString();
    }

    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /** Denda sampai tanggal kembali, atau sampai hari ini kalau belum dikembalikan. */
    public function currentFine(): int
    {
        $end = $this->returned_at?->toDateString() ?? self::today();
        $late = (int) Carbon::parse($this->due_at->toDateString())->diffInDays(Carbon::parse($end));

        return max(0, $late) * config('libris.fine_per_day');
    }

    public function status(): string
    {
        if ($this->returned_at) {
            return 'dikembalikan';
        }

        return $this->due_at->toDateString() < self::today() ? 'terlambat' : 'dipinjam';
    }
}
