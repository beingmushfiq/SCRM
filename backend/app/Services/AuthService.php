<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Auth;

class AuthService
{
    public function login(string $email, string $password): array
    {
        if (! Auth::attempt(['email' => $email, 'password' => $password])) {
            return [
                'success' => false,
                'status' => 401,
                'message' => 'Invalid credentials',
            ];
        }

        /** @var User $user */
        $user = Auth::user();

        if ($user->status !== 'active') {
            Auth::logout();

            return [
                'success' => false,
                'status' => 403,
                'message' => 'Account is inactive or suspended. Please contact your administrator.',
            ];
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return [
            'success' => true,
            'status' => 200,
            'message' => 'Login successful',
            'data' => [
                'user' => $user->load(['tenant', 'attendance' => function ($q) {
                    $q->whereDate('date', today())->latest();
                }]),
                'token' => $token,
            ],
        ];
    }

    public function logout(User $user): array
    {
        $user->currentAccessToken()?->delete();

        return [
            'success' => true,
            'message' => 'Logged out successfully',
        ];
    }

    public function refreshToken(User $user): array
    {
        $user->currentAccessToken()?->delete();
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
            'data' => $user->load(['tenant', 'attendance' => function ($q) {
                $q->whereDate('date', today())->latest();
            }]),
        ];
    }
}
