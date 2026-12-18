<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExamAttempt;
use App\Models\TryoutPackage;
use App\Models\UserAnswer;
use Illuminate\Http\Request;

class ExamController extends Controller
{
    // 1. Ambil daftar paket tryout
    public function packages()
    {
        return response()->json(
            TryoutPackage::where('is_published', true)->withCount('questions')->get()
        );
    }

    // 2. Mulai ujian & ambil daftar soal + hitung sisa waktu server
    public function start(Request $request, $packageId)
    {
        $package = TryoutPackage::with('questions.options')->findOrFail($packageId);
        $userId = $request->user()?->id ?? 1;

        $attempt = ExamAttempt::firstOrCreate(
            ['user_id' => $userId, 'tryout_package_id' => $package->id, 'status' => 'in_progress'],
            ['started_at' => now()]
        );

        // Hitung sisa detik berdasarkan waktu mulai di server
        $totalSeconds = $package->duration_minutes * 60;
        $elapsedSeconds = (int) now()->diffInSeconds($attempt->started_at, true);
        $remainingSeconds = max(0, $totalSeconds - $elapsedSeconds);

        $savedAnswers = UserAnswer::where('exam_attempt_id', $attempt->id)->get()->keyBy('question_id');

        return response()->json([
            'attempt' => $attempt,
            'package' => $package,
            'saved_answers' => $savedAnswers,
            'remaining_seconds' => $remainingSeconds,
        ]);
    }
    // 3. Auto-save jawaban per nomor soal
    public function saveAnswer(Request $request, $attemptId)
    {
        $validated = $request->validate([
            'question_id' => 'required|exists:questions,id',
            'question_option_id' => 'nullable|exists:question_options,id',
            'is_doubtful' => 'boolean',
        ]);

        $answer = UserAnswer::updateOrCreate(
            ['exam_attempt_id' => $attemptId, 'question_id' => $validated['question_id']],
            [
                'question_option_id' => $validated['question_option_id'] ?? null,
                'is_doubtful' => $validated['is_doubtful'] ?? false,
            ]
        );

        return response()->json(['status' => 'saved', 'answer' => $answer]);
    }

    // 4. Selesaikan ujian & hitung skor TWK, TIU, TKP + Passing Grade
    public function finish($attemptId)
    {
        $attempt = ExamAttempt::with(['package', 'answers.question', 'answers.option'])->findOrFail($attemptId);

        $scoreTwk = 0;
        $scoreTiu = 0;
        $scoreTkp = 0;

        foreach ($attempt->answers as $ans) {
            if (!$ans->option) continue;

            $poin = $ans->option->point_weight;
            match ($ans->question->category) {
                'TWK' => $scoreTwk += $poin,
                'TIU' => $scoreTiu += $poin,
                'TKP' => $scoreTkp += $poin,
            };
        }

        $pkg = $attempt->package;
        $isPassed = ($scoreTwk >= $pkg->pg_twk) && ($scoreTiu >= $pkg->pg_tiu) && ($scoreTkp >= $pkg->pg_tkp);

        $attempt->update([
            'finished_at' => now(),
            'status' => 'completed',
            'score_twk' => $scoreTwk,
            'score_tiu' => $scoreTiu,
            'score_tkp' => $scoreTkp,
            'total_score' => $scoreTwk + $scoreTiu + $scoreTkp,
            'is_passed_pg' => $isPassed,
        ]);

        return response()->json($attempt);
    }

    // 5. Ambil Detail Rapor & Pembahasan (termasuk bobot TKP 1-5)
    public function report($attemptId)
    {
        $attempt = ExamAttempt::with([
            'package',
            'answers.option',
            'package.questions.options',
        ])->findOrFail($attemptId);

        // Tampilkan bobot point_weight setelah data diambil
        $attempt->package->questions->each(function ($question) {
            $question->options->each->makeVisible('point_weight');
        });

        $answersMap = $attempt->answers->keyBy('question_id');

        return response()->json([
            'attempt' => $attempt,
            'answers_map' => $answersMap,
        ]);
    }

    // 6. Leaderboard Nasional & Filter Instansi
    public function leaderboard(Request $request)
    {
        $query = ExamAttempt::with('user:id,name,province,target_institution')
            ->where('status', 'completed')
            ->orderByDesc('total_score')
            ->orderBy('finished_at');

        if ($request->filled('package_id') && $request->package_id !== 'all') {
            $query->where('tryout_package_id', $request->package_id);
        }

        if ($request->filled('institution')) {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('target_institution', $request->institution);
            });
        }

        return response()->json($query->take(20)->get());
    }

    //7. Riwayat User
    public function myAttempts(Request $request)
    {
        $attempts = ExamAttempt::with('package:id,title,type,pg_twk,pg_tiu,pg_tkp')
        -> where('user_id',$request -> user()->id)
        ->orderByDesc('created_at')
        ->get();

        return response()->json($attempts);
    }
}
