<?php

namespace App\Enums;

enum LeadStatus: string
{
    case New = 'new';
    case Contacted = 'contacted';
    case Interested = 'interested';
    case Confirmed = 'confirmed';
    case Converted = 'converted';
    case Rejected = 'rejected';
    case FollowUp = 'follow_up';

    public function label(): string
    {
        return match ($this) {
            self::New => 'New',
            self::Contacted => 'Contacted',
            self::Interested => 'Interested',
            self::Confirmed => 'Confirmed',
            self::Converted => 'Converted',
            self::Rejected => 'Rejected',
            self::FollowUp => 'Follow Up',
        };
    }
}
