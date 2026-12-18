<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\TryoutPackage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminQuestionController extends Controller
{
    private function ensureAdmin(Request $request)
    {
        if (!$request->user() || $request->user()->role !== 'admin') {
            abort(403, 'Akses ditolak. Khusus admin.');
        }
    }

    // 1. Ambil semua paket tryout beserta jumlah soalnya
    public function packages(Request $request)
    {
        $this->ensureAdmin($request);

        return response()->json(
            TryoutPackage::withCount('questions')->orderBy('id')->get()
        );
    }

    // 2. Ambil daftar soal dalam 1 paket (beserta point_weight asli)
    public function index(Request $request, $packageId)
    {
        $this->ensureAdmin($request);

        $package = TryoutPackage::with('questions.options')->findOrFail($packageId);
        $package->questions->each(function ($q) {
            $q->options->each->makeVisible('point_weight');
        });

        return response()->json($package);
    }

    // 3. Tambah soal baru (TWK/TIU/TKP) beserta 5 opsi A-E
    public function store(Request $request, $packageId)
    {
        $this->ensureAdmin($request);
        $package = TryoutPackage::findOrFail($packageId);

        $data = $request->validate([
            'question_number' => 'required|integer|min:1|max:200',
            'category' => 'required|in:TWK,TIU,TKP',
            'topic_label' => 'required|string|max:120',
            'question_text' => 'required|string',
            'image_url' => 'nullable|string|max:500',
            'explanation' => 'nullable|string',
            'options' => 'required|array|size:5',
            'options.*.option_label' => 'required|in:A,B,C,D,E',
            'options.*.option_text' => 'required|string',
            'options.*.point_weight' => 'required|integer|min:0|max:5',
        ]);

        $question = DB::transaction(function () use ($package, $data) {
            $q = Question::create([
                'tryout_package_id' => $package->id,
                'question_number' => $data['question_number'],
                'category' => $data['category'],
                'topic_label' => $data['topic_label'],
                'question_text' => $data['question_text'],
                'image_url' => $data['image_url'] ?? null,
                'explanation' => $data['explanation'] ?? null,
            ]);

            $q->options()->createMany($data['options']);
            return $q->load('options');
        });

        $question->options->each->makeVisible('point_weight');

        return response()->json($question, 201);
    }

    // 4. Hapus soal
    public function destroy(Request $request, $questionId)
    {
        $this->ensureAdmin($request);

        $question = Question::findOrFail($questionId);
        $question->delete();

        return response()->json(['message' => 'Soal berhasil dihapus']);
    }
}
