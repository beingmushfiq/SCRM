<?php

namespace App\Models;

use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Shipment extends Model
{
    use Auditable, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'order_id',
        'provider',
        'consignment_id',
        'tracking_code',
        'status',
        'cod_amount',
        'delivery_charge',
        'is_sandbox',
        'raw_response',
        'synced_at',
    ];

    protected function casts(): array
    {
        return [
            'cod_amount' => 'decimal:2',
            'delivery_charge' => 'decimal:2',
            'is_sandbox' => 'boolean',
            'raw_response' => 'array',
            'synced_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
