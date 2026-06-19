<?php

namespace App\Enums;

enum CallStatus: string
{
    case Success = 'success';
    case Rejected = 'rejected';
    case NoResponse = 'no_response';
    case Busy = 'busy';
    case FollowUp = 'follow_up';
    case Confirmed = 'confirmed';

    public function label(): string
    {
        return match ($this) {
            self::Success => 'Success',
            self::Rejected => 'Rejected',
            self::NoResponse => 'No Response',
            self::Busy => 'Busy',
            self::FollowUp => 'Follow Up',
            self::Confirmed => 'Confirmed',
        };
    }
}
