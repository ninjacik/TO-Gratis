<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuestionOption extends Model
{
     protected $guarded = ['id'];

    // Sembunyikan bobot nilai asli saat dikirim ke peserta selama ujian berlangsung
    protected $hidden = ['point_weight'];
}
