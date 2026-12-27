<?php

namespace Database\Seeders;

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('libris.admin_password') ?: Str::password(14, symbols: false);
        $email = config('libris.admin_email');

        User::updateOrCreate(['email' => $email], ['name' => 'Admin', 'password' => $password]);
        $this->command?->info("Admin: {$email} / {$password}");

        foreach (json_decode(file_get_contents(__DIR__.'/books.json'), true) as $book) {
            Book::firstOrCreate(['gutenberg_id' => $book['gutenberg_id']], $book);
        }

        if (Loan::exists()) {
            return;
        }

        // peminjaman contoh supaya dashboard tidak kosong
        $today = Carbon::parse(Loan::today());
        foreach (Book::orderBy('id')->take(12)->get() as $i => $book) {
            $start = $today->copy()->subDays(3 + $i * 6);
            $loan = new Loan([
                'code' => 'LB-CONTOH'.str_pad($i + 1, 2, '0', STR_PAD_LEFT),
                'book_id' => $book->id,
                'borrower_name' => 'Peminjam Contoh '.($i + 1),
                'borrower_email' => 'contoh'.($i + 1).'@example.com',
                'loaned_at' => $start->toDateString(),
                'due_at' => $start->copy()->addDays(14)->toDateString(),
            ]);
            if ($i >= 5) {
                $loan->returned_at = $start->copy()->addDays($i % 3 === 0 ? 17 : 9)->min($today)->toDateString();
                $loan->fine = $loan->currentFine();
            }
            $loan->save();
        }
    }
}
