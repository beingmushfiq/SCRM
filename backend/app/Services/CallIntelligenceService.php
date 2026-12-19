<?php

namespace App\Services;

use App\Models\CallLog;
use App\Services\AI\AiGateway;
use Illuminate\Support\Facades\Http;

class CallIntelligenceService
{
    public function __construct(
        private AiGateway $aiGateway,
        private LeadScoringService $leadScoringService,
    ) {}

    public function transcribeAudio(string $absolutePath): array
    {
        $apiKey = config('services.openai.api_key');

        if ($apiKey && file_exists($absolutePath)) {
            try {
                $response = Http::withToken($apiKey)
                    ->timeout(60)
                    ->attach('file', file_get_contents($absolutePath), basename($absolutePath))
                    ->post('https://api.openai.com/v1/audio/transcriptions', [
                        'model' => 'whisper-1',
                    ]);

                if ($response->successful()) {
                    return [
                        'transcript' => (string) $response->json('text', ''),
                        'provider' => 'openai_whisper',
                    ];
                }
            } catch (\Throwable) {
                // Fall through to sandbox transcript message
            }
        }

        return [
            'transcript' => '[Sandbox transcription] Audio file stored securely. Configure OPENAI_API_KEY to enable live Whisper transcription, or paste a transcript directly.',
            'provider' => 'sandbox_fallback',
        ];
    }

    public function analyzeCallLog(CallLog $callLog, ?string $transcript = null, ?string $audioPath = null): CallLog
    {
        $text = trim((string) ($transcript ?: $callLog->transcript ?: $callLog->remarks ?: ''));
        $analysis = null;

        if ($text !== '' && $this->aiGateway->hasActiveProvider($callLog->tenant_id)) {
            $resp = $this->aiGateway->generateJson(
                feature: 'call_analysis',
                systemPrompt: <<<'PROMPT'
You are a senior telesales AI copilot for a social/e-commerce COD CRM.
Analyze this call transcript/notes (English, Bengali, or Banglish) and return ONLY valid JSON:
{
  "summary": "2-3 sentence concise summary",
  "sentiment": "positive" | "neutral" | "negative",
  "objections": ["list of customer objections or concerns"],
  "next_best_action": "single concrete recommended next step for the rep"
}
PROMPT,
                userPrompt: $text,
                tenantId: $callLog->tenant_id,
            );

            if ($resp && is_array($resp->json) && ! empty($resp->json['summary'])) {
                $sentiment = in_array($resp->json['sentiment'] ?? '', ['positive', 'neutral', 'negative'], true)
                    ? $resp->json['sentiment']
                    : 'neutral';
                $analysis = [
                    'ai_summary' => (string) $resp->json['summary'],
                    'sentiment' => $sentiment,
                    'objections' => array_values(array_filter((array) ($resp->json['objections'] ?? []), 'is_string')),
                    'next_best_action' => (string) ($resp->json['next_best_action'] ?? 'Follow up within 24 hours.'),
                ];
            }
        }

        if ($analysis === null) {
            $analysis = $this->heuristicAnalyze($text, $callLog);
        }

        $callLog->update(array_merge($analysis, [
            'transcript' => $text !== '' ? $text : $callLog->transcript,
            'audio_path' => $audioPath ?? $callLog->audio_path,
            'analyzed_at' => now(),
        ]));

        if ($callLog->lead) {
            $this->leadScoringService->score($callLog->lead);
        }

        return $callLog->fresh(['telesales', 'lead']);
    }

    private function heuristicAnalyze(string $text, CallLog $callLog): array
    {
        $lower = mb_strtolower($text);
        $objections = [];

        if (preg_match('/price|expensive|cost|dam|দাম|কমান|discount/u', $lower)) {
            $objections[] = 'Price / discount concern';
        }
        if (preg_match('/delivery|charge|late|সময়|shipping/u', $lower)) {
            $objections[] = 'Delivery timing or charge concern';
        }
        if (preg_match('/later|busy|think|পরে|ব্যস্ত|জানাব/u', $lower)) {
            $objections[] = 'Needs time / busy right now';
        }

        $statusVal = $callLog->call_status instanceof \BackedEnum ? $callLog->call_status->value : $callLog->call_status;
        $sentiment = 'neutral';
        if (preg_match('/confirm|yes|interested|love|great|ok|পাঠান|নিবো|কনফার্ম/u', $lower) || in_array($statusVal, ['success', 'confirmed'], true)) {
            $sentiment = 'positive';
        } elseif (preg_match('/cancel|reject|no thanks|scam|fake|না|বাতিল/u', $lower) || $statusVal === 'rejected') {
            $sentiment = 'negative';
        }

        $nextAction = match ($sentiment) {
            'positive' => 'Convert lead to order and confirm delivery address via WhatsApp.',
            'negative' => 'Close lead or offer alternative lower-priced SKU before archiving.',
            default => 'Schedule a follow-up call within 24 hours addressing open questions.',
        };

        return [
            'ai_summary' => $text !== ''
                ? "Call ({$callLog->call_duration}s, {$statusVal}) reviewed. Detected {$sentiment} customer sentiment" . (count($objections) ? ' with ' . count($objections) . ' objection(s).' : '.')
                : "Short call ({$callLog->call_duration}s) marked as {$statusVal}. Add transcript or remarks for deeper coaching.",
            'sentiment' => $sentiment,
            'objections' => $objections,
            'next_best_action' => $nextAction,
        ];
    }
}
