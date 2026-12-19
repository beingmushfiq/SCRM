<?php

namespace App\Models;

use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductVariant extends Model
{
    use Auditable, BelongsToTenant, HasFactory;

    protected $fillable = [
        'tenant_id',
        'product_id',
        'sku',
        'name',
        'price',
        'cogs',
        'stock_qty',
        'reserved_qty',
        'low_stock_threshold',
        'is_active',
    ];

    protected $appends = ['available_qty', 'is_low_stock'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'cogs' => 'decimal:2',
            'stock_qty' => 'integer',
            'reserved_qty' => 'integer',
            'low_stock_threshold' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function getAvailableQtyAttribute(): int
    {
        return max(0, (int) $this->stock_qty - (int) $this->reserved_qty);
    }

    public function getIsLowStockAttribute(): bool
    {
        return $this->available_qty <= (int) $this->low_stock_threshold;
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }
}
