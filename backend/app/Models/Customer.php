<?php

namespace App\Models;

use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    use Auditable, BelongsToTenant, HasFactory;

    protected $fillable = [
        'tenant_id',
        'customer_name',
        'phone',
        'secondary_phone',
        'address',
        'district',
        'area',
        'created_by',
        'risk_score',
        'risk_level',
        'risk_factors',
        'delivery_success_rate',
    ];

    protected function casts(): array
    {
        return [
            'risk_score' => 'integer',
            'risk_factors' => 'array',
            'delivery_success_rate' => 'decimal:2',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function riskEvents(): HasMany
    {
        return $this->hasMany(OrderRiskEvent::class);
    }
}
