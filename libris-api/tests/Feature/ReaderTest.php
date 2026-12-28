<?php

namespace Tests\Feature;

use App\Models\Book;
use App\Support\GutenbergText;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReaderTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_read_and_text_is_downloaded_once(): void
    {
        Storage::fake();
        Http::fake(['www.gutenberg.org/*' => Http::response("Header\n*** START OF THE PROJECT GUTENBERG EBOOK DRACULA ***\n\nFirst _line_\ncontinues.\n\n*** END OF THE PROJECT GUTENBERG EBOOK DRACULA ***\nLicense")]);
        $book = Book::create(['gutenberg_id' => 345, 'title' => 'Dracula', 'author' => 'Bram Stoker', 'category' => 'Horor', 'total_copies' => 1]);

        $this->getJson("/api/books/{$book->id}/read")->assertOk()->assertJsonPath('gutenbergId', 345)->assertJsonPath('pages', 1)->assertJsonPath('breaks', [1])->assertJsonPath('paragraphs', ["\x02First line\ncontinues."])->assertJsonCount(1, 'leaves');
        $this->getJson("/api/books/{$book->id}/read?page=99")->assertJsonPath('page', 1);
        Http::assertSentCount(1);
    }

    public function test_contents_entries_do_not_create_duplicate_chapters(): void
    {
        Storage::fake();
        Storage::put('books/84.txt', "CONTENTS\n\nLetter 1\nLetter 2\nChapter 1\nChapter 2\n\nLetter 1\n\nDear friend.\n\nChapter 1\n\nThe journey begins.");
        $book = Book::create(['gutenberg_id' => 84, 'title' => 'Frankenstein', 'author' => 'Mary Shelley', 'category' => 'Horor', 'total_copies' => 1]);

        $this->getJson("/api/books/{$book->id}/read")->assertOk()
            ->assertJsonPath('contents', 1)
            ->assertJsonPath('chapters', [3, 4])
            ->assertJsonPath('titles.3', 'Letter 1')
            ->assertJsonPath('titles.4', 'Chapter 1');
    }

    public function test_separate_contents_lines_stay_together_without_moving_saved_positions(): void
    {
        Storage::fake();
        Storage::put('books/2701.txt', "CONTENTS\n\nCHAPTER 1. Sea.\n\nCHAPTER 2. Ship.\n\nCHAPTER 3. Land.\n\nCHAPTER 1. Sea.\n\nThe sea is calm.\n\nCHAPTER 2. Ship.\n\nA ship appears.");
        $book = Book::create(['gutenberg_id' => 2701, 'title' => 'Sea', 'author' => 'Test', 'category' => 'Novel', 'total_copies' => 1]);

        $this->getJson("/api/books/{$book->id}/read?count=6")->assertOk()
            ->assertJsonPath('chapters', [5, 6])
            ->assertJsonPath('breaks', [1, 5, 6])
            ->assertJsonPath('leaves.2.0', "\x02CHAPTER 2. Ship.")
            ->assertJsonPath('titles.5', 'CHAPTER 1. Sea.');
    }

    public function test_epilogue_and_closing_sections_are_separate_from_the_last_chapter(): void
    {
        Storage::fake();
        Storage::put('books/84.txt', "Chapter 24\n\nThe story ends.\n\nWalton, _in continuation._\n\nA letter.\n\nTHE EPILOGUE.\n\nAnother day.\n\nConclusion\n\nLast words.\n\nTHE END");
        $book = Book::create(['gutenberg_id' => 84, 'title' => 'Frankenstein', 'author' => 'Mary Shelley', 'category' => 'Horor', 'total_copies' => 1]);

        $this->getJson("/api/books/{$book->id}/read?count=5")->assertOk()
            ->assertJsonPath('chapters', [1, 2, 3, 4, 5])
            ->assertJsonPath('titles.2', 'Walton, in continuation.')
            ->assertJsonPath('titles.3', 'THE EPILOGUE.')
            ->assertJsonPath('titles.4', 'Conclusion')
            ->assertJsonPath('titles.5', 'THE END');
    }

    public function test_duplicate_title_is_removed_without_losing_the_dedication(): void
    {
        $pages = GutenbergText::pages("TREASURE ISLAND\n\nby Robert Louis Stevenson\n\nTREASURE ISLAND\n\nTo S.L.O., a friend.\n\nCONTENTS\n\nI. The Captain");
        $this->assertSame(['To S.L.O., a friend.'], $pages[0]);
    }

    public function test_index_stops_before_transcription_notes_and_extracts(): void
    {
        $long = "CHAPTER 2. Of the Less Erroneous Pictures of Whales, and the True\nPictures of Whaling Scenes.";
        $pages = GutenbergText::pages("CONTENTS\n\nCHAPTER 1. Sea.\n\n{$long}\n\nCHAPTER 3. Land.\n\nEpilogue\n\nOriginal Transcriber’s Notes:\n\nAbout this text.\n\nETYMOLOGY.\n\nWords.\n\nEXTRACTS. (Supplied by a Librarian).\n\nA note.\n\nEXTRACTS.\n\nA quotation.\n\nCHAPTER 1. Sea.\n\nThe sea.\n\n{$long}\n\nThe ship.\n\nCHAPTER 3. Land.\n\nThe shore.\n\nEpilogue\n\nGoodbye.");
        $headings = array_filter(array_column($pages, 0), fn ($line) => str_starts_with($line, "\x01"));
        $this->assertSame(['CONTENTS', 'Original Transcriber’s Notes:', 'ETYMOLOGY.', 'EXTRACTS. (Supplied by a Librarian).', 'CHAPTER 1. Sea.', str_replace("\n", ' ', $long), 'CHAPTER 3. Land.', 'Epilogue'], array_values(array_map(fn ($line) => substr($line, 1), $headings)));
    }

    public function test_unknown_book_is_not_readable(): void
    {
        $this->getJson('/api/books/999/read')->assertNotFound();
        $this->postJson('/api/loans')->assertNotFound();
    }
}
