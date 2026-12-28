<?php

namespace App\Support;

class GutenbergText
{
    /** Membuang pembuka dan lisensi Gutenberg, lalu membagi teks menjadi halaman berisi paragraf. */
    public static function pages(string $raw, int $size = 1100): array
    {
        $text = str_replace(["\r\n", "\r"], "\n", preg_replace('/^\x{FEFF}/u', '', $raw) ?? $raw);

        if (preg_match('/^\*\*\* ?START OF TH.*?\*\*\*[ \t]*$/ms', $text, $m, PREG_OFFSET_CAPTURE)) {
            $text = substr($text, $m[0][1] + strlen($m[0][0]));
        }
        if (preg_match('/^\*\*\* ?END OF TH/m', $text, $m, PREG_OFFSET_CAPTURE)) {
            $text = substr($text, 0, $m[0][1]);
        }

        $text = preg_replace('/\[Illustration[^\[\]]*\]/', '', $text);

        $items = self::items($text);
        // Remove only a matching title/byline prefix, never dedications or verse.
        $title = $items[0][1] ?? '';
        if ($title === '/') {
            array_shift($items);
            $title = $items[0][1] ?? '';
        }
        if (($items[0][0] ?? '') !== 'h' && strlen($title) < 120
            && preg_match('/^by(?:\s|$)/i', $items[1][1] ?? '')) {
            $skip = strtolower($items[1][1]) === 'by' ? 3 : 2;
            if (strcasecmp($items[$skip][1] ?? '', $title) === 0) {
                $skip++;
            }
            $items = array_slice($items, $skip);
        }

        // baris judul/penulis sebelum judul bagian pertama sudah ada di halaman judul Libris
        foreach ($items as $i => $item) {
            if ($item[0] === 'h') {
                $front = array_slice($items, 0, $i);
                if (! isset($skip) && $i >= 1 && $i <= 3 && array_sum(array_map(fn ($x) => strlen($x[1]), $front)) < 150) {
                    $items = array_slice($items, $i);
                }
                break;
            }
        }

        $pages = [];
        $page = [];
        $length = 0;

        foreach ($items as [$kind, $body]) {
            // penanda jenis: \x01 judul bab, \x02 baris-baris (puisi, daftar isi), tanpa penanda = paragraf
            $paragraph = ['h' => "\x01", 'l' => "\x02", 'p' => ''][$kind].$body;

            if ($page && ($length + strlen($paragraph) > $size || $kind === 'h')) {
                $pages[] = $page;
                $page = [];
                $length = 0;
            }
            $page[] = $paragraph;
            $length += strlen($paragraph);
        }

        if ($page) {
            $pages[] = $page;
        }

        return self::separateFrontMatter(self::groupContents($pages));
    }

    /** Distinguish index labels from the actual introductory sections that follow. */
    private static function separateFrontMatter(array $pages): array
    {
        $result = [];
        $inNotes = false;
        $extracts = false;
        foreach ($pages as $page) {
            $part = [];
            foreach ($page as $line) {
                $text = ltrim($line, "\x01\x02");
                $heading = false;
                if (preg_match('/^(original )?transcriber[’\x27]s notes?[:.]?$/iu', $text)) {
                    $inNotes = true;
                    $heading = true;
                } elseif ($inNotes && preg_match('/^etymology[.]?$/i', $text)) {
                    $heading = true;
                } elseif ($inNotes && preg_match('/^extracts[.]?(?: \(.*\)[.]?)?$/i', $text)) {
                    if ($extracts) {
                        continue;
                    }
                    $extracts = true;
                    $heading = true;
                } elseif (preg_match('/^chapter \d+\./i', $text)) {
                    $inNotes = false;
                }
                if ($heading) {
                    if ($part) {
                        $result[] = $part;
                        $part = [];
                    }
                    $line = "\x01".$text;
                }
                $part[] = $line;
            }
            if ($part) {
                $result[] = $part;
            }
        }

        return $result;
    }

    /** Keep chunk numbers stable for saved highlights, but don't paginate index entries as chapters. */
    private static function groupContents(array $pages): array
    {
        foreach ($pages as $i => $page) {
            if (! preg_match('/^\x01(?:table of )?contents[.:]?$/i', $page[0])) {
                continue;
            }

            $start = $i + 1;
            $end = $start;
            while (isset($pages[$end]) && str_starts_with($pages[$end][0], "\x01")) {
                $entry = $pages[$end];
                if ($end - $start >= 3 && preg_match('/^\x01(?:the )?epilogue[.]?$/i', $entry[0])
                    && in_array($entry[0], array_column(array_slice($pages, $end + 1), 0), true)) {
                    $end++;
                    break;
                }
                $body = implode(' ', array_slice($entry, 1));
                $list = preg_match('/(?:^|\s|\x02)(?:chapter|letter|part|book)\s+(?:[ivxlcdm]+|\d+)\b/i', $body)
                    || preg_match('/[IVXLCDM]+\.\s+.+?\.\s*\.\s*\./', $body);
                if ($body !== '' && ! $list) {
                    // The last index title can share a chunk with introductory prose.
                    if ($end - $start >= 3 && preg_match('/^\x01chapter\s+(\d+)\b/i', $entry[0], $number)
                        && (int) $number[1] > 1 && preg_match('/^\x01chapter\s+\d+\b/i', $pages[$end - 1][0])) {
                        $end++;
                    }
                    break;
                }
                $end++;
            }

            // A short run of standalone headings may instead be the first book and chapter.
            if ($end - $start < 3 && ! isset($pages[$start][1])) {
                continue;
            }
            for ($j = $start; $j < $end; $j++) {
                $pages[$j][0] = "\x02".substr($pages[$j][0], 1);
            }
        }

        return $pages;
    }

    /**
     * Nomor halaman (potongan) tempat tiap "jendela" tata letak dimulai: awal tiap bab,
     * dan paling jauh tiap 24 potongan bila bukunya tanpa judul bab.
     */
    public static function breaks(array $pages, int $max = 24): array
    {
        $breaks = [1];

        foreach ($pages as $i => $page) {
            $n = $i + 1;
            $last = end($breaks);
            if ($n > 1 && (($page[0][0] ?? '') === "\x01" || $n - $last >= $max)) {
                $breaks[] = $n;
            }
        }

        return $breaks;
    }

    private const WORDS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|final';

    /** Baris yang terlihat seperti judul bagian (CHAPTER I, XII, PREFACE, ...). */
    private static function isHeading(string $line): bool
    {
        if (strlen($line) > 60 && ! preg_match('/^CHAPTER \d+\. .{1,180}$/u', $line)) {
            return false;
        }

        return (bool) (
            preg_match('/^(chapter|book|part|section|canto|act|scene|volume|stave|letter)\s+([ivxlcdm]+|\d+|'.self::WORDS.')\b[.:]?(\s.*)?$/i', $line)
            || self::isNumeral($line)
            || self::isKeyword($line)
        );
    }

    private static function isNumeral(string $line): bool
    {
        return (bool) preg_match('/^([IVXLCDM]{1,7}|\d{1,3})[.:]?$/', $line);
    }

    private static function isKeyword(string $line): bool
    {
        return (bool) preg_match('/^(contents|table of contents|preface|introduction|prologue|(?:the )?epilog(?:ue)?|conclusion|penutup|postscript|closing remarks|the end|finis|foreword|afterword|appendix|illustrations|dedication)[.:]?$/i', $line);
    }

    /** Baris pendek tanpa tanda akhir kalimat, kemungkinan besar sub-judul. */
    private static function isTitleLine(string $line): bool
    {
        return strlen($line) <= 60 && ! preg_match('/[.!?,;:"\x{201D}]$/u', $line);
    }

    /** @return array<int, array{0: string, 1: string}> jenis (h, l, p) dan isi */
    private static function items(string $text): array
    {
        $items = [];

        foreach (preg_split('/\n[ \t]*\n/', $text) as $block) {
            $lines = array_values(array_filter(array_map('trim', explode("\n", $block)), fn ($l) => $l !== ''));
            if (! $lines) {
                continue;
            }

            // A long chapter title may wrap onto a second line in both the index and body.
            if (count($lines) === 2 && preg_match('/^CHAPTER \d+\. .{40,}[^.!?]$/u', $lines[0])
                && strlen($lines[1]) <= 60 && ! self::isHeading($lines[1])) {
                $lines = [implode(' ', $lines)];
            }

            // Some editions italicise only a portion of the final heading.
            if (count($lines) === 1) {
                $heading = str_replace('_', '', $lines[0]);
                if (self::isKeyword($heading) || preg_match('/^Walton, in continuation[.]?$/i', $heading)) {
                    $items[] = ['h', $heading];

                    continue;
                }
            }

            // judul di baris pertama, misalnya "CONTENTS" diikuti daftar isi
            if (count($lines) > 1 && self::isHeading($lines[0])) {
                $rest = array_slice($lines, 1);
                $subtitle = count($rest) <= 2 && ! self::isKeyword($lines[0]) && array_reduce($rest, fn ($ok, $l) => $ok && self::isTitleLine($l), true);
                if ($subtitle || (count($rest) === 1 && self::isNumeral($lines[0]) && preg_match('/^(the )?epilog(ue)?[.]?$/i', $rest[0]))) {
                    $items[] = ['h', implode("\n", $lines)];

                    continue;
                }
                $items[] = ['h', $lines[0]];
                $lines = $rest;
            }

            if (count($lines) === 1 && self::isHeading($lines[0])) {
                $items[] = ['h', $lines[0]];

                continue;
            }

            $short = max(array_map('strlen', $lines)) < 50;
            $body = preg_replace('/_([^_]+)_/', '$1', implode($short ? "\n" : ' ', $lines));
            $items[] = [$short && count($lines) > 1 ? 'l' : 'p', $body];
        }

        // A standalone NOTE just before THE END is the closing note in Dracula.
        foreach ($items as $index => $item) {
            if ($item[1] === 'NOTE' && $index >= count($items) * 0.9) {
                $items[$index][0] = 'h';
            }
        }

        // "I." lalu "Introduction" di blok berikutnya menjadi satu judul
        $merged = [];
        foreach ($items as $item) {
            $last = count($merged) - 1;
            if ($last >= 0 && $merged[$last][0] === 'h' && ! str_contains($merged[$last][1], "\n")
                && (self::isNumeral($merged[$last][1]) || preg_match('/^(chapter|book|part)\b/i', $merged[$last][1]))
                && ! (self::isKeyword($item[1]) && ! self::isNumeral($merged[$last][1]))
                && in_array($item[0], ['p', 'h'], true) && ! str_contains($item[1], "\n") && self::isTitleLine($item[1])
                && ! (self::isNumeral($item[1]) || preg_match('/^(chapter|book|part)\\b/i', $item[1]))) {
                $merged[$last][1] .= "\n".$item[1];

                continue;
            }
            $merged[] = $item;
        }

        return $merged;
    }
}
