<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Auth;

class AuthService
{
    public function login(string $email, string $password): array
    {
        if (!Auth::attempt(['email' => $email, 'password' => $password])) {
            return ['success' => false, 'message' => 'Invalid credentials'];
        }

        $user = Auth::user();
        $token = $user->createToken('auth-token')->plainTextToken;

        return [
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'user' => $user->load('attendance'),
                'token' => $token,
            ],
        ];
    }

    public function logout(User $user): array
    {
        $user->currentAccessToken()->delete();

        return [
            'success' => true,
            'message' => 'Logged out successfully',
        ];
    }

    public function refreshToken(User $user): array
    {
        $user->currentAccessToken()->delete();
        $token = $user->createToken('auth-token')->plainTextToken;

        return [
            'success' => true,
            'data' => [
                'token' => $token,
            ],
        ];
    }

    public function me(User $user): array
    {
        return [
            'success' => true,
            'data' => $user->load(['attendance' => function ($q) {
                $q->whereDate('date', today())->latest();
            }]),
        ];
    }
}
