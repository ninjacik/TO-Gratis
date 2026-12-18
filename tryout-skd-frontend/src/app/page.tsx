'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface TryoutPackage {
  id: number;
  title: string;
  description: string;
  type: 'gratis' | 'akbar' | 'premium';
  duration_minutes: number;
  pg_twk: number;
  pg_tiu: number;
  pg_tkp: number;
  questions_count: number;
}

interface UserProfile {
  id: number;
  name: string;
  email: string;
  province?: string;
  target_institution?: string;
  role?: string;
  is_premium?: boolean;
}

interface LeaderboardRow {
  id: number;
  total_score: number;
  user?: {
    id: number;
    name: string;
    target_institution?: string;
  };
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

export default function HomePage() {
  const router = useRouter();
  const [packages, setPackages] = useState<TryoutPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [filterType, setFilterType] = useState<'semua' | 'gratis' | 'akbar' | 'premium'>('semua');
  const [topRanks, setTopRanks] = useState<LeaderboardRow[]>([]);

  useEffect(() => {
    // 1. Cek localStorage dulu agar UI cepat muncul
    const savedUser = localStorage.getItem('skd_user');
    const token = localStorage.getItem('skd_token');

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('skd_user');
      }
    }

    // 2. Jika ada token Sanctum, validasi & sinkronkan ulang data user dari Laravel (/api/me)
    if (token) {
      fetchApi('/me')
        .then((freshUser: UserProfile) => {
          setUser(freshUser);
          localStorage.setItem('skd_user', JSON.stringify(freshUser));
        })
        .catch(() => {
          // Token expired / tidak valid -> bersihkan agar user bisa login ulang
          localStorage.removeItem('skd_token');
          localStorage.removeItem('skd_user');
          setUser(null);
        })
        .finally(() => setAuthChecked(true));

      // Ambil top 3 leaderboard singkat untuk panel kanan
      fetchApi('/leaderboard')
        .then((rows) => {
          if (Array.isArray(rows)) setTopRanks(rows.slice(0, 3));
        })
        .catch(() => setTopRanks([]));
    } else {
      setAuthChecked(true);
    }

    // 3. Ambil daftar paket tryout publik
    fetchApi('/packages')
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Gagal memuat paket:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    try {
      await fetchApi('/logout', { method: 'POST' });
    } catch {
      // Abaikan error jika token sudah kedaluwarsa
    }
    localStorage.removeItem('skd_token');
    localStorage.removeItem('skd_user');
    setUser(null);
    setTopRanks([]);
  };

  const filteredPackages = packages.filter(
    (pkg) => filterType === 'semua' || pkg.type === filterType
  );

  const featuredPackage = packages[0];

  return (
    <main className="min-h-screen w-full bg-[#17407a] text-[#0c092a] bg-navy-ornament">
      <div className="w-full min-h-screen grid md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* Sidebar Navigasi (Prototype Style) */}
        <aside className="bg-white m-2 md:mr-0 rounded-[22px] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="px-3 pb-3 pt-1">
              <strong className="text-lg text-[#0f2d59] tracking-tight block">
                CIKADEMY
              </strong>
              <span className="text-[11px] text-[#6b6887]">Tryout SKD CPNS 2026</span>
            </div>

            <button
              onClick={() => router.push('/')}
              className="w-full text-left px-4 py-2.5 rounded-[14px] text-sm font-bold bg-[#eaf0f9] text-[#0f2d59]"
            >
              Beranda
            </button>
            <button
              onClick={() =>
                router.push(user ? `/ujian` : '/login')
              }
              className="w-full text-left px-4 py-2.5 rounded-[14px] text-sm text-[#6b6887] hover:bg-[#eaf0f9] hover:text-[#0f2d59] transition"
            >
              Ujian CAT
            </button>
            <button
              onClick={() => router.push('/peringkat')}
              className="w-full text-left px-4 py-2.5 rounded-[14px] text-sm text-[#6b6887] hover:bg-[#eaf0f9] hover:text-[#0f2d59] transition"
            >
              Peringkat
            </button>

            <button 
              onClick={() => router.push('/riwayat')}
              className='w-full text-left px-4 py-2.5 rounded-[14px] text-sm text-[#6b6887] hover:bg-[#eaf0f9] hover:text-[#0f2d59] transition'
            >
              Riwayat Ujian 
            </button>

            {user?.role === 'admin' && (
            <button
              onClick={() => router.push('/admin')}
              className="w-full text-left px-4 py-2.5 rounded-[14px] text-sm font-semibold text-[#0f2d59] bg-[#ffd45c]/30 hover:bg-[#ffd45c]/60 transition"
            >
              Admin Bank Soal
            </button>
            )}

            <div className="h-px bg-[#e6e5ef] my-2 mx-2" />
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2.5 rounded-[14px] text-sm text-rose-700 hover:bg-rose-50 transition font-medium"
              >
                Keluar Akun
              </button>
            ) : (
              <Link
                href="/login"
                className="block w-full text-left px-4 py-2.5 rounded-[14px] text-sm font-semibold text-[#17407a] hover:bg-[#eaf0f9] transition"
              >
                Masuk / Daftar →
              </Link>
            )}
          </div>

          {/* Info Singkat Akun di Bawah Sidebar */}
          <div className="bg-[#eaf0f9] rounded-[16px] p-3 text-xs">
            {!authChecked ? (
              <p className="text-[#6b6887]">Memeriksa sesi login...</p>
            ) : user ? (
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#dbe7f7] text-[#0f2d59] font-bold grid place-items-center shrink-0">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-[#0c092a] truncate">{user.name}</p>
                  <p className="text-[11px] text-[#6b6887] truncate">
                    {user.is_premium ? 'Premium' : 'Peserta Biasa'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-semibold text-[#0f2d59]">Belum Masuk</p>
                <p className="text-[11px] text-[#6b6887]">
                  Login untuk menyimpan progres ujian &amp; peringkat.
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* Konten Utama Kanan */}
        <div className="flex flex-col min-w-0">
          {/* Header Atas Navy */}
          <header className="px-5 md:px-7 pt-5 pb-4 text-white space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-blue-200 truncate">
                  {user
                    ? `TARGET: ${user.target_institution || 'Belum dipilih'}`
                    : 'SIMULASI CAT BKN 2026'}
                </p>
                <h1 className="text-2xl font-bold mt-0.5 truncate">
                  {user ? user.name : 'Platform Tryout SKD Gratis'}
                </h1>
                <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                      user?.is_premium
                        ? 'bg-[#ffd45c] text-[#3d2c00]'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {user
                      ? user.is_premium
                        ? 'PREMIUM AKTIF'
                        : 'PENGGUNA BIASA'
                      : 'MODE TAMU'}
                  </span>
                  {user?.province && (
                    <span className="text-xs text-blue-100">{user.province}</span>
                  )}
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                {user ? (
                  <div className="w-11 h-11 rounded-full bg-[#dbe7f7] text-[#0f2d59] font-bold grid place-items-center text-sm shadow">
                    {getInitials(user.name)}
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="bg-[#ffd45c] hover:bg-amber-300 text-[#0c092a] text-sm font-bold px-5 py-2.5 rounded-[14px] transition"
                  >
                    Masuk / Daftar →
                  </Link>
                )}
              </div>
            </div>

            {/* Hero Banner Biru Terang */}
            {featuredPackage && (
              <div className="bg-[#2d5a99] rounded-[20px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hias-kartu">
                <div>
                  <p className="text-lg font-bold">{featuredPackage.title}</p>
                  <p className="text-xs text-blue-100 mt-0.5">
                    {featuredPackage.questions_count} Soal • {featuredPackage.duration_minutes}{' '}
                    Menit • Standar KepmenPANRB
                  </p>
                </div>
                <button
                  onClick={() =>
                    router.push(user ? `/ujian/${featuredPackage.id}` : '/login')
                  }
                  className="bg-white hover:bg-[#eaf0f9] text-[#0f2d59] font-bold text-sm px-5 py-2.5 rounded-[14px] transition shrink-0"
                >
                  {user ? 'Mulai Ujian CAT →' : 'Masuk untuk Mulai →'}
                </button>
              </div>
            )}
          </header>

          {/* Lembar Putih Utama */}
          <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-6 flex-1">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
              {/* Kolom Kiri: Statistik & Daftar Paket */}
              <div className="space-y-5 min-w-0">
                {/* 3 Kartu Ringkasan */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
                    <b className="text-2xl text-[#0f2d59] block">{packages.length}</b>
                    <span className="text-xs text-[#6b6887]">Paket Tersedia</span>
                  </div>
                  <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
                    <b className="text-2xl text-[#0f2d59] block">100</b>
                    <span className="text-xs text-[#6b6887]">Menit Ujian</span>
                  </div>
                  <div className="border-2 border-[#e6e5ef] rounded-[18px] p-4">
                    <b className="text-2xl text-[#0f2d59] block">550</b>
                    <span className="text-xs text-[#6b6887]">Skor Maks</span>
                  </div>
                </div>

                {/* Filter Paket */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h2 className="text-base font-bold">Paket Tryout SKD</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {(['semua', 'gratis', 'akbar', 'premium'] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setFilterType(t)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border-2 capitalize transition ${
                            filterType === t
                              ? 'bg-[#17407a] border-[#17407a] text-white'
                              : 'border-[#e6e5ef] text-[#0c092a] hover:border-[#17407a]'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {loading ? (
                    <div className="border-2 border-[#e6e5ef] rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
                      Memuat daftar paket dari database...
                    </div>
                  ) : filteredPackages.length === 0 ? (
                    <div className="border-2 border-[#e6e5ef] rounded-[20px] p-6 text-center text-sm text-[#6b6887]">
                      Belum ada paket pada kategori ini.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPackages.map((pkg) => (
                        <div
                          key={pkg.id}
                          className="border-2 border-[#e6e5ef] rounded-[20px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <b className="text-sm">{pkg.title}</b>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                  pkg.type === 'premium'
                                    ? 'bg-[#ffd45c] text-[#3d2c00]'
                                    : 'bg-[#eaf0f9] text-[#17407a]'
                                }`}
                              >
                                {pkg.type}
                              </span>
                            </div>
                            <p className="text-xs text-[#6b6887] mt-1">
                              {pkg.questions_count} soal • {pkg.duration_minutes} menit • PG TWK{' '}
                              {pkg.pg_twk} / TIU {pkg.pg_tiu} / TKP {pkg.pg_tkp}
                            </p>
                          </div>

                          <button
                            onClick={() => router.push(user ? `/ujian/${pkg.id}` : '/login')}
                            className="bg-[#17407a] hover:bg-[#0f2d59] text-white text-xs font-semibold px-4 py-2.5 rounded-[14px] transition shrink-0"
                          >
                            {user ? 'Kerjakan' : 'Masuk Dulu'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Kolom Kanan: Promo & Mini Peringkat */}
              <div className="space-y-4 min-w-0">
                {user?.is_premium ? (
                  <div className="bg-[#0f2d59] text-white rounded-[20px] p-5">
                    <span className="inline-block text-[11px] font-bold bg-[#ffd45c] text-[#3d2c00] px-2.5 py-0.5 rounded-md">
                      PREMIUM AKTIF
                    </span>
                    <p className="text-sm mt-2.5 text-blue-100">
                      Kunci jawaban, pembahasan, dan bobot poin TKP (+1 s.d. +5) sudah terbuka.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0f2d59] text-white rounded-[20px] p-5 space-y-2.5">
                    <span className="inline-block text-[11px] font-bold bg-[#ffd45c] text-[#3d2c00] px-2.5 py-0.5 rounded-md">
                      PASSING GRADE SKD 2026
                    </span>
                    <p className="text-base font-bold leading-snug">
                      Tahu letak salahmu, bukan cuma skormu
                    </p>
                    <p className="text-xs text-blue-100">
                      Selesaikan simulasi CAT untuk melihat grafik perbandingan PG &amp; bobot
                      jawaban TKP secara lengkap.
                    </p>
                  </div>
                )}

                <div className="border-2 border-[#e6e5ef] rounded-[20px] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <b className="text-sm">Peringkat Nasional</b>
                    <span className="text-[11px] text-[#6b6887]">Top 3</span>
                  </div>

                  {!user ? (
                    <p className="text-xs text-[#6b6887]">
                      Masuk akun terlebih dahulu untuk melihat peringkat nasional &amp; filter
                      instansi yang sama.
                    </p>
                  ) : topRanks.length === 0 ? (
                    <p className="text-xs text-[#6b6887]">
                      Belum ada skor tersimpan. Selesaikan tryout pertamamu sekarang!
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {topRanks.map((row, idx) => (
                        <div
                          key={row.id}
                          className={`flex items-center justify-between px-3 py-2 rounded-[12px] text-xs ${
                            row.user?.id === user.id
                              ? 'bg-[#eaf0f9] font-bold text-[#0f2d59]'
                              : 'bg-slate-50'
                          }`}
                        >
                          <span className="truncate">
                            #{idx + 1} &nbsp;{row.user?.name || 'Peserta'}
                          </span>
                          <b className="shrink-0 ml-2">{row.total_score}</b>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => router.push('/peringkat')}
                    className="w-full border-2 border-[#e6e5ef] hover:bg-[#eaf0f9] hover:border-[#dbe7f7] text-[#0c092a] text-xs font-semibold py-2.5 rounded-[14px] transition"
                  >
                  Lihat 10 besar &amp; filter instansi
                  </button>
                  
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}