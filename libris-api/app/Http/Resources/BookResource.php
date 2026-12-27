<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BookResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'gutenbergId' => $this->gutenberg_id,
            'title' => $this->title,
            'author' => $this->author,
            'category' => $this->category,
            'description' => $this->description,
            'year' => $this->year,
            'total' => $this->total_copies,
            'available' => max(0, $this->total_copies - (int) $this->active_loans_count),
            'coverUrl' => $this->cover_url,
            'readUrl' => $this->read_url,
        ];
    }
}
