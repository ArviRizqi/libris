<?php

namespace Tests\Feature;

use App\Models\Book;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LibrisTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_has_no_stock_or_loan_requirements(): void
    {
        Book::create(['gutenberg_id' => 345, 'title' => 'Dracula', 'author' => 'Bram Stoker', 'category' => 'Horor', 'total_copies' => 1]);
        $this->getJson('/api/books')->assertOk()->assertJsonPath('data.0.title', 'Dracula')
            ->assertJsonMissingPath('data.0.available')->assertJsonMissingPath('data.0.total');
    }

    public function test_admin_routes_need_login(): void
    {
        $this->getJson('/api/admin/stats')->assertUnauthorized();
        Sanctum::actingAs(User::create(['name' => 'Admin', 'email' => 'x@example.com', 'password' => 'rahasia-sekali']));
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonCount(6, 'monthly');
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
}
