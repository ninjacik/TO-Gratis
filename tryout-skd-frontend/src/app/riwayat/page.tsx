'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface AttemptItem {
  id: number;
  tryout_package_id: number;
  status: 'in_progress' | 'completed';
  started_at: string;
  finished_at: string | null;
  score_twk: number;
  score_tiu: number;
  score_tkp: number;
  total_score: number;
  is_passed_pg: boolean;
  package?: {
    id: number;
    title: string;
    type: string;
    pg_twk: number;
    pg_tiu: number;
    pg_tkp: number;
  };
}

export default function RiwayatPage() {
  const router = useRouter();
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('skd_token');
    if (!token) {
      router.replace('/login');
      return;
    }

    fetchApi('/my-attempts')
      .then((data) => setAttempts(Array.isArray(data) ? data : []))
      .catch((err: any) => setError(err.message || 'Gagal memuat riwayat ujian.'))
      .finally(() => setLoading(false));
  }, [router]);

  const completedAttempts = attempts.filter((a) => a.status === 'completed');
  const highestScore =
    completedAttempts.length > 0
      ? Math.max(...completedAttempts.map((a) => a.total_score))
      : 0;
  const passedCount = completedAttempts.filter((a) => a.is_passed_pg).length;

  const formatDate = (iso: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <main className="min-h-screen w-full bg-[#17407a] text-[#0c092a] flex flex-col bg-navy-ornament">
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
          Riwayat Ujian &amp; Rapor
        </h1>
        <button
          onClick={() => router.push('/peringkat')}
          className="bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0"
        >
          Peringkat
        </button>
      </header>

      {/* Lembar Putih Utama */}
      <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-7 space-y-6 flex-1">
        {/* 3 Kartu Ringkasan Real */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
            <b className="text-2xl text-[#0f2d59] block">{completedAttempts.length}</b>
            <span className="text-xs text-[#6b6887]">Tryout Selesai</span>
          </div>
          <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
            <b className="text-2xl text-[#0f2d59] block">{highestScore}</b>
            <span className="text-xs text-[#6b6887]">Skor Tertinggi</span>
          </div>
          <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
            <b className="text-2xl text-[#1f8f5f] block">{passedCount}</b>
            <span className="text-xs text-[#6b6887]">Lulus PG</span>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 text-rose-700 text-xs font-semibold p-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Daftar Riwayat */}
        <section className="space-y-3">
          <h2 className="font-bold text-lg">Daftar Sesi Ujian</h2>

          {loading ? (
            <div className="bg-[#eaf0f9] rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
              Memuat riwayat ujian...
            </div>
          ) : attempts.length === 0 ? (
            <div className="bg-[#eaf0f9] rounded-[20px] p-8 text-center space-y-3">
              <p className="text-sm text-[#6b6887]">
                Kamu belum pernah mengerjakan paket tryout.
              </p>
              <button
                onClick={() => router.push('/')}
                className="bg-[#17407a] hover:bg-[#0f2d59] text-white text-xs font-semibold px-5 py-2.5 rounded-[14px] transition"
              >
                Pilih Paket Tryout →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {attempts.map((item) => {
                const isDone = item.status === 'completed';
                return (
                  <div
                    key={item.id}
                    className="border-2 border-[#e6e5ef] rounded-[20px] p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <b className="text-sm md:text-base">
                          {item.package?.title || `Paket #${item.tryout_package_id}`}
                        </b>
                        {isDone ? (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              item.is_passed_pg
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {item.is_passed_pg ? 'LULUS PG' : 'BELUM PG'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                            BERLANGSUNG
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#6b6887]">
                        {isDone
                          ? `Selesai: ${formatDate(item.finished_at)}`
                          : `Dimulai: ${formatDate(item.started_at)}`}
                      </p>

                      {isDone && (
                        <p className="text-xs text-[#0f2d59] font-medium pt-0.5">
                          TWK <b>{item.score_twk}</b> • TIU <b>{item.score_tiu}</b> • TKP{' '}
                          <b>{item.score_tkp}</b>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {isDone && (
                        <div className="text-right">
                          <span className="text-[11px] text-[#6b6887] block">Total</span>
                          <b className="text-2xl text-[#17407a]">{item.total_score}</b>
                        </div>
                      )}

                      <button
                        onClick={() =>
                          router.push(
                            isDone
                              ? `/rapor/${item.id}`
                              : `/ujian/${item.tryout_package_id}`
                          )
                        }
                        className="bg-[#17407a] hover:bg-[#0f2d59] text-white text-xs font-semibold px-4 py-2.5 rounded-[14px] transition"
                      >
                        {isDone ? 'Lihat Rapor →' : 'Lanjutkan →'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}