<?php

namespace App\Services;

use App\Models\AiAgentSession;
use App\Models\Conversation;
use App\Models\Order;
use App\Models\Task;
use App\Services\AI\AiGateway;

class CodConfirmationAgentService
{
    public function __construct(
        private AiGateway $aiGateway,
        private InboxService $inboxService,
        private NotificationService $notificationService,
    ) {}

    public function initiate(Order $order, ?Conversation $conversation = null, float $confidenceThreshold = 0.85): AiAgentSession
    {
        $order->loadMissing('customer');
        $customerName = $order->customer?->customer_name ?? 'Customer';
        $address = $order->customer?->address ?? 'your provided address';
        $message = "Assalamu Alaikum {$customerName}! Please confirm your COD Order #{$order->id}: {$order->product_name} (Qty: {$order->quantity}) — Total: ৳{$order->price}, Delivery to: {$address}. Reply 'Confirm' to dispatch or 'Cancel' to cancel.";

        $session = AiAgentSession::create([
            'tenant_id' => $order->tenant_id,
            'order_id' => $order->id,
            'conversation_id' => $conversation?->id,
            'agent_type' => 'cod_confirmation',
            'status' => 'awaiting_reply',
            'confidence_threshold' => $confidenceThreshold,
            'attempts' => 1,
            'last_message' => $message,
        ]);

        if ($conversation) {
            try {
                $this->inboxService->sendReply($conversation, $message, (int) ($order->assigned_agent ?? auth()->id() ?? 1), true);
            } catch (\Throwable) {
            }
        }

        return $session;
    }

    public function processReply(AiAgentSession $session, string $replyText): AiAgentSession
    {
        $order = $session->order()->with('customer')->firstOrFail();
        $parsed = $this->parseIntent($replyText, (int) $session->tenant_id);

        $intent = $parsed['intent'];
        $confidence = (float) $parsed['confidence'];
        $threshold = (float) $session->confidence_threshold;

        // Supervised autonomy gate: escalate critical risk, ambiguous intent, or below-threshold confidence
        if (
            in_array($order->risk_level, ['critical'], true)
            || $confidence < $threshold
            || ! in_array($intent, ['confirm', 'cancel'], true)
        ) {
            $reason = $order->risk_level === 'critical'
                ? 'Critical COD risk order requires human verification'
                : "Intent '{$intent}' (confidence " . round($confidence * 100) . '%) below threshold (' . round($threshold * 100) . '%)';

            $session->update([
                'status' => 'escalated',
                'confidence' => $confidence,
                'parsed_intent' => $parsed,
                'last_message' => $replyText,
                'attempts' => $session->attempts + 1,
                'escalation_reason' => $reason,
            ]);

            if ($order->assigned_agent) {
                Task::create([
                    'tenant_id' => $order->tenant_id,
                    'assigned_to' => $order->assigned_agent,
                    'assigned_by' => $order->assigned_agent,
                    'title' => "Verify Order #{$order->id} (AI Escalation)",
                    'description' => "Customer replied: \"{$replyText}\". Reason: {$reason}",
                    'due_date' => now()->addDay()->toDateString(),
                    'status' => 'pending',
                    'priority' => 'urgent',
                ]);

                $this->notificationService->create([
                    'user_id' => $order->assigned_agent,
                    'title' => "AI Agent Escalated Order #{$order->id}",
                    'message' => $reason,
                ]);
            }

            return $session->fresh('order');
        }

        /** @var OrderService $orderService */
        $orderService = app(OrderService::class);
        $actorId = (int) ($order->assigned_agent ?? auth()->id() ?? 1);

        if ($intent === 'confirm') {
            $orderService->updateStatus($order->id, 'confirmed', $actorId);
            $session->update([
                'status' => 'confirmed',
                'confidence' => $confidence,
                'parsed_intent' => $parsed,
                'last_message' => $replyText,
                'attempts' => $session->attempts + 1,
                'escalation_reason' => null,
            ]);
        } else {
            $orderService->updateStatus($order->id, 'cancelled', $actorId);
            $session->update([
                'status' => 'cancelled',
                'confidence' => $confidence,
                'parsed_intent' => $parsed,
                'last_message' => $replyText,
                'attempts' => $session->attempts + 1,
                'escalation_reason' => null,
            ]);
        }

        return $session->fresh('order');
    }

    private function parseIntent(string $text, int $tenantId): array
    {
        $lower = mb_strtolower(trim($text));

        // Deterministic fast-path for unambiguous Bengali/Banglish/English replies
        if (preg_match('/^(yes|ok|okay|confirm|confirmed|send|ha|hae|ji|হ্যাঁ|কনফার্ম|পাঠিয়ে দিন|পাঠান)[\s!.\w]*$/iu', $lower) && ! preg_match('/cancel|no|na|don\'t|maybe|later|tomorrow/iu', $lower)) {
            return ['intent' => 'confirm', 'confidence' => 0.96, 'method' => 'heuristic'];
        }
        if (preg_match('/\b(cancel|cancelled|don\'t send|reject|বাতিল)\b/iu', $lower)) {
            return ['intent' => 'cancel', 'confidence' => 0.94, 'method' => 'heuristic'];
        }

        if ($this->aiGateway->hasActiveProvider($tenantId)) {
            $resp = $this->aiGateway->generateJson(
                feature: 'cod_intent',
                systemPrompt: 'Classify this customer reply to a COD order confirmation message. Return ONLY JSON: {"intent": "confirm"|"cancel"|"address_change"|"question"|"unknown", "confidence": 0.0-1.0}. Understand English, Bengali, and Banglish.',
                userPrompt: $text,
                tenantId: $tenantId,
            );

            if ($resp && is_array($resp->json) && isset($resp->json['intent'])) {
                return [
                    'intent' => (string) $resp->json['intent'],
                    'confidence' => max(0.0, min(1.0, (float) ($resp->json['confidence'] ?? 0.5))),
                    'method' => 'ai_' . $resp->provider,
                ];
            }
        }

        if (str_contains($lower, 'address') || str_contains($lower, 'ঠিকানা')) {
            return ['intent' => 'address_change', 'confidence' => 0.65, 'method' => 'heuristic'];
        }

        return ['intent' => 'unknown', 'confidence' => 0.40, 'method' => 'heuristic'];
    }
}
