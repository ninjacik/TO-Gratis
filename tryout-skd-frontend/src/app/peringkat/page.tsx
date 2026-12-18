'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface TryoutPackage {
  id: number;
  title: string;
  type: string;
}

interface LeaderboardRow {
  id: number;
  tryout_package_id: number;
  total_score: number;
  score_twk: number;
  score_tiu: number;
  score_tkp: number;
  is_passed_pg: boolean;
  finished_at?: string;
  user?: {
    id: number;
    name: string;
    province?: string;
    target_institution?: string;
  };
  package?: {
    id: number;
    title: string;
    type: string;
  };
}

interface UserProfile {
  id?: number;
  name?: string;
  province?: string;
  target_institution?: string;
}

const getInitials = (name?: string) => {
  if (!name) return 'P';
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

export default function LeaderboardPage() {
  const router = useRouter();
  const [packages, setPackages] = useState<TryoutPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<string>('all');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterInstansi, setFilterInstansi] = useState<'SEMUA' | 'SAMA'>('SEMUA');
  const [user, setUser] = useState<UserProfile | null>(null);

  // 1. Ambil profil user dari localStorage & daftar paket dari API
  useEffect(() => {
    const saved = localStorage.getItem('skd_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        setUser(null);
      }
    }

    fetchApi('/packages')
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch(() => setPackages([]));
  }, []);

  // 2. Ambil ulang leaderboard setiap filter paket atau instansi berubah
  useEffect(() => {
    const params = new URLSearchParams();

    if (selectedPackage !== 'all') {
      params.set('package_id', selectedPackage);
    }

    if (filterInstansi === 'SAMA' && user?.target_institution) {
      params.set('institution', user.target_institution);
    }

    const queryString = params.toString() ? `?${params.toString()}` : '';

    setLoading(true);
    setError('');
    fetchApi(`/leaderboard${queryString}`)
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch((err: any) => setError(err.message || 'Gagal memuat data peringkat.'))
      .finally(() => setLoading(false));
  }, [selectedPackage, filterInstansi, user?.target_institution]);

  const activePackageTitle =
    selectedPackage === 'all'
      ? 'Semua Paket Ujian'
      : packages.find((p) => String(p.id) === selectedPackage)?.title || 'Paket Terpilih';

  const myIndex = user?.id
    ? rows.findIndex((r) => r.user?.id === user.id)
    : -1;
  const myRow = myIndex >= 0 ? rows[myIndex] : null;
  const myRank = myIndex >= 0 ? myIndex + 1 : null;

  const top10Target = rows.length >= 10 ? rows[9] : rows[rows.length - 1];
  const gapToTop10 =
    myRow && top10Target ? Math.max(0, top10Target.total_score - myRow.total_score) : null;

  const podiumOrder = [
    { row: rows[1], rank: 2, height: 'h-[100px] md:h-[120px]' },
    { row: rows[0], rank: 1, height: 'h-[140px] md:h-[165px]' },
    { row: rows[2], rank: 3, height: 'h-[75px] md:h-[90px]' },
  ];

  const listRows = rows.slice(3);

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
          Peringkat Nasional &amp; Instansi
        </h1>
        <button
          onClick={() => router.push('/')}
          className="bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0"
        >
          Beranda
        </button>
      </header>

      {/* Konten 2 Kolom Full-Height & Full-Width */}
      <div className="flex-1 w-full grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-3 p-2 pt-0 min-h-0">
        {/* Kolom Kiri (Navy): Banner Peringkat Kamu + Podium + Jarak 10 Besar */}
        <div className="flex flex-col justify-between gap-6 px-3 md:px-6 pt-2 pb-4">
          {/* Banner Kuning Peringkat User */}
          <div className="bg-[#ffd45c] text-[#4a2200] rounded-[18px] px-5 py-3.5 text-sm shadow-sm">
            {myRank && myRow ? (
              <>
                <b className="text-base mr-1">#{myRank}</b> Peringkat kamu pada{' '}
                <b>{activePackageTitle}</b> (
                {filterInstansi === 'SAMA' && user?.target_institution
                  ? user.target_institution
                  : 'Nasional'}
                ), skor <b>{myRow.total_score}</b>
              </>
            ) : (
              <>
                <b>Belum masuk peringkat</b> pada <b>{activePackageTitle}</b> — selesaikan
                paket ini untuk melihat posisimu.
              </>
            )}
          </div>

          {/* Podium 3 Besar */}
          <div className="grid grid-cols-3 items-end text-center text-white px-2 md:px-6 text-xs md:text-sm flex-1 content-end">
            {podiumOrder.map(({ row, rank, height }) => (
              <div key={rank} className="flex flex-col items-center">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#dbe7f7] text-[#0f2d59] font-bold grid place-items-center mb-2 text-sm md:text-base shadow">
                  {row ? getInitials(row.user?.name) : '—'}
                </div>
                <p className="truncate max-w-[120px] font-medium">
                  {row ? row.user?.name || `Peserta #${rank}` : 'Kosong'}
                </p>
                <b className="text-sm md:text-base mt-0.5">{row ? row.total_score : '-'}</b>
                <div
                  className={`w-full ${height} bg-[#3d6aa8] rounded-t-2xl mt-2 flex items-center justify-center text-4xl md:text-5xl font-bold`}
                >
                  {rank}
                </div>
              </div>
            ))}
          </div>

          {/* Kartu Jarak ke 10 Besar */}
          <div className="bg-white rounded-[22px] p-5 text-[#0c092a] shadow-sm">
            <b className="text-sm">Jarak ke 10 besar</b>
            {myRow && myRank ? (
              myRank <= 10 ? (
                <>
                  <p className="text-2xl md:text-3xl font-extrabold text-[#1f8f5f] mt-1">
                    Aman di Top 10!
                  </p>
                  <p className="text-xs text-[#6b6887] mt-1">
                    Kamu berada di peringkat #{myRank} dengan total skor {myRow.total_score}.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl md:text-4xl font-extrabold text-[#0f2d59] mt-1">
                    {gapToTop10} poin
                  </p>
                  <p className="text-xs text-[#6b6887] mt-1">
                    Skormu {myRow.total_score}, peringkat 10 skornya{' '}
                    {top10Target?.total_score}.
                  </p>
                </>
              )
            ) : (
              <>
                <p className="text-2xl md:text-3xl font-extrabold text-[#0f2d59] mt-1">— poin</p>
                <p className="text-xs text-[#6b6887] mt-1">
                  Selesaikan ujian CAT agar jarak skormu ke 10 besar dihitung otomatis.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Kolom Kanan (Sheet Biru Muda): Filter Paket & Instansi + Daftar Peringkat #4 dst */}
        <div className="bg-[#eaf0f9] rounded-[28px] p-5 md:p-6 flex flex-col gap-3 min-h-[420px]">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <b className="text-base md:text-lg">Daftar Peringkat</b>
            <div className="flex gap-1.5">
              <button
                onClick={() => setFilterInstansi('SEMUA')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                  filterInstansi === 'SEMUA'
                    ? 'bg-[#17407a] border-[#17407a] text-white'
                    : 'bg-white border-[#e6e5ef] text-[#0c092a] hover:border-[#17407a]'
                }`}
              >
                Semua Nasional
              </button>
              <button
                onClick={() => setFilterInstansi('SAMA')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border-2 transition ${
                  filterInstansi === 'SAMA'
                    ? 'bg-[#17407a] border-[#17407a] text-white'
                    : 'bg-white border-[#e6e5ef] text-[#0c092a] hover:border-[#17407a]'
                }`}
              >
                Instansi Sama
              </button>
            </div>
          </div>

          {/* Dropdown Pilih Paket Ujian */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="filter-paket"
              className="text-xs font-semibold text-[#0f2d59] shrink-0"
            >
              Paket Ujian:
            </label>
            <select
              id="filter-paket"
              value={selectedPackage}
              onChange={(e) => setSelectedPackage(e.target.value)}
              className="flex-1 bg-white border-2 border-[#e6e5ef] focus:border-[#17407a] outline-none rounded-[14px] px-3.5 py-2 text-xs font-semibold text-[#0c092a] transition"
            >
              <option value="all">Semua Paket Ujian</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={String(pkg.id)}>
                  {pkg.title} ({pkg.type})
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-[#6b6887]">
            {activePackageTitle} •{' '}
            {filterInstansi === 'SAMA' && user?.target_institution
              ? `Instansi: ${user.target_institution}`
              : 'Peringkat 4–20 Nasional'}
          </p>

          {error && (
            <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl font-medium">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
              Memuat data peringkat...
            </div>
          ) : rows.length === 0 ? (
            <div className="bg-white rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
              Belum ada peserta yang menyelesaikan tryout pada filter ini.
            </div>
          ) : listRows.length === 0 ? (
            <div className="bg-white rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
              Saat ini seluruh peserta ({rows.length} orang) sudah ditampilkan di podium 3
              besar.
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto flex-1 pr-1">
              {listRows.map((row, idx) => {
                const rank = idx + 4;
                const isMe = user?.id && row.user?.id === user.id;
                return (
                  <div
                    key={row.id}
                    className={`rounded-[20px] p-3.5 md:p-4 flex items-center gap-3 border-2 transition ${
                      isMe
                        ? 'bg-[#dbe7f7] border-[#17407a]'
                        : 'bg-white border-[#e6e5ef]'
                    }`}
                  >
                    <b className="w-7 text-center text-sm text-[#0f2d59]">{rank}</b>
                    <div className="w-10 h-10 rounded-full bg-[#eaf0f9] text-[#0f2d59] font-bold grid place-items-center text-xs shrink-0">
                      {getInitials(row.user?.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm truncate">
                        {row.user?.name || 'Peserta'}{' '}
                        {isMe && (
                          <span className="text-[11px] text-[#17407a] font-semibold">
                            (kamu)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#6b6887] truncate">
                        {row.total_score} poin •{' '}
                        <span
                          className={
                            row.is_passed_pg
                              ? 'text-[#1f8f5f] font-semibold'
                              : 'text-[#8f1f3f] font-semibold'
                          }
                        >
                          {row.is_passed_pg ? 'Lulus PG' : 'Belum PG'}
                        </span>
                        {selectedPackage === 'all' && row.package?.title && (
                          <> • {row.package.title}</>
                        )}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-[#6b6887] shrink-0 hidden sm:block">
                      TWK <b>{row.score_twk}</b>
                      <br />
                      TIU <b>{row.score_tiu}</b> • TKP <b>{row.score_tkp}</b>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}