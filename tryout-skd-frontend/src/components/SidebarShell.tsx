'use client';

import React, { useEffect,useState } from "react";
import Link from "next/link";
import { usePathname,useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { json } from "stream/consumers";

interface UserProfile {
    id: number;
    name: string;
    email: string;
    role?: string;
    is_premium? : boolean;
}

const getInitials = (name?: string) =>{
    if (!name) return 'P';
    return name
    .trim()
    .split (/\ s+/) 
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

const NAV_ITEMS = [
    { label: 'Beranda', href: '/'},
    { label: 'Ujian CAT', href:'/ujian'},
    { label: 'Peringkat', href:'/peringkat'},
    { label: 'Riwayat Ujian', href:'/riwayat'},
    { label: 'Premium', href:'/premium'},
];

export default function SidebarShell({children}: {children: React.ReactNode}){
    const pathname = usePathname();
    const router = useRouter();
    const[user, setUser] = useState < UserProfile | null>(null);
    const[authChecked, setAuthChecked] = useState(false);


    const isExamroom = /^\/ujian\/[^/]+$/.test(pathname);
    const hideSidebar = pathname == '/login' || isExamroom;

    useEffect(() => {
        if (hideSidebar) return;
        
        const savedUser = localStorage.getItem('skd_user');
        const token = localStorage.getItem('skd_token');
        
        if (savedUser) {
            try {
                setUser(JSON.parse(savedUser));
            } catch {
                localStorage.removeItem('skd_user');
            }
        }

        if (token) {
            fetchApi('/me')
            .then ((freshUser : UserProfile) => {
                setUser(freshUser);
                localStorage.setItem('skd_user', JSON.stringify(freshUser));
            })
            .catch(() => {
                localStorage.removeItem('skd_token');
                localStorage.removeItem('skd_user');
                setUser(null);
            })
            .finally(() => setAuthChecked(true));

        }else {
            setUser(null);
            setAuthChecked(true);
        }

    }, [pathname, hideSidebar])  

    const handleLogout = async () => {
    try {
      await fetchApi('/logout', { method: 'POST' });
    } catch {
      
    }
    localStorage.removeItem('skd_token');
    localStorage.removeItem('skd_user');
    setUser(null);
    router.push('/login');
    };

    if (hideSidebar) {
        return <>{children}</>;
    }

    return (
    <div className="min-h-screen w-full bg-[#17407a] grid md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* Sidebar Navigasi Kiri */}
      <aside className="bg-white m-2 md:mr-0 rounded-[22px] p-4 flex flex-col justify-between gap-4 md:sticky md:top-2 md:h-[calc(100vh-16px)]">
        <div className="space-y-1.5">
          <div className="px-3 pb-3 pt-1">
            <strong className="text-lg text-[#0f2d59] tracking-tight block">
              CIKADEMY
            </strong>
            <span className="text-[11px] text-[#6b6887]">Tryout SKD CPNS 2026</span>
          </div>

          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                className={`w-full text-left px-4 py-2.5 rounded-[14px] text-sm transition ${
                  isActive
                    ? 'font-bold bg-[#eaf0f9] text-[#0f2d59]'
                    : 'text-[#6b6887] hover:bg-[#eaf0f9] hover:text-[#0f2d59]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {user?.role === 'admin' && (
            <button
              onClick={() => router.push('/admin')}
              className={`w-full text-left px-4 py-2.5 rounded-[14px] text-sm font-semibold text-[#0f2d59] transition ${
                pathname.startsWith('/admin')
                  ? 'bg-[#ffd45c]'
                  : 'bg-[#ffd45c]/30 hover:bg-[#ffd45c]/60'
              }`}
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

        {/* Info Akun di Bawah Sidebar */}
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

      {/* Isi Halaman */}
      <div className="min-w-0 flex flex-col">{children}</div>
    </div>
  );
}




