<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserAnswer extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'is_doubtful' => 'boolean',
    ];

    public function option()
    {
        return $this->belongsTo(QuestionOption::class, 'question_option_id');
    }

    public function question()
    {
        return $this->belongsTo(Question::class);
    }
}
