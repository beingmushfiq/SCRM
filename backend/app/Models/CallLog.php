<?php

namespace App\Models;

use App\Enums\CallStatus;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CallLog extends Model
{
    use BelongsToTenant, HasFactory;

    protected $table = 'call_logs';

    protected $fillable = [
        'tenant_id',
        'lead_id',
        'telesales_id',
        'call_date',
        'call_duration',
        'call_status',
        'remarks',
        'transcript',
        'audio_path',
        'ai_summary',
        'sentiment',
        'objections',
        'next_best_action',
        'analyzed_at',
    ];

    protected function casts(): array
    {
        return [
            'call_date' => 'datetime',
            'call_duration' => 'integer',
            'call_status' => CallStatus::class,
            'objections' => 'array',
            'analyzed_at' => 'datetime',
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
