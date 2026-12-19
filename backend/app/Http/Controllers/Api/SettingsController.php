<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $group = $request->query('group');
        $query = Setting::query();

        if ($group) {
            $query->where('group', $group);
        }

        $settings = $query->get();
        return response()->json(['success' => true, 'data' => $settings]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.key' => 'required|string',
            'settings.*.value' => 'nullable|string',
            'settings.*.group' => 'nullable|string',
        ]);

        $tenantId = $request->user()->tenant_id;

        foreach ($validated['settings'] as $setting) {
            Setting::updateOrCreate(
                ['tenant_id' => $tenantId, 'key' => $setting['key']],
                ['value' => $setting['value'], 'group' => $setting['group'] ?? 'general']
            );
        }

        return response()->json(['success' => true, 'message' => 'Settings updated successfully']);
    }
}
