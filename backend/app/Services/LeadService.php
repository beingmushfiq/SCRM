<?php

namespace App\Services;

use App\Models\CallLog;
use App\Models\Lead;

class LeadService
{
    public function index(array $filters = [])
    {
        $query = Lead::with('assignee');

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['assigned_to'])) {
            $query->where('assigned_to', $filters['assigned_to']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('product', 'like', "%{$search}%");
            });
        }

        $perPage = $filters['per_page'] ?? 15;

        return $query->latest()->paginate($perPage);
    }

    public function store(array $data): Lead
    {
        return Lead::create($data);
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
        $data['lead_id'] = $leadId;
        return CallLog::create($data);
    }
}
