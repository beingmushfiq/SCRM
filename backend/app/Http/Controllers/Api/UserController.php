<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function assignees(): JsonResponse
    {
        $users = User::forCurrentTenant()
            ->where('status', 'active')
            ->select(['id', 'name', 'role', 'shift'])
            ->orderBy('name')
            ->get();

        return response()->json(['success' => true, 'data' => $users]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = User::forCurrentTenant();

        if (!empty($request->role)) {
            $query->where('role', $request->role);
        }

        if (!empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (!empty($request->status)) {
            $query->where('status', $request->status);
        }

        $users = $query->latest()->paginate($request->per_page ?? 15);
        return response()->json(['success' => true, 'data' => $users]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['tenant_id'] = $request->user()->tenant_id;
        $data['password'] = Hash::make($data['password']);
        $user = User::create($data);
        return response()->json(['success' => true, 'data' => $user], 201);
    }

    public function show(int $id): JsonResponse
    {
        $user = User::forCurrentTenant()->with(['attendance' => function ($q) {
            $q->latest('date')->take(30);
        }])->findOrFail($id);
        return response()->json(['success' => true, 'data' => $user]);
    }

    public function update(StoreUserRequest $request, int $id): JsonResponse
    {
        $user = User::forCurrentTenant()->findOrFail($id);
        $data = $request->validated();

        if (!empty($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $user->update($data);
        return response()->json(['success' => true, 'data' => $user->fresh()]);
    }

    public function destroy(int $id): JsonResponse
    {
        $user = User::forCurrentTenant()->findOrFail($id);
        $user->delete();
        return response()->json(['success' => true, 'message' => 'User deleted successfully']);
    }
}
