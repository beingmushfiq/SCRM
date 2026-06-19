<?php

namespace App\Enums;

enum UserRole: string
{
    case Admin = 'admin';
    case Agent = 'agent';
    case Telesales = 'telesales';
    case Fulfillment = 'fulfillment';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Admin',
            self::Agent => 'Agent',
            self::Telesales => 'Telesales',
            self::Fulfillment => 'Fulfillment',
        };
    }
}
