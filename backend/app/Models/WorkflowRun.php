<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkflowRun extends Model
{
    use BelongsToTenant;

    public $timestamps = false;

    protected $fillable = [
        'tenant_id',
        'workflow_id',
        'trigger_event',
        'entity_type',
        'entity_id',
        'is_dry_run',
        'status',
        'context',
        'actions_log',
        'error_message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'is_dry_run' => 'boolean',
            'context' => 'array',
            'actions_log' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(Workflow::class);
    }
}
