'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    province: 'Bali',
    target_institution: 'Kementerian Hukum dan HAM (Kemenkumham)',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isRegister ? '/register' : '/login';
      const payload = isRegister
        ? form
        : { email: form.email, password: form.password };

      const res = await fetchApi(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem('skd_token', res.token);
      localStorage.setItem('skd_user', JSON.stringify(res.user));
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Gagal memproses akun');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-slate-900">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-lg space-y-6">
        <div className="text-center">
          <span className="text-xs font-bold bg-blue-50 text-[#17407a] px-3 py-1 rounded-full">
            AKUN PEJUANG NIP 2026
          </span>
          <h1 className="text-2xl font-bold mt-3">
            {isRegister ? 'Daftar Akun Baru' : 'Masuk ke Tryout SKD'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Akun demo: <b>dimas@tryoutskd.test</b> • sandi: <b>password</b>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl text-sm font-semibold">
          <button
            type="button"
            onClick={() => setIsRegister(false)}
            className={`py-2 rounded-lg transition ${!isRegister ? 'bg-white shadow text-[#17407a]' : 'text-slate-500'}`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => setIsRegister(true)}
            className={`py-2 rounded-lg transition ${isRegister ? 'bg-white shadow text-[#17407a]' : 'text-slate-500'}`}
          >
            Daftar Baru
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 text-rose-700 text-xs p-3 rounded-xl font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Made Wijaya"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@email.com"
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Kata Sandi</label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimal 6 karakter"
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Provinsi Domisili</label>
                <select
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                >
                  <option>Bali</option>
                  <option>DKI Jakarta</option>
                  <option>Jawa Barat</option>
                  <option>Jawa Tengah</option>
                  <option>Jawa Timur</option>
                  <option>Sulawesi Selatan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Instansi / Kedinasan</label>
                <select
                  value={form.target_institution}
                  onChange={(e) => setForm({ ...form, target_institution: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white"
                >
                  <option>Kementerian Hukum dan HAM (Kemenkumham)</option>
                  <option>Kejaksaan Agung RI</option>
                  <option>Kementerian Keuangan / PKN STAN</option>
                  <option>Badan Pusat Statistik / Polstat STIS</option>
                  <option>Pemerintah Provinsi / Pemda</option>
                </select>
              </div>
            </>
          )}

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-[#17407a] hover:bg-[#0f2d59] text-white font-semibold py-3 rounded-xl transition"
          >
            {loading ? 'Memproses...' : isRegister ? 'Daftar & Mulai Tryout' : 'Masuk Sekarang'}
          </button>
        </form>
      </div>
    </main>
  );
}