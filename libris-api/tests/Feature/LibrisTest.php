<?php

namespace Tests\Feature;

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LibrisTest extends TestCase
{
    use RefreshDatabase;

    private function book(int $copies = 1, string $title = 'Dracula'): Book
    {
        return Book::create(['title' => $title, 'author' => 'Bram Stoker', 'category' => 'Horor', 'total_copies' => $copies]);
    }

    private function borrow(Book $book, string $email = 'a@example.com')
    {
        return $this->postJson('/api/loans', ['book_id' => $book->id, 'name' => 'Ani', 'email' => $email]);
    }

    public function test_borrowing_reduces_stock_and_hides_email(): void
    {
        $book = $this->book();

        $code = $this->borrow($book)->assertCreated()->assertJsonMissingPath('data.email')->json('data.code');

        $this->getJson("/api/books/{$book->id}")->assertJsonPath('data.available', 0);
        $this->getJson("/api/loans/{$code}")->assertOk()->assertJsonPath('data.status', 'dipinjam');
        $this->borrow($book, 'b@example.com')->assertStatus(422);
    }

    public function test_one_email_can_hold_three_books(): void
    {
        foreach (range(1, 3) as $i) {
            $this->borrow($this->book(2, "Buku {$i}"))->assertCreated();
        }

        $this->borrow($this->book(2, 'Buku 4'), 'A@example.com')->assertJsonValidationErrors('email');
    }

    public function test_admin_routes_need_login(): void
    {
        $this->getJson('/api/admin/stats')->assertUnauthorized();
        Sanctum::actingAs(User::create(['name' => 'Admin', 'email' => 'x@example.com', 'password' => 'rahasia-sekali']));
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonCount(6, 'monthly');
    }

    public function test_late_return_is_fined_once(): void
    {
        $this->travelTo('2026-12-01 05:00:00');
        $this->borrow($this->book())->assertCreated();
        $this->travelTo('2026-12-18 05:00:00'); // jatuh tempo 15 Desember
        Sanctum::actingAs(User::create(['name' => 'Admin', 'email' => 'x@example.com', 'password' => 'rahasia-sekali']));
        $id = Loan::first()->id;

        $this->postJson("/api/admin/loans/{$id}/return")->assertOk()->assertJsonPath('data.fine', 3000);
        $this->postJson("/api/admin/loans/{$id}/return")->assertStatus(409);
    }

    public function test_import_adds_books_from_gutendex(): void
    {
        Http::fake(['gutendex.com/*' => Http::response(['next' => null, 'results' => [[
            'id' => 1342, 'title' => 'Pride and Prejudice', 'authors' => [['name' => 'Austen, Jane']],
            'bookshelves' => ['Category: Romance'], 'subjects' => [], 'summaries' => [], 'formats' => [],
        ]]])]);

        $this->artisan('libris:import', ['total' => 1])->assertSuccessful();

        $this->assertDatabaseHas('books', ['author' => 'Jane Austen', 'category' => 'Romance']);
    }

    public function test_lookup_lists_only_requested_codes_without_email(): void
    {
        $first = $this->borrow($this->book(2, 'A'))->json('data.code');
        $this->borrow($this->book(2, 'B'), 'b@example.com')->assertCreated();

        $this->postJson('/api/loans/lookup', ['codes' => [strtolower($first), 'LB-NOPE']])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', $first)
            ->assertJsonMissingPath('data.0.email');
    }

    public function test_borrower_can_return_with_code(): void
    {
        $book = $this->book();
        $code = $this->borrow($book)->json('data.code');

        $this->postJson("/api/loans/{$code}/return")->assertOk()->assertJsonPath('data.status', 'dikembalikan');
        $this->getJson("/api/books/{$book->id}")->assertJsonPath('data.available', 1);
        $this->postJson("/api/loans/{$code}/return")->assertStatus(409);
    }
}
