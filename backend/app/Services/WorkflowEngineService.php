<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;
use App\Models\WorkflowRun;

class WorkflowEngineService
{
    public function __construct(
        private NotificationService $notificationService,
        private LeadScoringService $leadScoringService,
    ) {}

    public function dispatch(string $event, array $context, ?int $tenantId = null): array
    {
        $query = Workflow::withoutGlobalScopes()
            ->where('trigger_event', $event)
            ->where('is_active', true);

        if ($tenantId) {
            $query->where('tenant_id', $tenantId);
        }

        $runs = [];
        foreach ($query->get() as $workflow) {
            $runs[] = $this->runWorkflow($workflow, $context, false);
        }

        return $runs;
    }

    public function runWorkflow(Workflow $workflow, array $context, bool $dryRun = false): WorkflowRun
    {
        $conditions = $workflow->conditions ?? [];
        $matched = $this->evaluateConditions($conditions, $context);
        $actionsLog = [];
        $status = $dryRun ? 'dry_run' : ($matched ? 'executed' : 'skipped');
        $errorMessage = null;

        if ($matched) {
            foreach ($workflow->actions ?? [] as $action) {
                $type = $action['type'] ?? 'unknown';
                $config = $action['config'] ?? [];

                if ($dryRun) {
                    $actionsLog[] = ['type' => $type, 'config' => $config, 'status' => 'would_execute'];
                    continue;
                }

                try {
                    $detail = $this->executeAction($workflow, $type, $config, $context);
                    $actionsLog[] = ['type' => $type, 'status' => 'ok', 'detail' => $detail];
                } catch (\Throwable $e) {
                    $status = 'failed';
                    $errorMessage = $e->getMessage();
                    $actionsLog[] = ['type' => $type, 'status' => 'error', 'error' => $errorMessage];
                }
            }
        }

        if (! $dryRun) {
            $workflow->increment('run_count');
            $workflow->update(['last_run_at' => now()]);
        }

        return WorkflowRun::withoutGlobalScopes()->create([
            'tenant_id' => $workflow->tenant_id,
            'workflow_id' => $workflow->id,
            'trigger_event' => $workflow->trigger_event,
            'entity_type' => $context['entity_type'] ?? null,
            'entity_id' => isset($context['entity_id']) ? (int) $context['entity_id'] : null,
            'is_dry_run' => $dryRun,
            'status' => $status,
            'context' => $context,
            'actions_log' => $actionsLog,
            'error_message' => $errorMessage,
            'created_at' => now(),
        ]);
    }

    private function evaluateConditions(array $conditions, array $context): bool
    {
        foreach ($conditions as $cond) {
            $field = $cond['field'] ?? '';
            $op = $cond['operator'] ?? 'equals';
            $expected = $cond['value'] ?? null;
            $actual = data_get($context, $field);

            $ok = match ($op) {
                'equals' => (string) $actual === (string) $expected,
                'not_equals' => (string) $actual !== (string) $expected,
                'gt' => is_numeric($actual) && is_numeric($expected) && (float) $actual > (float) $expected,
                'gte' => is_numeric($actual) && is_numeric($expected) && (float) $actual >= (float) $expected,
                'lt' => is_numeric($actual) && is_numeric($expected) && (float) $actual < (float) $expected,
                'lte' => is_numeric($actual) && is_numeric($expected) && (float) $actual <= (float) $expected,
                'contains' => str_contains(mb_strtolower((string) $actual), mb_strtolower((string) $expected)),
                'in' => in_array((string) $actual, array_map('trim', explode(',', (string) $expected)), true),
                default => false,
            };

            if (! $ok) {
                return false;
            }
        }

        return true;
    }

    private function executeAction(Workflow $workflow, string $type, array $config, array $context): string
    {
        $tenantId = (int) $workflow->tenant_id;

        if ($type === 'notify_role') {
            $role = $config['role'] ?? 'admin';
            $users = User::where('tenant_id', $tenantId)->where('role', $role)->where('status', 'active')->get();
            foreach ($users as $u) {
                $this->notificationService->create([
                    'user_id' => $u->id,
                    'title' => $config['title'] ?? "Workflow: {$workflow->name}",
                    'message' => $config['message'] ?? "Triggered by {$workflow->trigger_event}",
                ]);
            }
            return "Notified {$users->count()} {$role}(s)";
        }

        if ($type === 'create_task') {
            $assigneeId = $config['assigned_to']
                ?? $this->leadScoringService->pickLeastLoadedAssignee($config['role'] ?? 'agent', $tenantId)?->id;
            if (! $assigneeId) {
                return 'No active assignee found';
            }
            $task = Task::withoutGlobalScopes()->create([
                'tenant_id' => $tenantId,
                'assigned_to' => $assigneeId,
                'assigned_by' => $assigneeId,
                'title' => $config['title'] ?? "Auto Task ({$workflow->name})",
                'description' => $config['description'] ?? json_encode($context),
                'due_date' => now()->addDay()->toDateString(),
                'status' => 'pending',
                'priority' => $config['priority'] ?? 'high',
            ]);
            return "Created Task #{$task->id}";
        }

        if ($type === 'start_cod_confirmation' && ! empty($context['entity_id'])) {
            $order = Order::withoutGlobalScopes()->find((int) $context['entity_id']);
            if ($order) {
                /** @var CodConfirmationAgentService $agent */
                $agent = app(CodConfirmationAgentService::class);
                $session = $agent->initiate($order, null, (float) ($config['confidence_threshold'] ?? 0.85));
                return "Started AI COD session #{$session->id}";
            }
        }

        if ($type === 'assign_least_loaded' && ! empty($context['entity_id'])) {
            $role = $config['role'] ?? 'telesales';
            $assignee = $this->leadScoringService->pickLeastLoadedAssignee($role, $tenantId);
            if ($assignee && ($context['entity_type'] ?? '') === 'order') {
                Order::withoutGlobalScopes()->where('id', (int) $context['entity_id'])->update([
                    $role === 'fulfillment' ? 'assigned_fulfillment' : 'assigned_agent' => $assignee->id,
                ]);
                return "Assigned Order to {$assignee->name}";
            }
        }

        return 'No-op';
    }
}
