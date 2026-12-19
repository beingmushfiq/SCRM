<?php

namespace App\Services;

use App\Models\CallLog;
use App\Models\Lead;
use App\Models\Task;

class LeadService
{
    public function __construct(
        private NotificationService $notificationService,
    ) {}

    public function index(array $filters = [])
    {
        $query = Lead::with('assignee');

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['assigned_to'])) {
            $query->where('assigned_to', $filters['assigned_to']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('product', 'like', "%{$search}%");
            });
        }

        $perPage = (int) ($filters['per_page'] ?? 15);

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Lead
    {
        $lead = Lead::create($data);

        if (! empty($lead->assigned_to)) {
            $this->notificationService->create([
                'user_id' => $lead->assigned_to,
                'title' => 'New Lead Assigned',
                'message' => "{$lead->name} ({$lead->phone}) - {$lead->product}",
            ]);
        }

        return $lead->load('assignee');
    }

    public function show(int $id): Lead
    {
        return Lead::with(['assignee', 'callLogs.telesales'])->findOrFail($id);
    }

    public function update(int $id, array $data): Lead
    {
        $lead = Lead::findOrFail($id);
        $lead->update($data);

        return $lead->fresh('assignee');
    }

    public function assign(array $leadIds, int $userId): bool
    {
        Lead::whereIn('id', $leadIds)->update(['assigned_to' => $userId]);

        $this->notificationService->create([
            'user_id' => $userId,
            'title' => 'Leads Assigned',
            'message' => count($leadIds) . ' lead(s) have been assigned to you.',
        ]);

        return true;
    }

    public function callLogs(int $leadId)
    {
        return CallLog::where('lead_id', $leadId)
            ->with('telesales')
            ->latest('call_date')
            ->get();
    }

    public function logCall(int $leadId, array $data): CallLog
    {
        Lead::findOrFail($leadId);
        $data['lead_id'] = $leadId;

        return CallLog::create($data)->load('telesales');
    }

    public function scheduleFollowUp(int $leadId, int $userId, string $dueDate, ?string $notes = null): Task
    {
        $lead = Lead::findOrFail($leadId);
        $lead->update(['status' => 'follow_up']);

        return Task::create([
            'assigned_to' => $lead->assigned_to ?? $userId,
            'assigned_by' => $userId,
            'title' => "Follow up with {$lead->name} ({$lead->phone})",
            'description' => $notes ?: "Scheduled telesales follow-up for product: {$lead->product}",
            'due_date' => $dueDate,
            'status' => 'pending',
            'priority' => 'high',
        ]);
    }
}
