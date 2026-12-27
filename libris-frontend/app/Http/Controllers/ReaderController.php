<?php

namespace App\Http\Controllers;

use App\Models\Loan;
use App\Support\GutenbergText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ReaderController extends Controller
{
    public function __invoke(Request $request, string $code)
    {
        $loan = Loan::with('book')->where('code', Str::upper($code))->firstOrFail();

        abort_if($loan->status() === 'dikembalikan', 403, 'Buku ini sudah dikembalikan.');
        abort_if($loan->status() === 'terlambat', 403, 'Masa pinjam sudah habis.');

        $id = $loan->book->gutenberg_id;
        abort_unless($id, 422, 'Buku ini belum punya teks digital.');

        $pages = GutenbergText::pages($this->text($id));
        abort_unless($pages, 503, 'Teks buku kosong. Coba lagi nanti.');

        $page = min(max($request->integer('page', 1), 1), count($pages));
        $count = min(max($request->integer('count', 1), 1), 12);
        $leaves = array_slice($pages, $page - 1, $count);

        return [
            'title' => $loan->book->title,
            'author' => $loan->book->author,
            'dueAt' => $loan->due_at->toDateString(),
            'page' => $page,
            'pages' => count($pages),
            'breaks' => GutenbergText::breaks($pages),
            'paragraphs' => $leaves[0],
            'leaves' => $leaves,
        ];
    }

    /** Diunduh sekali dari Gutenberg, selanjutnya dibaca dari storage. */
    private function text(int $id): string
    {
        $path = "books/{$id}.txt";

        if (Storage::exists($path)) {
            return Storage::get($path);
        }

        try {
            $body = Http::withUserAgent('Libris-portfolio')
                ->timeout(60)
                ->get("https://www.gutenberg.org/cache/epub/{$id}/pg{$id}.txt")
                ->throw()
                ->body();
        } catch (\Exception $e) {
            report($e);
            abort(503, 'Teks belum bisa diambil dari Project Gutenberg. Coba lagi sebentar.');
        }

        Storage::put($path, $body);

        return $body;
    }
}
