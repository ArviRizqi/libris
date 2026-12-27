<?php

namespace App\Http\Controllers;

use App\Http\Resources\LoanResource;
use App\Models\Book;
use App\Models\Loan;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoanController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'book_id' => 'required|integer|exists:books,id',
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255',
        ]);
        $email = Str::lower($data['email']);

        // kunci per email dan per buku supaya batas dan stok tidak bocor saat bersamaan
        $loan = Cache::lock("loan:{$email}", 10)->block(5, fn () => DB::transaction(function () use ($data, $email) {
            $book = Book::lockForUpdate()->findOrFail($data['book_id']);

            if ($book->activeLoans()->count() >= $book->total_copies) {
                throw ValidationException::withMessages(['book_id' => 'Semua eksemplar sedang dipinjam.']);
            }

            $mine = Loan::where('borrower_email', $email)->whereNull('returned_at');

            if ((clone $mine)->where('book_id', $book->id)->exists()) {
                throw ValidationException::withMessages(['book_id' => 'Kamu masih meminjam buku ini.']);
            }
            if ($mine->count() >= config('libris.max_loans')) {
                throw ValidationException::withMessages(['email' => 'Email ini sudah meminjam 3 buku. Kembalikan satu dulu.']);
            }

            $today = Loan::today();

            return Loan::create([
                'code' => 'LB-'.Str::upper(Str::random(8)),
                'book_id' => $book->id,
                'borrower_name' => $data['name'],
                'borrower_email' => $email,
                'loaned_at' => $today,
                'due_at' => Carbon::parse($today)->addDays(config('libris.loan_days'))->toDateString(),
            ]);
        }));

        return (new LoanResource($loan->load('book')))->response()->setStatusCode(201);
    }

    /** Daftar pinjaman untuk kode-kode yang tersimpan di browser pengunjung. */
    public function lookup(Request $request)
    {
        $data = $request->validate(['codes' => 'required|array|min:1|max:30', 'codes.*' => 'string|max:20']);
        $codes = array_map(fn ($code) => Str::upper($code), $data['codes']);

        return LoanResource::collection(Loan::with('book')->whereIn('code', $codes)->latest('id')->get());
    }

    public function returnByCode(string $code)
    {
        return $this->giveBack(Loan::where('code', Str::upper($code))->firstOrFail());
    }

    public function show(string $code)
    {
        return new LoanResource(Loan::with('book')->where('code', Str::upper($code))->firstOrFail());
    }

    public function index(Request $request)
    {
        $status = $request->validate(['status' => 'nullable|in:dipinjam,terlambat,dikembalikan'])['status'] ?? null;
        $today = Loan::today();

        $loans = Loan::with('book')
            ->when($status === 'dikembalikan', fn ($q) => $q->whereNotNull('returned_at'))
            ->when($status === 'dipinjam', fn ($q) => $q->whereNull('returned_at')->whereDate('due_at', '>=', $today))
            ->when($status === 'terlambat', fn ($q) => $q->whereNull('returned_at')->whereDate('due_at', '<', $today))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return LoanResource::collection($loans);
    }

    public function giveBack(Loan $loan)
    {
        abort_if($loan->returned_at !== null, 409, 'Buku ini sudah dikembalikan.');

        $loan->returned_at = Loan::today();
        $loan->fine = $loan->currentFine();
        $loan->save();

        return new LoanResource($loan->load('book'));
    }
}
