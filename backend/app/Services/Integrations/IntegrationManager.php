<?php

namespace App\Services\Integrations;

use App\Models\IntegrationConnection;
use App\Services\Integrations\Channels\InstagramDmAdapter;
use App\Services\Integrations\Channels\MetaMessengerAdapter;
use App\Services\Integrations\Channels\WhatsAppCloudAdapter;
use App\Services\Integrations\Contracts\ChannelAdapterInterface;
use App\Services\Integrations\Contracts\CourierAdapterInterface;
use App\Services\Integrations\Contracts\PaymentAdapterInterface;
use App\Services\Integrations\Couriers\PathaoAdapter;
use App\Services\Integrations\Couriers\RedXAdapter;
use App\Services\Integrations\Couriers\SteadfastAdapter;
use App\Services\Integrations\Payments\BkashAdapter;
use App\Services\Integrations\Payments\NagadAdapter;
use App\Services\Integrations\Payments\SslCommerzAdapter;

class IntegrationManager
{
    public const PROVIDERS = [
        'courier' => ['steadfast', 'pathao', 'redx'],
        'channel' => ['messenger', 'whatsapp', 'instagram'],
        'payment' => ['bkash', 'nagad', 'sslcommerz'],
    ];

    public function getConnection(int $tenantId, string $category, string $provider): ?IntegrationConnection
    {
        return IntegrationConnection::withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->where('category', $category)
            ->where('provider', $provider)
            ->first();
    }

    public function isSandbox(?IntegrationConnection $conn): bool
    {
        if (! $conn || ! $conn->is_active || empty($conn->credentials)) {
            return true;
        }

        return (bool) ($conn->settings['sandbox'] ?? true);
    }

    public function courier(int $tenantId, string $provider): CourierAdapterInterface
    {
        $conn = $this->getConnection($tenantId, 'courier', $provider);
        $creds = $conn?->credentials ?? [];
        $sandbox = $this->isSandbox($conn);

        return match ($provider) {
            'pathao' => new PathaoAdapter($creds, $sandbox),
            'redx' => new RedXAdapter($creds, $sandbox),
            default => new SteadfastAdapter($creds, $sandbox),
        };
    }

    public function channel(int $tenantId, string $provider): ChannelAdapterInterface
    {
        $conn = $this->getConnection($tenantId, 'channel', $provider);
        $creds = $conn?->credentials ?? [];
        $sandbox = $this->isSandbox($conn);

        return match ($provider) {
            'whatsapp' => new WhatsAppCloudAdapter($creds, $sandbox),
            'instagram' => new InstagramDmAdapter($creds, $sandbox),
            default => new MetaMessengerAdapter($creds, $sandbox),
        };
    }

    public function payment(int $tenantId, string $provider): PaymentAdapterInterface
    {
        $conn = $this->getConnection($tenantId, 'payment', $provider);
        $creds = $conn?->credentials ?? [];
        $sandbox = $this->isSandbox($conn);

        return match ($provider) {
            'nagad' => new NagadAdapter($creds, $sandbox),
            'sslcommerz' => new SslCommerzAdapter($creds, $sandbox),
            default => new BkashAdapter($creds, $sandbox),
        };
    }
}
