<?php

namespace App\Events;

use App\Models\ConversationMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ConversationMessageCreated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public ConversationMessage $message
    ) {}

    public function broadcastOn(): array
    {
        $tenantId = $this->message->tenant_id ?? 1;
        return [
            new PrivateChannel("tenant.{$tenantId}.inbox"),
        ];
    }

    public function broadcastAs(): string
    {
        return 'inbox.message_created';
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->message->id,
            'conversation_id' => $this->message->conversation_id,
            'direction' => $this->message->direction,
            'body' => $this->message->body,
            'ai_generated' => $this->message->ai_generated,
            'created_at' => $this->message->created_at?->toISOString(),
        ];
    }
}
