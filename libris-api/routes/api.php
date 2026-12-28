<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookController;
use App\Http\Controllers\LoanController;
use App\Http\Controllers\ReaderController;
use App\Http\Controllers\StatsController;
use Illuminate\Support\Facades\Route;

Route::get('books', [BookController::class, 'index']);
Route::get('books/{book}', [BookController::class, 'show']);
Route::get('categories', [BookController::class, 'categories']);
Route::get('books/{book}/read', ReaderController::class)->middleware('throttle:120,1');

Route::prefix('admin')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('stats', StatsController::class);
        Route::apiResource('books', BookController::class)->only(['store', 'update', 'destroy']);
        Route::get('loans', [LoanController::class, 'index']);
        Route::post('loans/{loan}/return', [LoanController::class, 'giveBack']);
    });
});
