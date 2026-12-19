<?php

namespace App\Models;

use App\Traits\Auditable;
use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class IntegrationConnection extends Model
{
    use Auditable, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'category',
        'provider',
        'credentials',
        'webhook_secret',
        'is_active',
        'settings',
        'last_synced_at',
    ];

    protected $hidden = [
        'credentials',
        'webhook_secret',
    ];

    protected function casts(): array
    {
        return [
            'credentials' => 'encrypted:array',
            'webhook_secret' => 'encrypted',
            'is_active' => 'boolean',
            'settings' => 'array',
            'last_synced_at' => 'datetime',
        ];
    }
}
