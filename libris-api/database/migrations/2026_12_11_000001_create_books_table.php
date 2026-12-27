<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('books', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('gutenberg_id')->nullable()->unique();
            $table->string('title');
            $table->string('author');
            $table->string('category')->index();
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->unsignedInteger('total_copies')->default(1);
            $table->string('cover_url', 500)->nullable();
            $table->string('read_url', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('books');
    }
};
