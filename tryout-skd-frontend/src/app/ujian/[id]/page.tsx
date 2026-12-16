'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface Option {
  id: number;
  option_label: string;
  option_text: string;
}

interface Question {
  id: number;
  question_number: number;
  category: 'TWK' | 'TIU' | 'TKP';
  topic_label: string;
  question_text: string;
  options: Option[];
}

function formatTimer(seconds: number) {
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function CatExamContent() {
  const { id } = useParams();
  const router = useRouter();

  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [pkgTitle, setPkgTitle] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, { optionId: number | null; doubtful: boolean }>>({});
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const handleFinish = useCallback(async () => {
    if (!attemptId) return;
    const rapor = await fetchApi(`/attempts/${attemptId}/finish`, { method: 'POST' });
    setResult(rapor);
  }, [attemptId]);

  useEffect(() => {
    if (!id) return;
    fetchApi(`/packages/${id}/start`, { method: 'POST' })
      .then((data) => {
        setAttemptId(data.attempt.id);
        setPkgTitle(data.package.title);
        setQuestions(data.package.questions);
        setSecondsLeft(data.remaining_seconds ?? 6000);

        const mapped: Record<number, { optionId: number | null; doubtful: boolean }> = {};
        Object.values(data.saved_answers || {}).forEach((ans: any) => {
          mapped[ans.question_id] = {
            optionId: ans.question_option_id,
            doubtful: Boolean(ans.is_doubtful),
          };
        });
        setAnswers(mapped);
      })
      .catch((err) => console.error('Gagal memulai sesi:', err));
  }, [id]);

  // Countdown Timer 1 detik + Auto-Submit saat 00:00:00
  useEffect(() => {
    if (secondsLeft === null || result) return;
    if (secondsLeft <= 0) {
      handleFinish();
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, result, handleFinish]);

  const handleSave = async (questionId: number, optionId: number | null, doubtful: boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { optionId, doubtful } }));
    if (!attemptId) return;

    setSaving(true);
    try {
      await fetchApi(`/attempts/${attemptId}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          question_id: questionId,
          question_option_id: optionId,
          is_doubtful: doubtful,
        }),
      });
    } finally {
      setSaving(false);
    }
  };

  if (result) {
    return (
      <main className="min-h-screen bg-slate-100 p-6 flex items-center justify-center text-slate-900">
        <div className="max-w-xl w-full bg-white rounded-3xl p-8 shadow-lg space-y-6 text-center">
          <span
            className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold ${
              result.is_passed_pg ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {result.is_passed_pg ? 'LULUS PASSING GRADE' : 'BELUM MEMENUHI PASSING GRADE'}
          </span>
          <div>
            <p className="text-sm text-slate-500">Total Skor SKD Anda</p>
            <p className="text-5xl font-extrabold text-[#17407a] mt-1">{result.total_score}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 p-4 rounded-2xl">
              <p className="text-xs text-slate-500">TWK (PG 65)</p>
              <p className="text-2xl font-bold mt-1">{result.score_twk}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl">
              <p className="text-xs text-slate-500">TIU (PG 80)</p>
              <p className="text-2xl font-bold mt-1">{result.score_tiu}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl">
              <p className="text-xs text-slate-500">TKP (PG 166)</p>
              <p className="text-2xl font-bold mt-1">{result.score_tkp}</p>
            </div>
          </div>
          <button
            onClick={() => router.push('/')}
            className="w-full bg-[#17407a] text-white font-semibold py-3 rounded-xl"
          >
            Kembali ke Beranda
          </button>
        </div>
      </main>
    );
  }

  const currentQ = questions[currentIndex];
  if (!currentQ) return <div className="p-10 text-center">Menyiapkan lembar ujian CAT...</div>;

  const currentAns = answers[currentQ.id] || { optionId: null, doubtful: false };
  const isCriticalTime = secondsLeft !== null && secondsLeft < 600;

  return (
    <main className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      <header className="bg-[#17407a] text-white px-6 py-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-lg">{pkgTitle}</h1>
          <p className="text-xs text-blue-200">
            Soal No. {currentQ.question_number} • Kategori {currentQ.category} ({currentQ.topic_label})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs bg-white/15 px-3 py-1.5 rounded-lg hidden sm:inline">
            {saving ? 'Menyimpan...' : 'Tersimpan ke MySQL ✓'}
          </span>
          <div
            className={`font-mono font-bold text-lg px-4 py-1.5 rounded-xl tracking-wider ${
              isCriticalTime ? 'bg-rose-600 animate-pulse' : 'bg-[#0f2d59]'
            }`}
          >
            {secondsLeft !== null ? formatTimer(secondsLeft) : '01:40:00'}
          </div>
        </div>
      </header>

      <div className="max-w-6xl w-full mx-auto p-6 grid md:grid-cols-12 gap-6 flex-1">
        <section className="md:col-span-8 bg-white rounded-3xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <p className="text-lg leading-relaxed font-medium">{currentQ.question_text}</p>

            <div className="space-y-3">
              {currentQ.options.map((opt) => {
                const isSelected = currentAns.optionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSave(currentQ.id, opt.id, currentAns.doubtful)}
                    className={`w-full text-left p-4 rounded-2xl border-2 flex items-center gap-3 transition ${
                      isSelected
                        ? 'bg-[#17407a] border-[#17407a] text-white'
                        : 'border-slate-200 hover:border-[#17407a]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full grid place-items-center font-bold text-sm shrink-0 ${
                        isSelected ? 'bg-white text-[#17407a]' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.option_label}
                    </span>
                    <span>{opt.option_text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => handleSave(currentQ.id, currentAns.optionId, !currentAns.doubtful)}
              className="px-4 py-2.5 rounded-xl bg-amber-300 text-slate-950 font-semibold text-sm"
            >
              {currentAns.doubtful ? 'Hapus Tanda Ragu' : 'Tandai Ragu-ragu'}
            </button>
            <button
              disabled={currentIndex >= questions.length - 1}
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="ml-auto px-6 py-2.5 rounded-xl bg-[#17407a] text-white font-semibold text-sm disabled:opacity-40"
            >
              Soal Berikutnya →
            </button>
          </div>
        </section>

        <aside className="md:col-span-4 bg-white rounded-3xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-bold text-base mb-3">Navigasi Nomor Soal</h2>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                let bg = 'bg-slate-100 text-slate-700';
                if (ans?.doubtful) bg = 'bg-amber-300 text-slate-950 font-bold';
                else if (ans?.optionId) bg = 'bg-emerald-600 text-white font-bold';

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-xl text-sm ${bg} ${
                      idx === currentIndex ? 'ring-2 ring-[#17407a] ring-offset-2' : ''
                    }`}
                  >
                    {q.question_number}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleFinish}
            className="w-full py-3 rounded-xl border-2 border-[#17407a] text-[#17407a] hover:bg-[#17407a] hover:text-white font-bold transition"
          >
            Selesai & Hitung Skor
          </button>
        </aside>
      </div>
    </main>
  );
}

export default function CatExamPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Memuat ruang ujian CAT...</div>}>
      <CatExamContent />
    </Suspense>
  );
}