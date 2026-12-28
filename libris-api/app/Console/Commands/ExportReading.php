<?php

namespace App\Console\Commands;

use App\Http\Controllers\ReaderController;
use App\Http\Resources\BookResource;
use App\Models\Book;
use App\Support\GutenbergText;
use Illuminate\Console\Command;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

class ExportReading extends Command
{
    protected $signature = 'books:export';
    protected $description = 'Export public catalog and paginated text for the static reader';

    public function handle(ReaderController $reader): int
    {
        $root = base_path('../libris-frontend/public/reading');
        File::ensureDirectoryExists($root);
        $catalog = [];
        $seen = [];
        $request = Request::create('/');

        foreach (Book::whereNotNull('gutenberg_id')->orderBy('id')->cursor() as $book) {
            $catalog[] = (new BookResource($book))->resolve($request);
            $id = $book->textId();
            if (!$id || isset($seen[$id])) {
                continue;
            }
            $seen[$id] = true;
            $raw = Storage::get("books/$id.txt");
            if (!$raw || !preg_match('/^\*\*\* ?END OF TH/m', $raw, $match, PREG_OFFSET_CAPTURE)) {
                throw new \RuntimeException("Incomplete text: $id");
            }
            $meta = $reader($request, $book);
            unset($meta['paragraphs'], $meta['leaves']);
            $pages = GutenbergText::pages($raw);
            $dir = "$root/$id";
            File::ensureDirectoryExists($dir);
            File::put("$dir/info.json", json_encode($meta, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
            File::put("$dir/license.txt", substr($raw, 0, strpos($raw, '*** START') ?: 1500)
                ."\n\n".substr($raw, $match[0][1]));
            foreach (array_chunk($pages, 256) as $index => $chunk) {
                File::put("$dir/$index.gz", gzencode(json_encode($chunk, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 6));
            }
            unset($pages, $raw, $meta);
        }
        File::put("$root/catalog.json", json_encode($catalog, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
        $this->info(count($catalog).' entries, '.count($seen).' texts');
        return self::SUCCESS;
    }
}
