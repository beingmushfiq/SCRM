<?php

namespace App\Enums;

enum OrderStatus: string
{
    case New = 'new';
    case Confirmed = 'confirmed';
    case Processing = 'processing';
    case Packed = 'packed';
    case Shipped = 'shipped';
    case Delivered = 'delivered';
    case Hold = 'hold';
    case Cancelled = 'cancelled';
    case Returned = 'returned';
    case Exchanged = 'exchanged';

    public function label(): string
    {
        return match ($this) {
            self::New => 'New',
            self::Confirmed => 'Confirmed',
            self::Processing => 'Processing',
            self::Packed => 'Packed',
            self::Shipped => 'Shipped',
            self::Delivered => 'Delivered',
            self::Hold => 'Hold',
            self::Cancelled => 'Cancelled',
            self::Returned => 'Returned',
            self::Exchanged => 'Exchanged',
        };
    }
}
