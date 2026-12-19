<?php

namespace App\Services;

use App\Models\AdSpend;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Shipment;

class ProfitService
{
    public function summary(?string $dateFrom = null, ?string $dateTo = null): array
    {
        $ordersQ = Order::query();
        $shipQ = Shipment::query();
        $adQ = AdSpend::query();
        $itemsQ = OrderItem::query();

        if ($dateFrom) {
            $ordersQ->whereDate('created_at', '>=', $dateFrom);
            $shipQ->whereDate('created_at', '>=', $dateFrom);
            $adQ->whereDate('date', '>=', $dateFrom);
            $itemsQ->whereDate('created_at', '>=', $dateFrom);
        }
        if ($dateTo) {
            $ordersQ->whereDate('created_at', '<=', $dateTo);
            $shipQ->whereDate('created_at', '<=', $dateTo);
            $adQ->whereDate('date', '<=', $dateTo);
            $itemsQ->whereDate('created_at', '<=', $dateTo);
        }

        $grossRevenue = (float) (clone $ordersQ)->where('status', '!=', 'cancelled')->sum('price');
        $deliveredRevenue = (float) (clone $ordersQ)->where('status', 'delivered')->sum('price');
        $returnLosses = (float) (clone $ordersQ)->where('status', 'returned')->sum('price');
        $cogs = (float) (clone $itemsQ)->selectRaw('COALESCE(SUM(unit_cogs * quantity), 0) as total')->value('total');
        $deliveryCost = (float) (clone $shipQ)->sum('delivery_charge');
        $adSpend = (float) (clone $adQ)->sum('amount');

        $netProfit = round($deliveredRevenue - $cogs - $deliveryCost - $returnLosses - $adSpend, 2);
        $roas = $adSpend > 0 ? round($grossRevenue / $adSpend, 2) : null;
        $marginPct = $deliveredRevenue > 0 ? round(($netProfit / $deliveredRevenue) * 100, 1) : 0.0;

        $adByPlatform = (clone $adQ)
            ->selectRaw('platform, SUM(amount) as total')
            ->groupBy('platform')
            ->get()
            ->map(fn ($r) => ['platform' => $r->platform, 'total' => (float) $r->total])
            ->values()
            ->all();

        return [
            'gross_revenue' => round($grossRevenue, 2),
            'delivered_revenue' => round($deliveredRevenue, 2),
            'cogs' => round($cogs, 2),
            'delivery_cost' => round($deliveryCost, 2),
            'return_losses' => round($returnLosses, 2),
            'ad_spend' => round($adSpend, 2),
            'net_profit' => $netProfit,
            'roas' => $roas,
            'margin_pct' => $marginPct,
            'ad_by_platform' => $adByPlatform,
            'breakdown' => [
                ['label' => 'Delivered Rev', 'amount' => round($deliveredRevenue, 2)],
                ['label' => 'COGS', 'amount' => round($cogs, 2)],
                ['label' => 'Delivery', 'amount' => round($deliveryCost, 2)],
                ['label' => 'Returns', 'amount' => round($returnLosses, 2)],
                ['label' => 'Ad Spend', 'amount' => round($adSpend, 2)],
                ['label' => 'Net Profit', 'amount' => $netProfit],
            ],
        ];
    }
}
