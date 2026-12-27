<?php

namespace Tests\Feature;

use App\Models\Book;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ReaderTest extends TestCase
{
    use RefreshDatabase;

    private function borrow(): string
    {
        $book = Book::create(['gutenberg_id' => 345, 'title' => 'Dracula', 'author' => 'Bram Stoker', 'category' => 'Horor', 'total_copies' => 1]);

        return $this->postJson('/api/loans', ['book_id' => $book->id, 'name' => 'Ani', 'email' => 'a@example.com'])->json('data.code');
    }

    public function test_active_loan_can_read_and_text_is_downloaded_once(): void
    {
        Storage::fake();
        Http::fake(['www.gutenberg.org/*' => Http::response("Header\n*** START OF THE PROJECT GUTENBERG EBOOK DRACULA ***\n\nFirst _line_\ncontinues.\n\n*** END OF THE PROJECT GUTENBERG EBOOK DRACULA ***\nLicense")]);
        $code = $this->borrow();

        $this->getJson("/api/loans/{$code}/read")->assertOk()->assertJsonPath('pages', 1)->assertJsonPath('breaks', [1])->assertJsonPath('paragraphs', ["First line\ncontinues."])->assertJsonCount(1, 'leaves');
        $this->getJson("/api/loans/{$code}/read?page=99")->assertJsonPath('page', 1);
        Http::assertSentCount(1);
    }

    public function test_expired_loan_cannot_read(): void
    {
        $code = $this->borrow();
        $this->travel(20)->days();

        $this->getJson("/api/loans/{$code}/read")->assertForbidden();
    }
}
