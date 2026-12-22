'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface UserProfile {
  id?: number;
  name?: string;
  email?: string;
  is_premium?: boolean;
}

const FEATURES = [
  {
    name: 'Akses Paket Tryout Gratis',
    free: 'Ya',
    premium: 'Ya',
  },
  {
    name: 'Simulasi CAT 100 Menit & Auto-Save',
    free: 'Ya',
    premium: 'Ya',
  },
  {
    name: 'Peringkat Nasional & Filter Instansi',
    free: 'Ya',
    premium: 'Ya',
  },
  {
    name: 'Akses Semua Paket Tryout Premium & Akbar',
    free: 'Terbatas',
    premium: 'Semua Paket',
  },
  {
    name: 'Pembahasan Lengkap & Kunci Jawaban',
    free: 'Sebagian',
    premium: 'Lengkap',
  },
  {
    name: 'Analisis Bobot Poin TKP (+1 s.d. +5)',
    free: 'Tidak',
    premium: 'Lengkap',
  },
  {
    name: 'Rincian Akurasi per Sub-Materi (TWK/TIU)',
    free: 'Tidak',
    premium: 'Lengkap',
  },
];

export default function PremiumPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('skd_user');
    const token = localStorage.getItem('skd_token');

    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        setUser(null);
      }
    }

    if (token) {
      fetchApi('/me')
        .then((freshUser: UserProfile) => {
          setUser(freshUser);
          localStorage.setItem('skd_user', JSON.stringify(freshUser));
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleUpgradeClick = () => {
    if (!user) {
      router.push('/login');
      return;
    }

    // Sementara mengarahkan ke pesan konfirmasi / WhatsApp admin
    const message = encodeURIComponent(
      `Halo Admin CIKADEMY, saya ${user.name} (${user.email}) ingin upgrade akun ke Premium Tryout SKD.`
    );
    window.open(`https://wa.me/6281234567890?text=${message}`, '_blank', 'noopener,noreferrer');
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
          Paket Premium Pejuang NIP
        </h1>
        <button
          onClick={() => router.push('/ujian')}
          className="bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0"
        >
          Paket Ujian
        </button>
      </header>

      {/* Lembar Putih Utama */}
      <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-7 space-y-6 flex-1">
        {/* Hero Card Status & Penawaran */}
        <section className="bg-[#17407a] text-white rounded-[24px] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 hias-kartu">
          <div className="space-y-2 max-w-xl">
            <span className="inline-block text-[11px] font-bold bg-[#ffd45c] text-[#3d2c00] px-3 py-1 rounded-lg">
              {loading
                ? 'MEMERIKSA STATUS...'
                : user?.is_premium
                ? 'PREMIUM AKTIF'
                : 'PENAWARAN TERBAIK 2026'}
            </span>
            <h2 className="text-2xl md:text-3xl font-bold leading-snug">
              {user?.is_premium
                ? 'Seluruh Fitur Premium Sudah Terbuka!'
                : 'Buka Semua Paket & Pembahasan TKP Lengkap'}
            </h2>
            <p className="text-sm text-blue-100 leading-relaxed">
              {user?.is_premium
                ? 'Terima kasih sudah menjadi member Premium. Kamu bisa mengakses seluruh paket tryout, kunci jawaban, dan analisis bobot poin TKP tanpa batas.'
                : 'Ketahui persis letak kelemahanmu di TWK, TIU, dan distribusi poin TKP (+1 s.d. +5) supaya persiapan SKD lebih terarah.'}
            </p>
          </div>

          {!user?.is_premium && (
            <div className="bg-white text-[#0c092a] rounded-[20px] p-5 w-full md:w-[260px] shrink-0 text-center space-y-3 shadow">
              <p className="text-xs font-semibold text-[#6b6887]">Akses Sekali Bayar</p>
              <div>
                <span className="text-xs line-through text-[#6b6887] block">Rp 99.000</span>
                <b className="text-3xl text-[#17407a]">Rp 49.000</b>
              </div>
              <button
                onClick={handleUpgradeClick}
                className="w-full bg-[#ffd45c] hover:bg-amber-300 text-[#3d2c00] font-bold text-sm py-3 rounded-[14px] transition"
              >
                {user ? 'Upgrade ke Premium →' : 'Masuk untuk Upgrade →'}
              </button>
              <p className="text-[11px] text-[#6b6887]">
                Aktif untuk seluruh musim seleksi SKD 2026
              </p>
            </div>
          )}
        </section>

        {/* Tabel Perbandingan Fitur */}
        <section className="space-y-3">
          <h3 className="font-bold text-lg">Perbandingan Fitur</h3>

          <div className="border-2 border-[#e6e5ef] rounded-[22px] overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[480px]">
              <thead className="bg-[#eaf0f9] text-[#0f2d59]">
                <tr>
                  <th className="py-3.5 px-5 font-bold">Fitur Platform</th>
                  <th className="py-3.5 px-4 font-bold text-center w-[150px]">Peserta Biasa</th>
                  <th className="py-3.5 px-4 font-bold text-center w-[150px] bg-[#17407a] text-white">
                    Premium
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e6e5ef]">
                {FEATURES.map((item) => (
                  <tr key={item.name} className="hover:bg-[#eaf0f9]/30 transition">
                    <td className="py-3.5 px-5 font-medium text-[#0c092a]">{item.name}</td>
                    <td className="py-3.5 px-4 text-center text-xs font-semibold text-[#6b6887]">
                      {item.free}
                    </td>
                    <td className="py-3.5 px-4 text-center text-xs font-bold text-[#1f8f5f] bg-[#eaf0f9]/30">
                      {item.premium}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Info Aktivasi */}
        <section className="bg-[#eaf0f9] rounded-[20px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <b className="text-sm text-[#0f2d59] block">Cara Aktivasi Cepat</b>
            <p className="text-xs text-[#6b6887]">
              Untuk sementara, aktivasi dilakukan via konfirmasi admin. Admin cukup mengubah kolom{' '}
              <b>is_premium</b> menjadi <b>1</b> pada akun peserta di database.
            </p>
          </div>
          <button
            onClick={() => router.push('/ujian')}
            className="bg-[#17407a] hover:bg-[#0f2d59] text-white text-xs font-semibold px-5 py-2.5 rounded-[14px] transition shrink-0"
          >
            Lihat Daftar Paket
          </button>
        </section>
      </div>
    </main>
  );
}