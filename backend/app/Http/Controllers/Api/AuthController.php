<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $authService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->login(
            $request->validated('email'),
            $request->validated('password')
        );

        return response()->json($result, $result['status'] ?? ($result['success'] ? 200 : 401));
    }

    public function logout(Request $request): JsonResponse
    {
        $result = $this->authService->logout($request->user());
        return response()->json($result);
    }

    public function refresh(Request $request): JsonResponse
    {
        $result = $this->authService->refreshToken($request->user());
        return response()->json($result);
    }

    public function me(Request $request): JsonResponse
    {
        $result = $this->authService->me($request->user());
        return response()->json($result);
    }
}
