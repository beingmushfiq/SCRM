<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => 'required|exists:customers,id',
            'product_name' => 'required|string|max:255',
            'quantity' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0',
            'order_notes' => 'nullable|string',
            'source' => 'nullable|string|in:manual,facebook,whatsapp,messenger,website,phone',
            'assigned_agent' => 'nullable|exists:users,id',
        ];
    }
}
