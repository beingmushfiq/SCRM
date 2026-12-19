<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiAgentSession extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'order_id',
        'conversation_id',
        'agent_type',
        'status',
        'confidence',
        'confidence_threshold',
        'attempts',
        'last_message',
        'parsed_intent',
        'escalation_reason',
    ];

    protected function casts(): array
    {
        return [
            'confidence' => 'float',
            'confidence_threshold' => 'float',
            'attempts' => 'integer',
            'parsed_intent' => 'array',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }
}
