<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LoanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'book' => ['id' => $this->book->id, 'title' => $this->book->title],
            'name' => $this->borrower_name,
            // email hanya untuk admin
            'email' => $this->when($request->is('api/admin/*'), $this->borrower_email),
            'loanedAt' => $this->loaned_at->toDateString(),
            'dueAt' => $this->due_at->toDateString(),
            'returnedAt' => $this->returned_at?->toDateString(),
            'status' => $this->status(),
            'fine' => $this->returned_at ? $this->fine : $this->currentFine(),
        ];
    }
}
