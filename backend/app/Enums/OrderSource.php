<?php

namespace App\Enums;

enum OrderSource: string
{
    case Manual = 'manual';
    case Facebook = 'facebook';
    case WhatsApp = 'whatsapp';
    case Messenger = 'messenger';
    case Website = 'website';
    case Phone = 'phone';

    public function label(): string
    {
        return match ($this) {
            self::Manual => 'Manual',
            self::Facebook => 'Facebook',
            self::WhatsApp => 'WhatsApp',
            self::Messenger => 'Messenger',
            self::Website => 'Website',
            self::Phone => 'Phone',
        };
    }
}
