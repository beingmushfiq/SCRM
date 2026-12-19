<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tenant extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'plan',
        'status',
        'currency',
        'timezone',
        'settings',
        'ai_budget_monthly_usd',
    ];

    protected function casts(): array
    {
        return [
            'settings' => 'array',
            'ai_budget_monthly_usd' => 'decimal:4',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function aiProviderConfigs(): HasMany
    {
        return $this->hasMany(AiProviderConfig::class);
    }

    public function aiUsageLogs(): HasMany
    {
        return $this->hasMany(AiUsageLog::class);
    }

    public function integrationConnections(): HasMany
    {
        return $this->hasMany(IntegrationConnection::class);
    }
}
