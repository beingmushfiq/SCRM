<?php

namespace App\Models;

use App\Enums\LeadStatus;
use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lead extends Model
{
    use Auditable, BelongsToTenant, HasFactory;

    protected $fillable = [
        'tenant_id',
        'name',
        'phone',
        'product',
        'status',
        'assigned_to',
        'score',
        'temperature',
        'score_factors',
        'scored_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => LeadStatus::class,
            'score' => 'integer',
            'score_factors' => 'array',
            'scored_at' => 'datetime',
        ];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function callLogs(): HasMany
    {
        return $this->hasMany(CallLog::class);
    }
}
