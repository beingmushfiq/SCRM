<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Shipping Label - Order #{{ $order->id }}</title>
    <style>
        @page { size: 4in 6in; margin: 12px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111827; }
        .box { border: 2px solid #111827; padding: 10px; }
        .row { display: flex; justify-content: space-between; border-bottom: 1px solid #d1d5db; padding-bottom: 6px; margin-bottom: 8px; }
        .title { font-size: 16px; font-weight: bold; }
        .tracking { font-family: monospace; font-size: 14px; font-weight: bold; background: #f3f4f6; padding: 6px; text-align: center; margin: 8px 0; border: 1px dashed #374151; }
        .cod { font-size: 18px; font-weight: bold; text-align: center; border: 2px solid #111827; padding: 6px; margin-top: 8px; }
        .meta { font-size: 9px; color: #6b7280; margin-top: 8px; }
    </style>
</head>
<body>
    <div class="box">
        <div class="row">
            <div class="title">{{ $merchant }}</div>
            <div>ORDER #{{ $order->id }}</div>
        </div>
        <div class="tracking">
            {{ strtoupper($shipment?->provider ?? 'COURIER') }}: {{ $shipment?->tracking_code ?? ('ORD-' . $order->id) }}
        </div>
        <p><strong>TO:</strong> {{ $order->customer?->customer_name ?? 'Customer' }}</p>
        <p><strong>PHONE:</strong> {{ $order->customer?->phone ?? '-' }}</p>
        <p><strong>ADDRESS:</strong> {{ $order->customer?->address ?? '-' }}{{ $order->customer?->district ? ', ' . $order->customer->district : '' }}</p>
        <hr>
        <p><strong>ITEM:</strong> {{ $order->product_name }} (Qty: {{ $order->quantity }})</p>
        @if($order->order_notes)
            <p><strong>NOTE:</strong> {{ $order->order_notes }}</p>
        @endif
        <div class="cod">
            COD AMOUNT: BDT {{ number_format((float) ($shipment?->cod_amount ?? $order->price), 2) }}
        </div>
        <p class="meta">Printed: {{ now()->toDateTimeString() }} · Risk Level: {{ strtoupper($order->risk_level ?? 'low') }} ({{ $order->risk_score ?? 0 }}/100)</p>
    </div>
</body>
</html>
