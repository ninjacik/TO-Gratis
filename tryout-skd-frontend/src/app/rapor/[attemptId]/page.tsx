'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface Option {
  id: number;
  option_label: string;
  option_text: string;
  point_weight: number;
}

interface Question {
  id: number;
  question_number: number;
  category: 'TWK' | 'TIU' | 'TKP';
  topic_label: string;
  question_text: string;
  explanation?: string;
  options: Option[];
}

interface UserAnswer {
  question_id: number;
  question_option_id: number | null;
  is_doubtful: boolean;
}

interface ReportResponse {
  attempt: {
    id: number;
    total_score: number;
    score_twk: number;
    score_tiu: number;
    score_tkp: number;
    is_passed_pg: boolean;
    package: {
      title: string;
      pg_twk: number;
      pg_tiu: number;
      pg_tkp: number;
      questions: Question[];
    };
  };
  answers_map: Record<number, UserAnswer>;
}

const BADGE_POIN_COLOR: Record<number, string> = {
  5: 'bg-emerald-100 text-emerald-800',
  4: 'bg-sky-100 text-sky-800',
  3: 'bg-amber-100 text-amber-800',
  2: 'bg-orange-100 text-orange-800',
  1: 'bg-rose-100 text-rose-800',
  0: 'bg-slate-100 text-slate-600',
};

function ReportContent() {
  const params = useParams();
  const attemptId = Array.isArray(params?.attemptId) ? params.attemptId[0] : params?.attemptId;
  const router = useRouter();

  const [data, setData] = useState<ReportResponse | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'semua' | 'salah' | 'ragu'>('semua');

  useEffect(() => {
    if (!attemptId) return;
    fetchApi(`/attempts/${attemptId}/report`)
      .then((res) => setData(res))
      .catch((err: any) => setError(err.message || 'Gagal memuat rapor dari server'));
  }, [attemptId]);

  if (error) {
    return (
      <main className="min-h-screen w-full bg-[#17407a] p-6 flex items-center justify-center text-[#0c092a]">
        <div className="bg-white rounded-[28px] p-8 max-w-md w-full text-center shadow-lg space-y-4">
          <p className="font-bold text-rose-700">{error}</p>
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

  if (!data) {
    return (
      <main className="min-h-screen w-full bg-[#17407a] p-10 flex items-center justify-center text-white font-medium">
        Memuat rapor hasil SKD...
      </main>
    );
  }

  const { attempt, answers_map } = data;
  const pkg = attempt.package;
  const questions = pkg.questions || [];

  const filteredQuestions = questions.filter((q) => {
    const userAns = answers_map[q.id];
    if (filter === 'ragu') return Boolean(userAns?.is_doubtful);
    if (filter === 'salah') {
      if (q.category === 'TKP') return false;
      const chosenOpt = q.options.find((o) => o.id === userAns?.question_option_id);
      return !chosenOpt || chosenOpt.point_weight < 5;
    }
    return true;
  });

  const subTests = [
    { label: 'TWK', score: attempt.score_twk, pg: pkg.pg_twk, max: 150 },
    { label: 'TIU', score: attempt.score_tiu, pg: pkg.pg_tiu, max: 175 },
    { label: 'TKP', score: attempt.score_tkp, pg: pkg.pg_tkp, max: 225 },
  ];

  return (
    <main className="min-h-screen w-full bg-[#17407a] text-[#0c092a] flex flex-col">
      {/* Header Navy Full-Width */}
      <header className="px-5 md:px-8 py-4 text-white flex items-center justify-between gap-3 shrink-0">
        <button
          onClick={() => router.push('/')}
          aria-label="Kembali ke Beranda"
          className="text-xl font-bold px-2 hover:opacity-80 transition"
        >
          ←
        </button>
        <h1 className="text-lg md:text-xl font-semibold text-center">
          Rapor Hasil &amp; Pembahasan SKD
        </h1>
        <button
          onClick={() => router.push('/peringkat')}
          className="bg-[#ffd45c] hover:bg-amber-300 text-[#0c092a] text-xs font-bold px-4 py-2 rounded-xl transition shrink-0"
        >
          Peringkat →
        </button>
      </header>

      {/* Lembar Putih Utama Full-Width & Full-Height */}
      <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-7 space-y-6 flex-1">
        {/* Ringkasan Skor & Grafik Batang PG */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-[#eaf0f9] rounded-[22px] p-6 text-center flex flex-col justify-center items-center">
            <span
              className={`font-bold text-base ${
                attempt.is_passed_pg ? 'text-[#1f8f5f]' : 'text-[#8f1f3f]'
              }`}
            >
              {attempt.is_passed_pg ? 'LULUS PASSING GRADE' : 'BELUM MEMENUHI PASSING GRADE'}
            </span>

            <div
              className="w-36 h-36 md:w-40 md:h-40 rounded-full my-3 grid place-items-center"
              style={{
                background: `conic-gradient(#17407a ${Math.min(
                  100,
                  (attempt.total_score / 550) * 100
                )}%, #ffffff 0)`,
              }}
            >
              <div className="w-[116px] h-[116px] md:w-[130px] md:h-[130px] rounded-full bg-[#eaf0f9] grid place-content-center">
                <span className="text-3xl md:text-4xl font-extrabold text-[#0c092a]">
                  {attempt.total_score}
                </span>
                <span className="text-xs text-[#6b6887]">dari 550</span>
              </div>
            </div>

            <p className="text-xs text-[#6b6887]">{pkg.title}</p>
          </div>

          <div className="bg-[#17407a] text-white rounded-[22px] p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-bold text-base">Skor per sub-tes</h2>
              <p className="text-xs text-blue-200">Garis kuning = batas passing grade</p>
            </div>
            <div className="flex justify-around items-end mt-4 text-center text-xs md:text-sm">
              {subTests.map((st) => (
                <div key={st.label}>
                  <b>
                    {st.score}/{st.max}
                  </b>
                  <div className="h-32 md:h-36 w-10 bg-[#0f2d59] rounded-lg mx-auto my-2 relative">
                    <div
                      className="absolute left-0 right-0 bottom-0 bg-[#dbe7f7] rounded-lg transition-all"
                      style={{ height: `${Math.min(100, (st.score / st.max) * 100)}%` }}
                    />
                    <div
                      className="absolute -left-1.5 -right-1.5 h-1 bg-[#ffd45c]"
                      style={{ bottom: `${(st.pg / st.max) * 100}%` }}
                    />
                  </div>
                  <b>{st.label}</b>
                  <div className="text-[11px] text-blue-200">PG {st.pg}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#6b6887]">
          Catatan: Memenuhi passing grade belum otomatis lanjut ke tahap SKB karena peserta masih
          akan diperingkat sesuai kuota formasi instansi.
        </p>

        {/* Filter & Pembahasan Detail */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-bold text-lg">Pembahasan &amp; Kunci Jawaban</h2>
            <div className="flex gap-2">
              {(['semua', 'salah', 'ragu'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border-2 capitalize transition ${
                    filter === f
                      ? 'bg-[#17407a] border-[#17407a] text-white'
                      : 'border-[#e6e5ef] text-[#0c092a] hover:bg-[#eaf0f9]'
                  }`}
                >
                  {f === 'ragu' ? 'Ragu-ragu' : f}
                </button>
              ))}
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-[#eaf0f9] p-6 rounded-[20px] text-center text-sm text-[#6b6887]">
              Tidak ada soal pada kategori filter ini.
            </div>
          ) : (
            filteredQuestions.map((q) => {
              const userAns = answers_map[q.id];
              return (
                <div
                  key={q.id}
                  className="border-2 border-[#e6e5ef] rounded-[20px] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs text-[#6b6887] flex-wrap">
                    <span className="font-bold text-[#17407a]">
                      Soal {q.question_number} • {q.category} ({q.topic_label})
                    </span>
                    {userAns?.is_doubtful && (
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-semibold">
                        Ragu-ragu
                      </span>
                    )}
                  </div>

                  <p className="font-semibold text-base leading-relaxed">{q.question_text}</p>

                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isChosen = userAns?.question_option_id === opt.id;
                      const isBest = opt.point_weight === 5;
                      return (
                        <div
                          key={opt.id}
                          className={`p-3 rounded-xl flex items-center justify-between gap-3 text-sm ${
                            isBest
                              ? 'bg-emerald-50 border border-emerald-300'
                              : isChosen
                              ? 'bg-rose-50 border border-rose-300'
                              : 'bg-[#eaf0f9]/60'
                          }`}
                        >
                          <span>
                            <b>{opt.option_label}.</b> {opt.option_text}{' '}
                            {isChosen && (
                              <span className="text-xs font-bold text-[#17407a] ml-1">
                                (Jawabanmu)
                              </span>
                            )}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-bold shrink-0 ${
                              BADGE_POIN_COLOR[opt.point_weight] || BADGE_POIN_COLOR[0]
                            }`}
                          >
                            +{opt.point_weight} Poin
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="bg-[#eaf0f9] p-3.5 rounded-xl text-xs leading-relaxed">
                      <b>Pembahasan:</b> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-[#17407a] p-10 flex items-center justify-center text-white font-medium">
          Memuat rapor hasil SKD...
        </main>
      }
    >
      <ReportContent />
    </Suspense>
  );
}