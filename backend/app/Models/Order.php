<?php

namespace App\Models;

use App\Enums\OrderSource;
use App\Enums\OrderStatus;
use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use Auditable, BelongsToTenant, HasFactory;

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'product_name',
        'quantity',
        'price',
        'order_notes',
        'status',
        'assigned_agent',
        'assigned_fulfillment',
        'source',
        'risk_score',
        'risk_level',
        'risk_factors',
        'extracted_items',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'source' => OrderSource::class,
            'price' => 'decimal:2',
            'quantity' => 'integer',
            'risk_score' => 'integer',
            'risk_factors' => 'array',
            'extracted_items' => 'array',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_agent');
    }

    public function fulfillment(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_fulfillment');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(OrderHistory::class);
    }

    public function return(): HasOne
    {
        return $this->hasOne(ReturnOrder::class);
    }

    public function exchange(): HasOne
    {
        return $this->hasOne(Exchange::class);
    }

    public function riskEvents(): HasMany
    {
        return $this->hasMany(OrderRiskEvent::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
