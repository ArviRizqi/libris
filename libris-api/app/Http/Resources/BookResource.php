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
            'gutenbergId' => $this->resource->textId() ?? $this->gutenberg_id,
            'audioOnly' => $this->gutenberg_id && !$this->resource->textId(),
            'title' => $this->title,
            'author' => $this->author,
            'category' => $this->category,
            'description' => $this->description,
            'year' => $this->year,
            'coverUrl' => $this->cover_url,
            'readUrl' => $this->read_url,
        ];
    }
}
