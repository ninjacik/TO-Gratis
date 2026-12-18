'use client';

import { useEffect, useState } from 'react';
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

export default function DaftarPaketUjianPage() {
  const router = useRouter();
  const [packages, setPackages] = useState<TryoutPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState<'semua' | 'gratis' | 'akbar' | 'premium'>('semua');
  const [search, setSearch] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('skd_token');
    setIsLoggedIn(Boolean(token));

    fetchApi('/packages')
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((err: any) => setError(err.message || 'Gagal memuat daftar paket ujian.'))
      .finally(() => setLoading(false));
  }, []);

  const filteredPackages = packages.filter((pkg) => {
    const matchType = filterType === 'semua' || pkg.type === filterType;
    const keyword = search.trim().toLowerCase();
    const matchSearch =
      !keyword ||
      pkg.title.toLowerCase().includes(keyword) ||
      (pkg.description || '').toLowerCase().includes(keyword);

    return matchType && matchSearch;
  });

  const handleMulai = (pkgId: number) => {
    if (!isLoggedIn) {
      router.push('/login');
      return;
    }
    router.push(`/ujian/${pkgId}`);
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
          Daftar Paket Ujian CAT
        </h1>
        <button
          onClick={() => router.push('/riwayat')}
          className="bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0"
        >
          Riwayat
        </button>
      </header>

      {/* Lembar Putih Utama */}
      <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-7 space-y-6 flex-1">
        {/* Bar Pencarian & Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama paket tryout..."
            className="w-full md:max-w-sm border-2 border-[#e6e5ef] focus:border-[#17407a] outline-none rounded-[14px] px-4 py-2.5 text-sm transition"
          />

          <div className="flex flex-wrap gap-2">
            {(['semua', 'gratis', 'akbar', 'premium'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border-2 capitalize transition ${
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

        {error && (
          <div className="bg-rose-50 text-rose-700 text-xs font-semibold p-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Grid Daftar Paket */}
        {loading ? (
          <div className="bg-[#eaf0f9] rounded-[20px] p-8 text-center text-sm text-[#6b6887]">
            Memuat daftar paket ujian...
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="bg-[#eaf0f9] rounded-[20px] p-8 text-center text-sm text-[#6b6887]">
            Tidak ada paket tryout yang cocok dengan pencarian atau filter ini.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="border-2 border-[#e6e5ef] hover:border-[#17407a]/40 rounded-[22px] p-5 flex flex-col justify-between gap-4 bg-white transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg ${
                        pkg.type === 'premium'
                          ? 'bg-[#ffd45c] text-[#3d2c00]'
                          : 'bg-[#eaf0f9] text-[#17407a]'
                      }`}
                    >
                      Paket {pkg.type}
                    </span>
                    <span className="text-xs text-[#6b6887] font-medium">
                      {pkg.questions_count} Soal • {pkg.duration_minutes} Menit
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-[#0c092a]">{pkg.title}</h2>
                    {pkg.description && (
                      <p className="text-xs text-[#6b6887] mt-1 leading-relaxed line-clamp-2">
                        {pkg.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-[#eaf0f9]/70 rounded-[14px] p-2.5 text-xs">
                    <div>
                      <span className="text-[10px] text-[#6b6887] block">PG TWK</span>
                      <b className="text-[#0f2d59]">{pkg.pg_twk}</b>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#6b6887] block">PG TIU</span>
                      <b className="text-[#0f2d59]">{pkg.pg_tiu}</b>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#6b6887] block">PG TKP</span>
                      <b className="text-[#0f2d59]">{pkg.pg_tkp}</b>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleMulai(pkg.id)}
                  className="w-full bg-[#17407a] hover:bg-[#0f2d59] text-white text-sm font-semibold py-3 rounded-[14px] transition"
                >
                  {isLoggedIn ? 'Mulai Ujian CAT →' : 'Masuk untuk Mulai →'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
