<?php

namespace App\Console\Commands;

use App\Models\Book;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class ImportGutendex extends Command
{
    protected $signature = 'libris:import {total=120 : Jumlah buku yang diinginkan di database}';

    protected $description = 'Menambah buku dari Gutendex; bisa dilanjutkan kalau terputus';

    private const NEXT = 'libris.import.next';

    public function handle(): int
    {
        $total = (int) $this->argument('total');
        $url = Cache::get(self::NEXT, 'https://gutendex.com/books?languages=en');

        while ($url && Book::count() < $total) {
            try {
                $data = Http::withUserAgent('Libris-portfolio')
                    ->timeout(120)
                    ->retry(5, 10000)
                    ->get($url)
                    ->throw()
                    ->json();
            } catch (\Exception $e) {
                $this->error('Gutendex tidak merespons: '.$e->getMessage());
                $this->line('Jalankan lagi nanti, akan dilanjutkan dari halaman ini.');

                return self::FAILURE;
            }

            foreach ($data['results'] as $item) {
                if (Book::count() >= $total) {
                    break;
                }
                // buku yang sudah ada tidak ditimpa
                Book::firstOrCreate(['gutenberg_id' => $item['id']], $this->map($item));
            }

            $url = $data['next'];
            // halaman yang belum habis dibaca ulang pada import berikutnya
            if (Book::count() < $total) {
                Cache::forever(self::NEXT, $url);
            }
            $this->info(Book::count().' buku di database');
            sleep(1);
        }

        return self::SUCCESS;
    }

    private function map(array $item): array
    {
        $author = $item['authors'][0]['name'] ?? 'Anonim';
        // "Austen, Jane" menjadi "Jane Austen"
        if (preg_match('/^([^,]+), ([^,]+)$/', $author, $m)) {
            $author = "{$m[2]} {$m[1]}";
        }
        $category = $item['bookshelves'][0] ?? $item['subjects'][0] ?? 'Lainnya';

        return [
            'title' => Str::limit($item['title'], 250),
            'author' => Str::limit($author, 250),
            'category' => Str::limit(Str::after($category, 'Category: '), 250),
            'description' => $item['summaries'][0] ?? null,
            'total_copies' => random_int(1, 5),
            'cover_url' => $item['formats']['image/jpeg'] ?? null,
            'read_url' => "https://www.gutenberg.org/ebooks/{$item['id']}",
        ];
    }
}
