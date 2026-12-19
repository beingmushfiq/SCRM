<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = $this->route('user') ?? $this->route('id');
        $isUpdate = in_array($this->method(), ['PUT', 'PATCH'], true);
        $req = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => "{$req}|string|max:255",
            'email' => "{$req}|email|unique:users,email," . ($userId ?: 'NULL'),
            'password' => $isUpdate ? 'nullable|string|min:6' : 'required|string|min:6',
            'role' => "{$req}|string|in:admin,agent,telesales,fulfillment",
            'status' => 'sometimes|string|in:active,inactive,suspended',
            'phone' => 'nullable|string|max:20',
            'shift' => 'nullable|string|max:50',
        ];
    }
}
