'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

interface OptionInput {
  option_label: 'A' | 'B' | 'C' | 'D' | 'E';
  option_text: string;
  point_weight: number;
}

interface QuestionItem {
  id: number;
  question_number: number;
  category: 'TWK' | 'TIU' | 'TKP';
  topic_label: string;
  question_text: string;
  explanation?: string;
  options: OptionInput[];
}

interface PackageItem {
  id: number;
  title: string;
  type: string;
  questions_count?: number;
}

const LABELS: Array<'A' | 'B' | 'C' | 'D' | 'E'> = ['A', 'B', 'C', 'D', 'E'];

const defaultOptions = (category: 'TWK' | 'TIU' | 'TKP'): OptionInput[] =>
  LABELS.map((label, idx) => ({
    option_label: label,
    option_text: '',
    point_weight: category === 'TKP' ? 5 - idx : idx === 0 ? 5 : 0,
  }));

export default function AdminBankSoalPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Form tambah soal
  const [questionNumber, setQuestionNumber] = useState(1);
  const [category, setCategory] = useState<'TWK' | 'TIU' | 'TKP'>('TWK');
  const [topicLabel, setTopicLabel] = useState('Pilar Negara');
  const [questionText, setQuestionText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [explanation, setExplanation] = useState('');
  const [options, setOptions] = useState<OptionInput[]>(defaultOptions('TWK'));

  useEffect(() => {
    const token = localStorage.getItem('skd_token');
    if (!token) {
      router.replace('/login');
      return;
    }

    fetchApi('/me')
      .then((user) => {
        if (user.role !== 'admin') {
          router.replace('/');
          return;
        }
        setAuthorized(true);
        return fetchApi('/admin/packages');
      })
      .then((pkgs) => {
        if (Array.isArray(pkgs) && pkgs.length > 0) {
          setPackages(pkgs);
          setSelectedPkgId(pkgs[0].id);
        }
      })
      .catch(() => router.replace('/'))
      .finally(() => setLoading(false));
  }, [router]);

  const loadQuestions = async (pkgId: number) => {
    setError('');
    try {
      const data = await fetchApi(`/admin/packages/${pkgId}/questions`);
      const qs: QuestionItem[] = data.questions || [];
      setQuestions(qs);
      const nextNum = qs.length > 0 ? Math.max(...qs.map((q) => q.question_number)) + 1 : 1;
      setQuestionNumber(nextNum);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat daftar soal.');
    }
  };

  useEffect(() => {
    if (authorized && selectedPkgId) {
      loadQuestions(selectedPkgId);
    }
  }, [authorized, selectedPkgId]);

  const handleCategoryChange = (cat: 'TWK' | 'TIU' | 'TKP') => {
    setCategory(cat);
    setOptions((prev) =>
      prev.map((opt, idx) => ({
        ...opt,
        point_weight: cat === 'TKP' ? 5 - idx : idx === 0 ? 5 : 0,
      }))
    );
  };

  const handleCorrectKey = (label: 'A' | 'B' | 'C' | 'D' | 'E') => {
    setOptions((prev) =>
      prev.map((opt) => ({
        ...opt,
        point_weight: opt.option_label === label ? 5 : 0,
      }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkgId) return;

    setSaving(true);
    setMessage('');
    setError('');
    try {
      await fetchApi(`/admin/packages/${selectedPkgId}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          question_number: Number(questionNumber),
          category,
          topic_label: topicLabel,
          question_text: questionText,
          image_url: imageUrl || null,
          explanation: explanation || null,
          options,
        }),
      });
      setMessage(`Soal nomor ${questionNumber} berhasil disimpan!`);
      setQuestionText('');
      setImageUrl('');
      setExplanation('');
      setOptions(defaultOptions(category));
      await loadQuestions(selectedPkgId);
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan soal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!selectedPkgId || !confirm('Yakin hapus soal ini?')) return;
    try {
      await fetchApi(`/admin/questions/${id}`, { method: 'DELETE' });
      await loadQuestions(selectedPkgId);
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus soal.');
    }
  };

  if (loading || !authorized) {
    return (
      <main className="min-h-screen w-full bg-[#17407a] flex items-center justify-center text-white font-medium">
        Memeriksa akses admin...
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-[#17407a] text-[#0c092a] flex flex-col bg-navy-ornament">
      <header className="px-5 md:px-8 py-4 text-white flex items-center justify-between gap-3">
        <button
          onClick={() => router.push('/')}
          className="text-xl font-bold px-2 hover:opacity-80"
        >
          ←
        </button>
        <h1 className="text-lg md:text-xl font-semibold">Panel Admin Bank Soal</h1>
        <span className="bg-[#ffd45c] text-[#3d2c00] text-xs font-bold px-3 py-1.5 rounded-xl">
          ADMIN
        </span>
      </header>

      <div className="bg-white rounded-[28px] m-2 mt-0 p-5 md:p-7 flex-1 grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-6 items-start">
        {/* Form Input Soal Baru */}
        <form
          onSubmit={handleSubmit}
          className="border-2 border-[#e6e5ef] rounded-[22px] p-5 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-bold text-base">Tambah Soal Baru</h2>
            <select
              value={selectedPkgId ?? ''}
              onChange={(e) => setSelectedPkgId(Number(e.target.value))}
              className="border-2 border-[#e6e5ef] rounded-xl px-3 py-1.5 text-xs font-semibold bg-white"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {message && (
            <div className="bg-emerald-50 text-emerald-800 text-xs font-semibold p-3 rounded-xl">
              {message}
            </div>
          )}
          {error && (
            <div className="bg-rose-50 text-rose-700 text-xs font-semibold p-3 rounded-xl">
              {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Nomor</label>
              <input
                type="number"
                min={1}
                required
                value={questionNumber}
                onChange={(e) => setQuestionNumber(Number(e.target.value))}
                className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as 'TWK' | 'TIU' | 'TKP')}
                className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm bg-white"
              >
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Sub-Materi</label>
              <input
                type="text"
                required
                value={topicLabel}
                onChange={(e) => setTopicLabel(e.target.value)}
                placeholder="Nasionalisme"
                className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Pertanyaan</label>
            <textarea
              required
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Tulis naskah soal di sini..."
              className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">URL Gambar (Opsional / TIU Figural)</label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-bold">
              Opsi Jawaban A–E (
              {category === 'TKP' ? 'Atur bobot 1–5 poin' : 'Pilih 1 kunci benar = 5 poin'})
            </label>
            {options.map((opt, idx) => (
              <div key={opt.option_label} className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#eaf0f9] text-[#0f2d59] font-bold text-xs grid place-items-center shrink-0">
                  {opt.option_label}
                </span>
                <input
                  required
                  type="text"
                  value={opt.option_text}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((o, i) => (i === idx ? { ...o, option_text: e.target.value } : o))
                    )
                  }
                  placeholder={`Teks opsi ${opt.option_label}`}
                  className="flex-1 border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
                />
                {category === 'TKP' ? (
                  <select
                    value={opt.point_weight}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) =>
                          i === idx ? { ...o, point_weight: Number(e.target.value) } : o
                        )
                      )
                    }
                    className="border-2 border-[#e6e5ef] rounded-xl px-2 py-2 text-xs font-bold bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((p) => (
                      <option key={p} value={p}>
                        {p} poin
                      </option>
                    ))}
                  </select>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCorrectKey(opt.option_label)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border-2 shrink-0 ${
                      opt.point_weight === 5
                        ? 'bg-[#1f8f5f] border-[#1f8f5f] text-white'
                        : 'border-[#e6e5ef] text-[#6b6887]'
                    }`}
                  >
                    {opt.point_weight === 5 ? 'Benar' : 'Salah'}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Pembahasan</label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Penjelasan kunci jawaban..."
              className="w-full border-2 border-[#e6e5ef] rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <button
            disabled={saving}
            type="submit"
            className="w-full bg-[#17407a] hover:bg-[#0f2d59] text-white font-semibold py-3 rounded-[14px] text-sm transition"
          >
            {saving ? 'Menyimpan...' : 'Simpan Soal ke Database'}
          </button>
        </form>

        {/* Daftar Soal Tersimpan */}
        <div className="bg-[#eaf0f9] rounded-[22px] p-5 space-y-3 max-h-[820px] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Daftar Soal ({questions.length})</h2>
          </div>

          {questions.length === 0 ? (
            <div className="bg-white rounded-[16px] p-6 text-center text-sm text-[#6b6887]">
              Belum ada soal pada paket ini.
            </div>
          ) : (
            questions.map((q) => (
              <div key={q.id} className="bg-white rounded-[18px] p-4 space-y-2 border-2 border-[#e6e5ef]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#17407a]">
                    #{q.question_number} • {q.category} ({q.topic_label})
                  </span>
                  <button
                    onClick={() => handleDelete(q.id)}
                    className="text-rose-700 hover:underline font-semibold"
                  >
                    Hapus
                  </button>
                </div>
                <p className="text-sm font-medium line-clamp-3">{q.question_text}</p>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {q.options.map((o) => (
                    <span
                      key={o.option_label}
                      className={`px-2 py-0.5 rounded-md font-semibold ${
                        o.point_weight === 5
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#eaf0f9] text-[#0f2d59]'
                      }`}
                    >
                      {o.option_label}: {o.point_weight}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}