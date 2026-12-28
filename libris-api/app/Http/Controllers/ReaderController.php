<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Support\GutenbergText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

class ReaderController extends Controller
{
    public function __invoke(Request $request, Book $book)
    {
        $id = $book->textId();
        abort_unless($id, 422, 'Buku ini belum punya teks digital.');

        $pages = GutenbergText::pages($this->text($id));
        abort_unless($pages, 503, 'Teks buku kosong. Coba lagi nanti.');

        $page = min(max($request->integer('page', 1), 1), count($pages));
        $count = min(max($request->integer('count', 1), 1), 12);
        $leaves = array_slice($pages, $page - 1, $count);

        $chapters = [];
        $titles = [];
        $contents = null;
        foreach ($pages as $index => $paragraphs) {
            if (str_starts_with($paragraphs[0], "\x01")) {
                $title = substr($paragraphs[0], 1);
                // Gutenberg sometimes labels the first entry of a contents list as a heading.
                if (preg_match('/^(table of )?contents[.:]?$/i', $title)) {
                    $contents ??= $index + 1;

                    continue;
                }
                if (preg_match_all('/\b(?:chapter|letter|part|book)\s+(?:[ivxlcdm]+|\d+)\b/i', implode(' ', $paragraphs)) >= 3) {
                    continue;
                }
                $chapters[] = $index + 1;
                $titles[$index + 1] = $title;
            }
        }

        return [
            'chapters' => $chapters,
            'titles' => $titles,
            'contents' => $contents,
            'gutenbergId' => (int) $id,
            'title' => $book->title,
            'author' => $book->author,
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
