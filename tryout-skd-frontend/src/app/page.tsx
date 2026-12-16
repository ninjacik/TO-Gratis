'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

interface TryoutPackage {
  id: number;
  title: string;
  description: string;
  type: string;
  duration_minutes: number;
  pg_twk: number;
  pg_tiu: number;
  pg_tkp: number;
  questions_count: number;
}

export default function HomePage() {
  const [packages, setPackages] = useState<TryoutPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi('/packages')
      .then((data) => setPackages(data))
      .catch((err) => console.error('Gagal memuat paket:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="bg-[#17407a] text-white rounded-3xl p-8 shadow-lg">
          <span className="bg-amber-400 text-slate-950 text-xs font-bold px-3 py-1 rounded-full">
            SIMULASI CAT BKN 2026
          </span>
          <h1 className="text-3xl font-bold mt-3">Platform Tryout SKD Gratis</h1>
          <p className="text-blue-100 mt-1">
            Terhubung langsung dengan Backend Laravel & Database MySQL.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800">Daftar Paket Tryout Tersedia</h2>

          {loading ? (
            <p className="text-slate-500">Memuat daftar paket dari database...</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#17407a] bg-blue-50 px-2.5 py-1 rounded-lg">
                        Paket {pkg.type}
                      </span>
                      <span className="text-xs text-slate-500">
                        {pkg.questions_count} Soal • {pkg.duration_minutes} Menit
                      </span>
                    </div>
                    <h3 className="text-lg font-bold mt-3">{pkg.title}</h3>
                    <p className="text-sm text-slate-600 mt-1">{pkg.description}</p>
                    <div className="flex gap-3 mt-4 text-xs font-medium text-slate-700 bg-slate-50 p-3 rounded-xl">
                      <span>PG TWK: <b>{pkg.pg_twk}</b></span>
                      <span>•</span>
                      <span>PG TIU: <b>{pkg.pg_tiu}</b></span>
                      <span>•</span>
                      <span>PG TKP: <b>{pkg.pg_tkp}</b></span>
                    </div>
                  </div>

                  <Link
                    href={`/ujian/${pkg.id}`}
                    className="w-full text-center bg-[#17407a] hover:bg-[#0f2d59] text-white font-semibold py-3 rounded-xl transition"
                  >
                    Mulai Ujian CAT Sekarang →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}