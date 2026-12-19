<?php

namespace App\Http\Requests;

use App\Enums\OrderStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => 'sometimes|exists:customers,id',
            'product_name' => 'sometimes|string|max:255',
            'quantity' => 'sometimes|integer|min:1',
            'price' => 'sometimes|numeric|min:0',
            'order_notes' => 'nullable|string',
            'status' => ['sometimes', Rule::enum(OrderStatus::class)],
            'source' => 'sometimes|string|in:manual,facebook,whatsapp,messenger,website,phone',
            'assigned_agent' => 'nullable|exists:users,id',
            'assigned_fulfillment' => 'nullable|exists:users,id',
        ];
    }
}
