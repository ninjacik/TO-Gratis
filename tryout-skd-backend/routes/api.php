<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ExamController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminQuestionController;

// Endpoint Publik (Bisa diakses tanpa login)
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/packages', [ExamController::class, 'packages']);

// Endpoint Terproteksi (Wajib membawa Token Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::post('/packages/{id}/start', [ExamController::class, 'start']);
    Route::post('/attempts/{attemptId}/answer', [ExamController::class, 'saveAnswer']);
    Route::post('/attempts/{attemptId}/finish', [ExamController::class, 'finish']);
    Route::get('/attempts/{attemptId}/report', [ExamController::class, 'report']);
    Route::get('/leaderboard', [ExamController::class, 'leaderboard']);

    Route::get('/attempts/{attemptId}/report', [ExamController::class, 'report']);
    Route::get('/leaderboard', [ExamController::class, 'leaderboard']);

    // Panel Admin Bank Soal (dilindungi role === 'admin')
    Route::prefix('admin')->group(function () {
        Route::get('/packages', [AdminQuestionController::class, 'packages']);
        Route::get('/packages/{packageId}/questions', [AdminQuestionController::class, 'index']);
        Route::post('/packages/{packageId}/questions', [AdminQuestionController::class, 'store']);
        Route::delete('/questions/{questionId}', [AdminQuestionController::class, 'destroy']);
    });

    Route::get('/my-attempts', [ExamController::class, 'myAttempts']);

});
