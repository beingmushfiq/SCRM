<?php

namespace App\Models;

use App\Enums\AttendanceStatus;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use BelongsToTenant, HasFactory;

    protected $table = 'attendance';

    protected $fillable = [
        'tenant_id',
        'user_id',
        'date',
        'login_time',
        'logout_time',
        'shift',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'login_time' => 'datetime',
            'logout_time' => 'datetime',
            'status' => AttendanceStatus::class,
            'total_hours' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getTotalHoursAttribute(): ?float
    {
        if ($this->login_time && $this->logout_time) {
            return round($this->login_time->diffInMinutes($this->logout_time) / 60, 2);
        }
        return null;
    }
}
