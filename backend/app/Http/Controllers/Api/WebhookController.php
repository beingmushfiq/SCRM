<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Shipment;
use App\Models\Tenant;
use App\Services\CommentAutomationService;
use App\Services\InboxService;
use App\Services\Integrations\IntegrationManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class WebhookController extends Controller
{
    public function __construct(
        private IntegrationManager $integrationManager,
        private InboxService $inboxService,
        private CommentAutomationService $commentAutomationService,
    ) {}

    public function verify(Request $request, string $tenantSlug, string $category, string $provider): Response
    {
        $tenant = Tenant::where('slug', $tenantSlug)->where('status', 'active')->firstOrFail();
        $conn = $this->integrationManager->getConnection($tenant->id, $category, $provider);

        $challenge = $request->query('hub_challenge');
        $verifyToken = $request->query('hub_verify_token');
        $expected = $conn?->webhook_secret ?? '';

        if ($challenge && ($expected === '' || hash_equals($expected, (string) $verifyToken))) {
            return response($challenge, 200);
        }

        return response()->json(['success' => false, 'message' => 'Webhook verification failed'], 403);
    }

    public function handle(Request $request, string $tenantSlug, string $category, string $provider): JsonResponse
    {
        $tenant = Tenant::where('slug', $tenantSlug)->where('status', 'active')->firstOrFail();
        app()->instance('current_tenant', $tenant);

        $conn = $this->integrationManager->getConnection($tenant->id, $category, $provider);
        $rawBody = $request->getContent();
        $secret = $conn?->webhook_secret ?? '';

        if ($category === 'channel') {
            $adapter = $this->integrationManager->channel($tenant->id, $provider);
            if ($secret !== '' && ! $adapter->verifyWebhook($request->headers->all(), $rawBody, $secret)) {
                return response()->json(['success' => false, 'message' => 'Invalid signature'], 401);
            }

            // Route FB/IG post & Live comments to CommentAutomationService (no keyword gate)
            $commentsHandled = 0;
            foreach ($request->input('entry', []) as $entry) {
                foreach ($entry['changes'] ?? [] as $change) {
                    $field = $change['field'] ?? '';
                    $val = $change['value'] ?? [];
                    if ($field === 'feed' && ($val['item'] ?? '') === 'comment' && ! empty($val['message'])) {
                        $saved = $this->commentAutomationService->handleComment($tenant, 'facebook', [
                            'external_comment_id' => (string) ($val['comment_id'] ?? ''),
                            'external_post_id' => $val['post_id'] ?? null,
                            'author_id' => (string) ($val['from']['id'] ?? ''),
                            'author_name' => $val['from']['name'] ?? 'Facebook User',
                            'body' => (string) $val['message'],
                        ]);
                        if ($saved) {
                            $commentsHandled++;
                        }
                    } elseif ($field === 'comments' && ! empty($val['text'])) {
                        $saved = $this->commentAutomationService->handleComment($tenant, 'instagram', [
                            'external_comment_id' => (string) ($val['id'] ?? ''),
                            'external_post_id' => $val['media']['id'] ?? null,
                            'author_id' => (string) ($val['from']['id'] ?? ''),
                            'author_name' => $val['from']['username'] ?? 'Instagram User',
                            'body' => (string) $val['text'],
                        ]);
                        if ($saved) {
                            $commentsHandled++;
                        }
                    }
                }
            }

            $parsed = $adapter->parseInboundMessage($request->all());
            $ingested = 0;
            foreach ($parsed as $msg) {
                if ($this->inboxService->ingestInboundMessage($tenant, $provider, $msg)) {
                    $ingested++;
                }
            }

            return response()->json(['success' => true, 'ingested' => $ingested, 'comments_handled' => $commentsHandled]);
        }

        if ($category === 'courier') {
            $adapter = $this->integrationManager->courier($tenant->id, $provider);
            if ($secret !== '' && ! $adapter->verifyWebhook($request->headers->all(), $rawBody, $secret)) {
                return response()->json(['success' => false, 'message' => 'Invalid signature'], 401);
            }

            $tracking = $request->input('tracking_code') ?? $request->input('consignment_id');
            $status = $request->input('status');
            if ($tracking && $status) {
                Shipment::withoutGlobalScopes()
                    ->where('tenant_id', $tenant->id)
                    ->where('provider', $provider)
                    ->where('tracking_code', $tracking)
                    ->update(['status' => $status, 'synced_at' => now()]);
            }

            return response()->json(['success' => true]);
        }

        if ($category === 'payment') {
            $adapter = $this->integrationManager->payment($tenant->id, $provider);
            if ($secret !== '' && ! $adapter->verifyWebhook($request->headers->all(), $rawBody, $secret)) {
                return response()->json(['success' => false, 'message' => 'Invalid signature'], 401);
            }

            $trx = $request->input('transaction_id');
            $status = $request->input('status');
            if ($trx && $status) {
                Payment::withoutGlobalScopes()
                    ->where('tenant_id', $tenant->id)
                    ->where('provider', $provider)
                    ->where('transaction_id', $trx)
                    ->update(['status' => $status, 'paid_at' => $status === 'paid' ? now() : null]);
            }

            return response()->json(['success' => true]);
        }

        return response()->json(['success' => false, 'message' => 'Unknown category'], 400);
    }
}
