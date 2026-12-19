<?php

namespace App\Models;

use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use Auditable, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'order_id',
        'provider',
        'type',
        'amount',
        'status',
        'transaction_id',
        'payment_url',
        'is_sandbox',
        'raw_response',
        'paid_at',
        'reconciled_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'is_sandbox' => 'boolean',
            'raw_response' => 'array',
            'paid_at' => 'datetime',
            'reconciled_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
