<?php

namespace App\Console\Commands;

use App\Models\Book;
use App\Support\GutenbergText;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\Process;

class DownloadBooks extends Command
{
    protected $signature = 'books:download {--offline : Hanya impor hasil rsync dan periksa teks lokal}';

    protected $description = 'Sinkronkan teks katalog dari mirror Project Gutenberg';

    public function handle(): int
    {
        $disk = Storage::disk('local');
        $stage = 'gutenberg-stage';
        $disk->makeDirectory('books');
        $disk->makeDirectory($stage);
        $ids = Book::whereNotNull('gutenberg_id')->get()->map(fn (Book $book) => $book->textId())->filter()->countBy();
        $pending = [];
        $ready = 0;
        foreach ($ids as $id => $count) {
            $file = "books/$id.txt";
            $source = "$stage/$id/pg$id.txt";
            if ($disk->exists($file) && $this->valid($disk->get($file), $id)) {
                $ready += $count;
            } elseif ($disk->exists($source) && $this->valid($disk->get($source), $id)
                && $disk->move($source, $file)) {
                $ready += $count;
            } else {
                $pending[$id] = $id === 33283 ? '33283/pg33283-images.html' : "$id/pg$id.txt";
            }
        }

        if ($pending && !$this->option('offline')) {
            $command = PHP_OS_FAMILY === 'Windows' ? ['wsl.exe', '-d', 'Ubuntu', '--'] : [];
            $run = function (array $args, ?string $input = null) use ($disk, $stage) {
                $process = new Process($args, $disk->path($stage), null, $input, null);
                $process->run(fn ($type, $line) => $this->output->write($line));
            };
            $sync = [...$command, 'rsync', '-rtz', '--partial-dir=.partial', '--timeout=120'];
            $generated = array_diff_key($pending, [5740 => true]);
            if ($generated) {
                $run([...$sync, '--files-from=-', 'rsync.ibiblio.org::gutenberg-epub/', './'],
                    implode("\n", $generated)."\n");
            }
            if (isset($pending[5740])) {
                $run([...$sync, 'rsync.ibiblio.org::gutenberg/5/7/4/5740/5740-pdf.pdf', './']);
            }
            foreach (array_keys($pending) as $id) {
                if (in_array($id, [5740, 33283], true)) {
                    $run([PHP_OS_FAMILY === 'Windows' ? 'python' : 'python3',
                        __DIR__.'/convert_gutenberg.py', (string) $id]);
                }
                $source = "$stage/$id/pg$id.txt";
                if ($disk->exists($source) && $this->valid($disk->get($source), $id)
                    && $disk->move($source, "books/$id.txt")) {
                    $ready += $ids[$id];
                    unset($pending[$id]);
                }
            }
        }

        $this->info("$ready/{$ids->sum()} entri siap dibaca.");
        if ($pending) {
            $this->error('Belum tersedia atau tidak valid: '.implode(', ', array_keys($pending)));
            return self::FAILURE;
        }

        return self::SUCCESS;
    }

    private function valid(string $raw, int $id): bool
    {
        return mb_check_encoding($raw, 'UTF-8')
            && preg_match("/#{$id}\\b/", substr($raw, 0, 6000))
            && preg_match('/^\*\*\* ?START OF TH/m', $raw)
            && preg_match('/^\*\*\* ?END OF TH/m', $raw)
            && GutenbergText::pages($raw) !== [];
    }
}
