<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class CannedResponse extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'shortcut',
        'title',
        'body',
        'category',
        'usage_count',
    ];

    protected function casts(): array
    {
        return [
            'usage_count' => 'integer',
        ];
    }
}
