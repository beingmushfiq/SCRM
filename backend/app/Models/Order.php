<?php

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\OrderSource;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'product_name',
        'quantity',
        'price',
        'order_notes',
        'status',
        'assigned_agent',
        'assigned_fulfillment',
        'source',
    ];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'source' => OrderSource::class,
            'price' => 'decimal:2',
            'quantity' => 'integer',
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
}
