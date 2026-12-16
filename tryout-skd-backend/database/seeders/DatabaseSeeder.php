<?php

namespace Database\Seeders;

use App\Models\Question;
use App\Models\TryoutPackage;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Buat Akun Peserta Demo
        User::create([
            'name' => 'Dimas Pratama',
            'email' => 'dimas@tryoutskd.test',
            'province' => 'Bali',
            'target_institution' => 'Kementerian Hukum dan HAM (Kemenkumham)',
            'role' => 'peserta',
            'is_premium' => false,
            'password' => Hash::make('password'),
        ]);

        // 2. Buat Paket Tryout Akbar
        $paket = TryoutPackage::create([
            'title' => 'Tryout Akbar SKD CPNS 2026',
            'description' => 'Simulasi CAT SKD 110 Soal (TWK, TIU, TKP) sesuai standar KepmenPANRB.',
            'type' => 'akbar',
            'duration_minutes' => 100,
            'pg_twk' => 65,
            'pg_tiu' => 80,
            'pg_tkp' => 166,
            'is_published' => true,
        ]);

        // 3. Contoh Soal 1: TWK (Benar +5, Salah 0)
        $q1 = Question::create([
            'tryout_package_id' => $paket->id,
            'question_number' => 1,
            'category' => 'TWK',
            'topic_label' => 'Pilar Negara',
            'question_text' => 'Pengambilan keputusan melalui musyawarah untuk mufakat merupakan pengamalan Pancasila terutama sila ke ...',
            'explanation' => 'Sila keempat Pancasila memuat nilai kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan.',
        ]);

        $q1->options()->createMany([
            ['option_label' => 'A', 'option_text' => 'Satu', 'point_weight' => 0],
            ['option_label' => 'B', 'option_text' => 'Dua', 'point_weight' => 0],
            ['option_label' => 'C', 'option_text' => 'Tiga', 'point_weight' => 0],
            ['option_label' => 'D', 'option_text' => 'Empat', 'point_weight' => 5],
            ['option_label' => 'E', 'option_text' => 'Lima', 'point_weight' => 0],
        ]);

        // 4. Contoh Soal 2: TIU (Benar +5, Salah 0)
        $q2 = Question::create([
            'tryout_package_id' => $paket->id,
            'question_number' => 31,
            'category' => 'TIU',
            'topic_label' => 'Numerik',
            'question_text' => 'Perhatikan deret bilangan berikut: 3, 7, 15, 31, 63, ... Bilangan yang tepat untuk melengkapi deret tersebut adalah ...',
            'explanation' => 'Pola setiap suku adalah (suku sebelumnya × 2) + 1. Maka 63 × 2 + 1 = 127.',
        ]);

        $q2->options()->createMany([
            ['option_label' => 'A', 'option_text' => '95', 'point_weight' => 0],
            ['option_label' => 'B', 'option_text' => '111', 'point_weight' => 0],
            ['option_label' => 'C', 'option_text' => '125', 'point_weight' => 0],
            ['option_label' => 'D', 'option_text' => '127', 'point_weight' => 5],
            ['option_label' => 'E', 'option_text' => '129', 'point_weight' => 0],
        ]);

        // 5. Contoh Soal 3: TKP (Bobot Berjenjang 1 s.d 5)
        $q3 = Question::create([
            'tryout_package_id' => $paket->id,
            'question_number' => 66,
            'category' => 'TKP',
            'topic_label' => 'Teknologi Informasi & Komunikasi',
            'question_text' => 'Kantor tempat Anda bekerja mulai menerapkan sistem aplikasi baru yang belum Anda kuasai, sementara tenggat laporan semakin dekat. Sikap Anda ...',
            'explanation' => 'Opsi A menunjukkan inisiatif belajar mandiri (adaptif) sekaligus kolaboratif saat menemui kendala sehingga meraih bobot maksimal 5 poin.',
        ]);

        $q3->options()->createMany([
            ['option_label' => 'A', 'option_text' => 'Mempelajarinya secara mandiri dari panduan dan bertanya kepada rekan bila menemui kendala', 'point_weight' => 5],
            ['option_label' => 'B', 'option_text' => 'Menunggu jadwal pelatihan resmi dari bagian IT agar tidak salah input', 'point_weight' => 4],
            ['option_label' => 'C', 'option_text' => 'Tetap memakai cara lama lalu meminta staf lain memindahkannya ke aplikasi baru', 'point_weight' => 1],
            ['option_label' => 'D', 'option_text' => 'Meminta rekan satu tim mengerjakan bagian Anda sementara waktu', 'point_weight' => 2],
            ['option_label' => 'E', 'option_text' => 'Mencobanya hanya jika diminta langsung oleh atasan', 'point_weight' => 3],
        ]);
    }
}
