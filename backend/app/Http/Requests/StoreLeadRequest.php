<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = in_array($this->method(), ['PUT', 'PATCH'], true);
        $req = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => "{$req}|string|max:255",
            'phone' => "{$req}|string|max:20",
            'product' => 'nullable|string|max:255',
            'status' => 'sometimes|string|in:new,contacted,interested,confirmed,converted,rejected,follow_up',
            'assigned_to' => 'nullable|exists:users,id',
        ];
    }
}
