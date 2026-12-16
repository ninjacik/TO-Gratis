<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Tambah kolom profil SKD & Premium pada tabel users bawaan
        Schema::table('users', function (Blueprint $table) {
            $table->string('province')->nullable()->after('email');
            $table->string('target_institution')->nullable()->after('province');
            $table->enum('role', ['peserta', 'admin'])->default('peserta')->after('target_institution');
            $table->boolean('is_premium')->default(false)->after('role');
        });

        // 2. Tabel Paket Tryout SKD
        Schema::create('tryout_packages', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->enum('type', ['gratis', 'akbar', 'premium'])->default('gratis');
            $table->integer('duration_minutes')->default(100);
            $table->integer('pg_twk')->default(65);
            $table->integer('pg_tiu')->default(80);
            $table->integer('pg_tkp')->default(166);
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        // 3. Tabel Bank Soal (TWK, TIU, TKP)
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tryout_package_id')->constrained()->cascadeOnDelete();
            $table->integer('question_number'); // 1 s.d 110
            $table->enum('category', ['TWK', 'TIU', 'TKP']);
            $table->string('topic_label'); // Misal: Nasionalisme, Figural, Pelayanan Publik
            $table->text('question_text');
            $table->string('image_url')->nullable(); // Wajib untuk soal TIU Figural
            $table->text('explanation')->nullable(); // Pembahasan (terbuka untuk Premium)
            $table->timestamps();
        });

        // 4. Tabel Opsi Jawaban (A-E) + Bobot Poin TKP (1-5)
        Schema::create('question_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->char('option_label', 1); // A, B, C, D, E
            $table->text('option_text');
            $table->string('option_image_url')->nullable(); // Opsi bergambar figural
            $table->integer('point_weight')->default(0); // TWK/TIU: 5 atau 0 | TKP: 1, 2, 3, 4, atau 5
            $table->timestamps();
        });

        // 5. Tabel Sesi Ujian & Rapor Skor Peserta
        Schema::create('exam_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tryout_package_id')->constrained()->cascadeOnDelete();
            $table->timestamp('started_at');
            $table->timestamp('finished_at')->nullable();
            $table->enum('status', ['in_progress', 'completed'])->default('in_progress');
            $table->integer('score_twk')->default(0);
            $table->integer('score_tiu')->default(0);
            $table->integer('score_tkp')->default(0);
            $table->integer('total_score')->default(0);
            $table->boolean('is_passed_pg')->default(false);
            $table->timestamps();
        });

        // 6. Tabel Jawaban per Nomor (Auto-Save)
        Schema::create('user_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_attempt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_option_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('is_doubtful')->default(false); // Status Ragu-ragu (Kuning)
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_answers');
        Schema::dropIfExists('exam_attempts');
        Schema::dropIfExists('question_options');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('tryout_packages');
    }
};
