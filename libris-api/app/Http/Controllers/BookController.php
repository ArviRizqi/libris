<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookResource;
use App\Models\Book;
use Illuminate\Http\Request;

class BookController extends Controller
{
    public function index(Request $request)
    {
        $data = $request->validate([
            'q' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'available' => 'nullable|boolean',
            'per_page' => 'nullable|integer|min:1|max:100',
        ]);

        $books = Book::withActiveCount()
            ->when($data['q'] ?? null, fn ($query, $q) => $query->where(
                fn ($w) => $w->where('title', 'like', "%{$q}%")->orWhere('author', 'like', "%{$q}%")
            ))
            ->when($data['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
            ->when($request->boolean('available'), fn ($query) => $query->whereRaw(
                'total_copies > (select count(*) from loans where loans.book_id = books.id and returned_at is null)'
            ))
            ->orderBy('id')
            ->paginate($data['per_page'] ?? 24)
            ->withQueryString();

        return BookResource::collection($books);
    }

    public function show(Book $book)
    {
        return new BookResource($book->loadCount('activeLoans'));
    }

    public function categories()
    {
        return ['data' => Book::distinct()->orderBy('category')->pluck('category')];
    }

    public function store(Request $request)
    {
        $book = Book::create($request->validate($this->rules('required')));

        return new BookResource($book->loadCount('activeLoans'));
    }

    public function update(Request $request, Book $book)
    {
        $data = $request->validate($this->rules('sometimes'));
        $active = $book->activeLoans()->count();

        abort_if(isset($data['total_copies']) && $data['total_copies'] < $active, 422, "Masih ada {$active} eksemplar yang dipinjam.");

        $book->update($data);

        return new BookResource($book->loadCount('activeLoans'));
    }

    public function destroy(Book $book)
    {
        abort_if($book->loans()->exists(), 409, 'Buku ini punya riwayat peminjaman, jadi tidak bisa dihapus.');

        $book->delete();

        return response()->noContent();
    }

    private function rules(string $presence): array
    {
        return [
            'title' => "{$presence}|string|max:255",
            'author' => "{$presence}|string|max:255",
            'category' => "{$presence}|string|max:255",
            'total_copies' => "{$presence}|integer|min:0|max:1000",
            'description' => 'nullable|string|max:5000',
            'year' => 'nullable|integer|min:0|max:2100',
            'cover_url' => 'nullable|url:http,https|max:500',
            'read_url' => 'nullable|url:http,https|max:500',
        ];
    }
}
