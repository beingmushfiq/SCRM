<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\Order;
use App\Models\User;

class LeadScoringService
{
    public function score(Lead $lead): Lead
    {
        $score = 0;
        $factors = [];
        $calls = $lead->callLogs()->get();

        // 1. Lead status / intent signals (0 - 40 pts)
        $statusVal = $lead->status instanceof \BackedEnum ? $lead->status->value : $lead->status;
        $statusPts = match ($statusVal) {
            'confirmed', 'converted' => 40,
            'interested' => 30,
            'follow_up' => 20,
            'contacted' => 12,
            'new' => 10,
            'rejected' => 0,
            default => 5,
        };
        $score += $statusPts;
        $factors[] = ['code' => 'status', 'label' => "Lead status: {$statusVal}", 'points' => $statusPts];

        // 2. Call engagement & duration (0 - 20 pts)
        $totalDuration = (int) $calls->sum('call_duration');
        if ($totalDuration >= 180) {
            $score += 20;
            $factors[] = ['code' => 'engagement_high', 'label' => "High call engagement ({$totalDuration}s)", 'points' => 20];
        } elseif ($totalDuration >= 60) {
            $score += 12;
            $factors[] = ['code' => 'engagement_mid', 'label' => "Moderate call engagement ({$totalDuration}s)", 'points' => 12];
        } elseif ($calls->count() > 0) {
            $score += 5;
            $factors[] = ['code' => 'engagement_low', 'label' => 'Initial call attempted', 'points' => 5];
        }

        // 3. AI Call Sentiment (-10 to +15 pts)
        $latestAnalyzed = $calls->whereNotNull('sentiment')->sortByDesc('call_date')->first();
        if ($latestAnalyzed) {
            $sentPts = match ($latestAnalyzed->sentiment) {
                'positive' => 15,
                'neutral' => 5,
                'negative' => -10,
                default => 0,
            };
            $score += $sentPts;
            $factors[] = ['code' => 'ai_sentiment', 'label' => "Latest AI call sentiment: {$latestAnalyzed->sentiment}", 'points' => $sentPts];
        }

        // 4. Existing delivered customer history (0 - 20 pts)
        $customer = Customer::where('phone', $lead->phone)->first();
        if ($customer) {
            $delivered = Order::where('customer_id', $customer->id)->where('status', 'delivered')->count();
            if ($delivered > 0) {
                $score += 20;
                $factors[] = ['code' => 'repeat_buyer', 'label' => "Repeat customer ({$delivered} delivered order(s))", 'points' => 20];
            } else {
                $score += 8;
                $factors[] = ['code' => 'known_customer', 'label' => 'Phone matches existing customer profile', 'points' => 8];
            }
        }

        // 5. Recency boost (0 - 15 pts)
        $ageDays = $lead->created_at ? $lead->created_at->diffInDays(now()) : 0;
        if ($ageDays <= 2) {
            $score += 15;
            $factors[] = ['code' => 'fresh_lead', 'label' => 'Fresh lead (<= 2 days old)', 'points' => 15];
        } elseif ($ageDays <= 7) {
            $score += 8;
            $factors[] = ['code' => 'recent_lead', 'label' => 'Recent lead (<= 7 days old)', 'points' => 8];
        }

        $score = min(100, max(0, $score));
        $temperature = match (true) {
            $score >= 70 => 'hot',
            $score >= 40 => 'warm',
            default => 'cold',
        };

        $lead->update([
            'score' => $score,
            'temperature' => $temperature,
            'score_factors' => $factors,
            'scored_at' => now(),
        ]);

        return $lead->fresh();
    }

    public function pickLeastLoadedAssignee(string $role = 'telesales', ?int $tenantId = null): ?User
    {
        $query = User::where('role', $role)->where('status', 'active');
        if ($tenantId) {
            $query->where('tenant_id', $tenantId);
        }

        $users = $query->get();
        if ($users->isEmpty()) {
            return null;
        }

        return $users->sortBy(function (User $u) use ($role) {
            if ($role === 'telesales') {
                return Lead::where('assigned_to', $u->id)
                    ->whereNotIn('status', ['converted', 'rejected'])
                    ->count();
            }

            return Order::where($role === 'fulfillment' ? 'assigned_fulfillment' : 'assigned_agent', $u->id)
                ->whereNotIn('status', ['delivered', 'cancelled', 'returned'])
                ->count();
        })->first();
    }
}
