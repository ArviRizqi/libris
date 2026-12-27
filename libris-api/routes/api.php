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
Route::post('loans', [LoanController::class, 'store'])->middleware('throttle:10,1');
Route::get('loans/{code}', [LoanController::class, 'show'])->middleware('throttle:30,1');
Route::get('loans/{code}/read', ReaderController::class)->middleware('throttle:60,1');
Route::post('loans/lookup', [LoanController::class, 'lookup'])->middleware('throttle:30,1');
Route::post('loans/{code}/return', [LoanController::class, 'returnByCode'])->middleware('throttle:20,1');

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
