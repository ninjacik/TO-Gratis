<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExamAttempt extends Model
{
     protected $guarded = ['id'];

    protected $casts = [
        'started_at' => 'datetime',
        'finished_at' => 'datetime',
        'is_passed_pg' => 'boolean',
    ];

    public function package()
    {
        return $this->belongsTo(TryoutPackage::class, 'tryout_package_id');
    }

    public function answers()
    {
        return $this->hasMany(UserAnswer::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

}
