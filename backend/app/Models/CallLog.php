<?php

namespace App\Models;

use App\Enums\CallStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CallLog extends Model
{
    use HasFactory;

    protected $table = 'call_logs';

    protected $fillable = [
        'lead_id',
        'telesales_id',
        'call_date',
        'call_duration',
        'call_status',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'call_date' => 'datetime',
            'call_duration' => 'integer',
            'call_status' => CallStatus::class,
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function telesales(): BelongsTo
    {
        return $this->belongsTo(User::class, 'telesales_id');
    }
}
