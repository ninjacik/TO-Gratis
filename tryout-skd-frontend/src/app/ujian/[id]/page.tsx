'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface Option {
  id: number;
  option_label: string;
  option_text: string;
  option_image_url?: string | null;
}

interface Question {
  id: number;
  question_number: number;
  category: 'TWK' | 'TIU' | 'TKP';
  topic_label: string;
  question_text: string;
  image_url?: string | null;
  options: Option[];
}

interface TryoutPackage {
  id: number;
  title: string;
  description?: string;
  duration_minutes: number;
  pg_twk: number;
  pg_tiu: number;
  pg_tkp: number;
  questions: Question[];
}

const formatTime = (totalSeconds: number) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
};

const CATEGORY_NAME: Record<'TWK' | 'TIU' | 'TKP', string> = {
  TWK: 'Tes Wawasan Kebangsaan',
  TIU: 'Tes Intelegensia Umum',
  TKP: 'Tes Karakteristik Pribadi',
};

function CatExamContent() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();

  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [pkg, setPkg] = useState<TryoutPackage | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<
    Record<number, { optionId: number | null; doubtful: boolean }>
  >({});
  const [saving, setSaving] = useState(false);
  const [userName, setUserName] = useState('Peserta');

  // State baru: Timer, Pre-CAT, Filter Palet, Dialog Konfirmasi
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [filterCat, setFilterCat] = useState<'SEMUA' | 'TWK' | 'TIU' | 'TKP'>('SEMUA');
  const [showConfirm, setShowConfirm] = useState(false);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('skd_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        if (parsed?.name) setUserName(parsed.name);
      } catch {
        // abaikan error parse
      }
    }
  }, []);

  // Load sesi ujian & hitung sisa waktu akurat dari started_at
  useEffect(() => {
    if (!id) return;
    fetchApi(`/packages/${id}/start`, { method: 'POST' })
      .then((data) => {
        const attempt = data.attempt;
        const packageData: TryoutPackage = data.package;

        setAttemptId(attempt.id);
        setPkg(packageData);
        setQuestions(packageData.questions || []);

        const mapped: Record<number, { optionId: number | null; doubtful: boolean }> = {};
        Object.values(data.saved_answers || {}).forEach((ans: any) => {
          mapped[ans.question_id] = {
            optionId: ans.question_option_id,
            doubtful: Boolean(ans.is_doubtful),
          };
        });
        setAnswers(mapped);

        // Hitung sisa waktu berdasarkan durasi paket & waktu mulai di server
        const durationSeconds = (packageData.duration_minutes || 100) * 60;
        const startedAtMs = attempt.started_at
          ? new Date(attempt.started_at).getTime()
          : Date.now();
        const elapsedSeconds = Math.floor((Date.now() - startedAtMs) / 1000);
        const remaining = Math.max(0, durationSeconds - Math.max(0, elapsedSeconds));
        setTimeLeft(remaining);
      })
      .catch((err) => console.error('Gagal memulai sesi:', err));
  }, [id]);

  const handleFinish = useCallback(async () => {
    if (!attemptId || finishing) return;
    setFinishing(true);
    try {
      await fetchApi(`/attempts/${attemptId}/finish`, { method: 'POST' });
      router.push(`/rapor/${attemptId}`);
    } catch (err) {
      console.error('Gagal menyelesaikan ujian:', err);
      setFinishing(false);
    }
  }, [attemptId, finishing, router]);

  // Auto-save jawaban ke backend
  const handleSave = useCallback(
    async (questionId: number, optionId: number | null, doubtful: boolean) => {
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
    },
    [attemptId]
  );

  // Timer mundur real-time (berjalan setelah layar Pre-CAT dilewati)
  useEffect(() => {
    if (showIntro || timeLeft === null || finishing) return;

    if (timeLeft <= 0) {
      handleFinish();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);

    return () => clearInterval(timer);
  }, [showIntro, timeLeft, finishing, handleFinish]);

  // Shortcut keyboard: A-E pilih opsi, R ragu-ragu, panah kiri/kanan pindah soal
  useEffect(() => {
    if (showIntro || showConfirm || questions.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      const currentQ = questions[currentIndex];
      if (!currentQ) return;
      const currentAns = answers[currentQ.id] || { optionId: null, doubtful: false };
      const key = e.key.toUpperCase();

      if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
        const opt = currentQ.options.find((o) => o.option_label.toUpperCase() === key);
        if (opt) handleSave(currentQ.id, opt.id, currentAns.doubtful);
      } else if (key === 'R') {
        handleSave(currentQ.id, currentAns.optionId, !currentAns.doubtful);
      } else if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, showConfirm, questions, currentIndex, answers, handleSave]);

  if (!pkg || questions.length === 0 || timeLeft === null) {
    return (
      <main className="min-h-screen w-full bg-[#17407a] p-10 flex items-center justify-center text-white font-medium bg-navy-ornament">
        Menyiapkan lembar ujian CAT...
      </main>
    );
  }

  // Hitung ringkasan progres
  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => answers[q.id]?.optionId && !answers[q.id]?.doubtful).length;
  const doubtfulCount = questions.filter((q) => answers[q.id]?.doubtful).length;
  const unansweredCount = totalQuestions - answeredCount - doubtfulCount;

  // 1. TAMPILAN INSTRUKSI PRE-CAT
  if (showIntro) {
    const hasProgress = answeredCount + doubtfulCount > 0;
    return (
      <main className="min-h-screen w-full bg-[#17407a] text-[#0c092a] flex flex-col bg-navy-ornament">
        <header className="px-5 md:px-8 py-4 text-white flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-xl font-bold px-2 hover:opacity-80 transition"
          >
            ←
          </button>
          <h1 className="text-lg font-semibold">Instruksi Ujian CAT SKD</h1>
          <span className="w-8" />
        </header>

        <div className="bg-white rounded-[28px] m-2 mt-0 p-6 md:p-8 flex-1 flex flex-col gap-6 max-w-4xl w-full self-center shadow-lg">
          <div className="bg-[#eaf0f9] rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-bold bg-[#ffd45c] text-[#3d2c00] px-2.5 py-0.5 rounded-lg">
                PAKET SIMULASI CAT
              </span>
              <h2 className="text-2xl font-bold text-[#0f2d59] mt-2">{pkg.title}</h2>
              <p className="text-xs text-[#6b6887] mt-1">
                Peserta: <b>{userName}</b> • Total <b>{totalQuestions} Soal</b>
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#6b6887]">Sisa Waktu Anda</p>
              <p
                className={`text-3xl font-extrabold font-mono ${
                  timeLeft < 600 ? 'text-[#8f1f3f]' : 'text-[#0f2d59]'
                }`}
              >
                {formatTime(timeLeft)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#e6e5ef] text-left text-[#6b6887]">
                  <th className="py-2.5 pr-4">Sub-tes</th>
                  <th className="py-2.5 px-3 text-center">Aturan Nilai</th>
                  <th className="py-2.5 px-3 text-center">Passing Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e5ef]">
                <tr>
                  <td className="py-3 pr-4">
                    <b>TWK</b> — Tes Wawasan Kebangsaan
                  </td>
                  <td className="py-3 px-3 text-center">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-center font-bold text-[#0f2d59]">{pkg.pg_twk}</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4">
                    <b>TIU</b> — Tes Intelegensia Umum
                  </td>
                  <td className="py-3 px-3 text-center">Benar +5, Salah/Kosong 0</td>
                  <td className="py-3 px-3 text-center font-bold text-[#0f2d59]">{pkg.pg_tiu}</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4">
                    <b>TKP</b> — Tes Karakteristik Pribadi
                  </td>
                  <td className="py-3 px-3 text-center">Bobot 1–5, Kosong 0</td>
                  <td className="py-3 px-3 text-center font-bold text-[#0f2d59]">{pkg.pg_tkp}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="bg-[#eaf0f9] rounded-[18px] p-4 text-xs text-[#0c092a] space-y-1.5 leading-relaxed">
            <p className="font-bold text-[#0f2d59]">Tata Tertib &amp; Shortcut Keyboard:</p>
            <p>• Jawaban tersimpan otomatis ke database setiap kali Anda memilih opsi.</p>
            <p>• Gunakan tombol <b>A–E</b> untuk memilih jawaban, <b>R</b> untuk ragu-ragu, dan panah <b>← / →</b> untuk berpindah soal.</p>
            <p>• Timer akan berubah menjadi <b>merah</b> jika sisa waktu kurang dari 10 menit dan otomatis selesai saat waktu habis.</p>
          </div>

          <div className="mt-auto flex justify-end gap-3 pt-2">
            <button
              onClick={() => router.push('/')}
              className="border-2 border-[#e6e5ef] hover:bg-[#eaf0f9] px-5 py-3 rounded-[16px] text-sm font-semibold transition"
            >
              Kembali
            </button>
            <button
              onClick={() => setShowIntro(false)}
              className="bg-[#17407a] hover:bg-[#0f2d59] text-white px-7 py-3 rounded-[16px] text-sm font-bold transition"
            >
              {hasProgress ? 'Lanjutkan Ujian CAT →' : 'Mulai Ujian CAT Sekarang →'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // 2. TAMPILAN UTAMA UJIAN CAT (FULL-SCREEN)
  const currentQ = questions[currentIndex];
  const currentAns = answers[currentQ.id] || { optionId: null, doubtful: false };
  const isLowTime = timeLeft < 600;

  const filteredPalet = questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => filterCat === 'SEMUA' || q.category === filterCat);

  return (
    <main className="min-h-screen w-full bg-[#17407a] flex flex-col text-[#0c092a] bg-navy-ornament relative">
      {/* Header CAT + Timer */}
      <header className="px-5 md:px-7 py-4 text-white flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <h1 className="font-bold text-base md:text-lg truncate">
            Soal {currentQ.question_number} / {totalQuestions}
          </h1>
          <p className="text-xs text-blue-200 truncate">
            {userName} • {pkg.title}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-block text-xs bg-white/15 px-3 py-1.5 rounded-xl">
            {saving ? 'Menyimpan...' : 'Auto-save aktif ✓'}
          </span>
          <div
            role="timer"
            className={`font-mono font-extrabold text-base md:text-lg px-4 py-1.5 rounded-[14px] transition ${
              isLowTime ? 'bg-[#8f1f3f] text-white animate-pulse' : 'bg-[#0f2d59] text-white'
            }`}
          >
            {formatTime(timeLeft)}
          </div>
        </div>
      </header>

      {/* Area Utama 70:30 Full-Screen */}
      <div className="flex-1 w-full grid lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-2 p-2 pt-0 min-h-0">
        {/* Panel Kiri: Soal & Opsi */}
        <section className="bg-white rounded-[28px] p-5 md:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="bg-[#eaf0f9] text-[#0f2d59] text-xs font-bold px-3.5 py-1.5 rounded-xl">
                {currentQ.category} — {CATEGORY_NAME[currentQ.category]} ({currentQ.topic_label})
              </span>
              <span className="text-xs text-[#6b6887]">
                No. {currentQ.question_number}
              </span>
            </div>

            <p className="text-base md:text-lg leading-relaxed font-medium whitespace-pre-line">
              {currentQ.question_text}
            </p>

            {/* Dukungan Gambar Soal (TIU Figural) */}
            {currentQ.image_url && (
              <div className="bg-[#eaf0f9] border-2 border-dashed border-[#b6c8e4] rounded-2xl p-4 flex justify-center">
                <img
                  src={currentQ.image_url}
                  alt={`Gambar soal nomor ${currentQ.question_number}`}
                  className="max-h-72 object-contain rounded-lg"
                />
              </div>
            )}

            {/* Daftar Opsi A-E */}
            <div className="space-y-2.5">
              {currentQ.options.map((opt) => {
                const isSelected = currentAns.optionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSave(currentQ.id, opt.id, currentAns.doubtful)}
                    className={`w-full text-left p-3.5 md:p-4 rounded-[18px] border-2 flex items-center gap-3 transition ${
                      isSelected
                        ? 'bg-[#17407a] border-[#17407a] text-white'
                        : 'border-[#e6e5ef] hover:border-[#17407a] bg-white'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full grid place-items-center font-bold text-sm shrink-0 ${
                        isSelected
                          ? 'bg-white text-[#0f2d59]'
                          : 'bg-[#eaf0f9] text-[#0f2d59]'
                      }`}
                    >
                      {opt.option_label}
                    </span>
                    <div className="space-y-1.5 min-w-0">
                      <span className="block">{opt.option_text}</span>
                      {opt.option_image_url && (
                        <img
                          src={opt.option_image_url}
                          alt={`Opsi ${opt.option_label}`}
                          className="max-h-24 rounded-md bg-white p-1"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tombol Navigasi Bawah */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-4 border-t border-[#e6e5ef]">
            <button
              disabled={currentIndex <= 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
              className="border-2 border-[#e6e5ef] hover:bg-[#eaf0f9] py-3 rounded-[16px] text-sm font-semibold disabled:opacity-40 transition"
            >
              ← Sebelumnya
            </button>
            <button
              onClick={() =>
                handleSave(currentQ.id, currentAns.optionId, !currentAns.doubtful)
              }
              className="py-3 rounded-[16px] bg-[#ffd45c] hover:bg-amber-300 text-[#0c092a] text-sm font-bold transition"
            >
              {currentAns.doubtful ? 'Hapus Ragu' : 'Ragu-ragu'}
            </button>
            <button
              disabled={currentIndex >= questions.length - 1}
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="col-span-2 sm:col-span-1 py-3 rounded-[16px] bg-[#17407a] hover:bg-[#0f2d59] text-white text-sm font-bold disabled:opacity-40 transition"
            >
              Berikutnya →
            </button>
          </div>
        </section>

        {/* Panel Kanan: Palet Navigasi & Filter */}
        <aside className="bg-white rounded-[28px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Navigasi Soal</h2>
            <span className="text-xs text-[#6b6887]">{totalQuestions} nomor</span>
          </div>

          {/* Ringkasan Status */}
          <div className="grid grid-cols-3 gap-2 text-center bg-[#eaf0f9] rounded-[16px] p-3 text-xs">
            <div>
              <b className="text-base text-[#1f8f5f] block">{answeredCount}</b>
              <span className="text-[#6b6887]">Dijawab</span>
            </div>
            <div>
              <b className="text-base text-amber-700 block">{doubtfulCount}</b>
              <span className="text-[#6b6887]">Ragu</span>
            </div>
            <div>
              <b className="text-base text-[#0f2d59] block">{unansweredCount}</b>
              <span className="text-[#6b6887]">Belum</span>
            </div>
          </div>

          {/* Filter Kategori Palet */}
          <div className="flex flex-wrap gap-1.5">
            {(['SEMUA', 'TWK', 'TIU', 'TKP'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border-2 transition ${
                  filterCat === cat
                    ? 'bg-[#17407a] border-[#17407a] text-white'
                    : 'border-[#e6e5ef] text-[#0c092a] hover:bg-[#eaf0f9]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid Nomor */}
          <div className="grid grid-cols-5 gap-2 overflow-y-auto max-h-[380px] pr-1.5">
            {filteredPalet.map(({ q, idx }) => {
              const ans = answers[q.id];
              let style = 'bg-[#e6e5ef] text-[#0c092a]';
              if (ans?.doubtful) style = 'bg-[#ffd45c] text-[#0c092a] font-bold';
              else if (ans?.optionId) style = 'bg-[#1f8f5f] text-white font-bold';

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-10 rounded-xl text-sm transition ${style} ${
                        idx === currentIndex
                          ? 'border-[3px] border-[#17407a]'
                          : 'border-2 border-transparent'
                    }`}
                >
                  {q.question_number}
                  {ans?.doubtful ? '' : ''}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowConfirm(true)}
            className="mt-auto w-full py-3 rounded-[16px] border-2 border-[#17407a] text-[#0f2d59] hover:bg-[#17407a] hover:text-white font-bold text-sm transition"
          >
            Selesai Ujian
          </button>
        </aside>
      </div>

      {/* Modal Dialog Konfirmasi Selesai Ujian */}
      {showConfirm && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 bg-[#0f2d59]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
        >
          <div className="bg-white rounded-[26px] p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <h3 className="text-lg font-bold text-[#0f2d59]">Akhiri Ujian Sekarang?</h3>
            <p className="text-sm text-[#6b6887]">
              Status pengerjaanmu saat ini:
            </p>
            <div className="grid grid-cols-3 gap-2 bg-[#eaf0f9] rounded-[16px] p-3 text-xs">
              <div>
                <b className="text-base text-[#1f8f5f] block">{answeredCount}</b>
                Dijawab
              </div>
              <div>
                <b className="text-base text-amber-700 block">{doubtfulCount}</b>
                Ragu-ragu
              </div>
              <div>
                <b className="text-base text-[#8f1f3f] block">{unansweredCount}</b>
                Belum
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={finishing}
                className="border-2 border-[#e6e5ef] hover:bg-[#eaf0f9] py-2.5 rounded-[14px] text-sm font-semibold transition"
              >
                Lanjut Ujian
              </button>
              <button
                onClick={handleFinish}
                disabled={finishing}
                className="bg-[#17407a] hover:bg-[#0f2d59] text-white py-2.5 rounded-[14px] text-sm font-bold transition disabled:opacity-50"
              >
                {finishing ? 'Menghitung...' : 'Ya, Selesai'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function CatExamPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-[#17407a] p-10 flex items-center justify-center text-white font-medium">
          Menyiapkan lembar ujian CAT...
        </main>
      }
    >
      <CatExamContent />
    </Suspense>
  );
}