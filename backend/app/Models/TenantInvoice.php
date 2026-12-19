<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class TenantInvoice extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'plan',
        'amount_usd',
        'status',
        'period_start',
        'period_end',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'amount_usd' => 'decimal:2',
            'period_start' => 'date',
            'period_end' => 'date',
        ];
    }
}
