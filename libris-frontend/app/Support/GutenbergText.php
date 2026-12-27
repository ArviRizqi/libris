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

        // baris judul/penulis sebelum judul bagian pertama sudah ada di halaman judul Libris
        foreach ($items as $i => $item) {
            if ($item[0] === 'h') {
                $front = array_slice($items, 0, $i);
                if ($i >= 1 && $i <= 3 && array_sum(array_map(fn ($x) => strlen($x[1]), $front)) < 150) {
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
        if (strlen($line) > 60) {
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
        return (bool) preg_match('/^(contents|table of contents|preface|introduction|prologue|epilogue|foreword|afterword|appendix|illustrations|dedication)[.:]?$/i', $line);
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

            // judul di baris pertama, misalnya "CONTENTS" diikuti daftar isi
            if (count($lines) > 1 && self::isHeading($lines[0])) {
                $rest = array_slice($lines, 1);
                $subtitle = count($rest) <= 2 && ! self::isKeyword($lines[0]) && array_reduce($rest, fn ($ok, $l) => $ok && self::isTitleLine($l), true);
                if ($subtitle) {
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

        // "I." lalu "Introduction" di blok berikutnya menjadi satu judul
        $merged = [];
        foreach ($items as $item) {
            $last = count($merged) - 1;
            if ($last >= 0 && $merged[$last][0] === 'h' && ! str_contains($merged[$last][1], "\n")
                && (self::isNumeral($merged[$last][1]) || preg_match('/^(chapter|book|part)\b/i', $merged[$last][1]))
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
