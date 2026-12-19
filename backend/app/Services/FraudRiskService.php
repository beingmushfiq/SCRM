<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderRiskEvent;
use App\Services\Integrations\Contracts\CourierAdapterInterface;

class FraudRiskService
{
    public function assess(
        ?string $phone,
        ?string $address = null,
        ?float $orderPrice = null,
        ?Customer $customer = null,
        ?CourierAdapterInterface $courierAdapter = null,
        bool $persistEvent = false,
        ?int $orderId = null,
    ): array {
        $score = 0;
        $factors = [];
        $courierSnapshot = null;

        $normalizedPhone = $this->normalizePhone($phone);

        // 1. Historical return/cancellation ratio inside tenant (0 - 35 pts)
        if ($customer) {
            $orders = Order::where('customer_id', $customer->id)->get(['status']);
            $total = $orders->count();

            if ($total >= 2) {
                $badCount = $orders->filter(fn ($o) => in_array(
                    $o->status instanceof \BackedEnum ? $o->status->value : $o->status,
                    ['cancelled', 'returned'],
                    true
                ))->count();

                $badRatio = $badCount / $total;
                if ($badRatio >= 0.5) {
                    $pts = 35;
                    $score += $pts;
                    $factors[] = ['code' => 'high_return_ratio', 'label' => "High past return/cancel rate ({$badCount}/{$total})", 'points' => $pts];
                } elseif ($badRatio >= 0.25) {
                    $pts = 20;
                    $score += $pts;
                    $factors[] = ['code' => 'moderate_return_ratio', 'label' => "Moderate past return/cancel rate ({$badCount}/{$total})", 'points' => $pts];
                }
            }
        }

        // 2. External courier history ratio if configured (0 - 30 pts)
        if ($courierAdapter && $normalizedPhone) {
            try {
                $history = $courierAdapter->checkCustomerHistory($normalizedPhone);
                if (is_array($history) && isset($history['success_rate']) && $history['success_rate'] !== null) {
                    $courierSnapshot = $history;
                    $rate = (float) $history['success_rate'];
                    if ($rate < 50) {
                        $pts = 30;
                        $score += $pts;
                        $factors[] = ['code' => 'courier_low_success', 'label' => "Courier delivery success rate is {$rate}%", 'points' => $pts];
                    } elseif ($rate < 75) {
                        $pts = 15;
                        $score += $pts;
                        $factors[] = ['code' => 'courier_medium_success', 'label' => "Courier delivery success rate is {$rate}%", 'points' => $pts];
                    }
                }
            } catch (\Throwable) {
                // External courier lookup must never block order confirmation
            }
        }

        // 3. Phone & address anomaly signals (0 - 20 pts)
        if (! $normalizedPhone || ! preg_match('/^01[3-9]\d{8}$/', $normalizedPhone)) {
            $pts = 12;
            $score += $pts;
            $factors[] = ['code' => 'invalid_phone', 'label' => 'Phone number is missing or does not match BD mobile format', 'points' => $pts];
        }

        if ($address === null || mb_strlen(trim($address)) < 8) {
            $pts = 8;
            $score += $pts;
            $factors[] = ['code' => 'incomplete_address', 'label' => 'Delivery address looks incomplete or too short', 'points' => $pts];
        }

        // Check burst duplicate orders within last 24h for same phone
        if ($normalizedPhone) {
            $recentCount = Order::whereHas('customer', fn ($q) => $q->where('phone', $normalizedPhone))
                ->where('created_at', '>=', now()->subHours(24))
                ->count();
            if ($recentCount >= 3) {
                $pts = 10;
                $score += $pts;
                $factors[] = ['code' => 'duplicate_burst', 'label' => "{$recentCount} orders placed from this phone in the last 24 hours", 'points' => $pts];
            }
        }

        // 4. High-value first-time COD outlier vs tenant AOV (0 - 15 pts)
        if ($orderPrice !== null && $orderPrice > 0) {
            $avgOrderValue = (float) Order::avg('price');
            $isFirstTime = ! $customer || Order::where('customer_id', $customer->id)->count() === 0;

            if ($isFirstTime && $avgOrderValue > 0 && $orderPrice > ($avgOrderValue * 2.5)) {
                $pts = 15;
                $score += $pts;
                $factors[] = ['code' => 'high_value_first_order', 'label' => 'First-time COD order is >2.5x average order value', 'points' => $pts];
            } elseif ($isFirstTime && $orderPrice >= 10000) {
                $pts = 10;
                $score += $pts;
                $factors[] = ['code' => 'high_value_cod', 'label' => 'High-value first-time COD order (>= 10,000 BDT)', 'points' => $pts];
            }
        }

        $score = min(100, max(0, $score));
        $level = match (true) {
            $score >= 75 => 'critical',
            $score >= 50 => 'high',
            $score >= 25 => 'medium',
            default => 'low',
        };

        $recommendation = match ($level) {
            'critical' => 'Call customer to verify order and consider requesting partial advance delivery fee via bKash/Nagad before dispatch.',
            'high' => 'Confirm phone number and full address via call/WhatsApp before moving to packed.',
            'medium' => 'Double-check address details prior to courier booking.',
            default => 'Low risk. Safe for standard fulfillment.',
        };

        $result = [
            'score' => $score,
            'level' => $level,
            'factors' => $factors,
            'recommendation' => $recommendation,
            'courier_snapshot' => $courierSnapshot,
        ];

        if ($persistEvent) {
            try {
                OrderRiskEvent::create([
                    'order_id' => $orderId,
                    'customer_id' => $customer?->id,
                    'phone' => $normalizedPhone,
                    'score' => $score,
                    'level' => $level,
                    'factors' => $factors,
                    'courier_snapshot' => $courierSnapshot,
                    'created_at' => now(),
                ]);
            } catch (\Throwable) {
                // Non-blocking audit persistence
            }
        }

        return $result;
    }

    public function normalizePhone(?string $phone): ?string
    {
        if (! $phone) {
            return null;
        }

        $bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        $en = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        $cleaned = str_replace($bn, $en, $phone);
        $digits = preg_replace('/\D+/', '', $cleaned);

        if (! $digits) {
            return null;
        }

        if (str_starts_with($digits, '8801') && strlen($digits) === 13) {
            return substr($digits, 2);
        }

        if (str_starts_with($digits, '1') && strlen($digits) === 10) {
            return '0' . $digits;
        }

        return $digits;
    }
}
