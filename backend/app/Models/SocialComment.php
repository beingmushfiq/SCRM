<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SocialComment extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'platform',
        'external_comment_id',
        'external_post_id',
        'author_id',
        'author_name',
        'body',
        'public_reply',
        'private_dm',
        'conversation_id',
        'reply_status',
        'is_sandbox',
        'raw_payload',
        'replied_at',
    ];

    protected function casts(): array
    {
        return [
            'is_sandbox' => 'boolean',
            'raw_payload' => 'array',
            'replied_at' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }
}
