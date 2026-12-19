<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConversationMessage extends Model
{
    use BelongsToTenant;

    public $timestamps = false;

    protected $fillable = [
        'tenant_id',
        'conversation_id',
        'sender_id',
        'direction',
        'body',
        'media_url',
        'external_message_id',
        'ai_generated',
        'is_internal',
        'meta',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'ai_generated' => 'boolean',
            'is_internal' => 'boolean',
            'meta' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
