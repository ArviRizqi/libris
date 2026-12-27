<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\Loan;
use Illuminate\Support\Carbon;

class StatsController extends Controller
{
    public function __invoke()
    {
        $today = Loan::today();
        $start = Carbon::parse($today)->startOfMonth()->subMonths(5);

        $perMonth = Loan::whereDate('loaned_at', '>=', $start->toDateString())
            ->get(['loaned_at'])
            ->countBy(fn ($loan) => $loan->loaned_at->format('Y-m'));

        return [
            'books' => Book::count(),
            'copies' => (int) Book::sum('total_copies'),
            'active' => Loan::whereNull('returned_at')->count(),
            'late' => Loan::whereNull('returned_at')->whereDate('due_at', '<', $today)->count(),
            'finesCollected' => (int) Loan::whereNotNull('returned_at')->sum('fine'),
            'popular' => Book::withCount('loans')->orderByDesc('loans_count')->limit(5)->get()
                ->map(fn ($b) => ['title' => $b->title, 'loans' => $b->loans_count]),
            'monthly' => collect(range(0, 5))->map(function ($i) use ($start, $perMonth) {
                $month = $start->copy()->addMonths($i)->format('Y-m');

                return ['month' => $month, 'loans' => $perMonth->get($month, 0)];
            }),
        ];
    }
}
