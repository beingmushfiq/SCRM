<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(
        private InventoryService $inventoryService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Product::with('variants');
        if ($search = $request->query('search')) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('category', 'like', "%{$search}%"));
        }

        return response()->json(['success' => true, 'data' => $query->latest()->paginate((int) ($request->query('per_page', 20)))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'nullable|string|max:100',
            'description' => 'nullable|string',
            'sku' => 'nullable|string|max:80',
            'price' => 'nullable|numeric|min:0',
            'cogs' => 'nullable|numeric|min:0',
            'stock_qty' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
        ]);

        $product = Product::create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']) . '-' . Str::lower(Str::random(4)),
            'category' => $data['category'] ?? null,
            'description' => $data['description'] ?? null,
            'is_active' => true,
        ]);

        $sku = $data['sku'] ?? ('SKU-' . strtoupper(Str::random(6)));
        $variant = $product->variants()->create([
            'tenant_id' => $product->tenant_id,
            'sku' => $sku,
            'name' => 'Default',
            'price' => $data['price'] ?? 0,
            'cogs' => $data['cogs'] ?? 0,
            'stock_qty' => 0,
            'low_stock_threshold' => $data['low_stock_threshold'] ?? 5,
        ]);

        if (! empty($data['stock_qty']) && $data['stock_qty'] > 0) {
            $this->inventoryService->adjustStock($variant->id, (int) $data['stock_qty'], 'in', null, 'Initial stock');
        }

        return response()->json(['success' => true, 'data' => $product->load('variants')], 201);
    }

    public function show(int $id): JsonResponse
    {
        return response()->json(['success' => true, 'data' => Product::with('variants.movements')->findOrFail($id)]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $product = Product::findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'category' => 'nullable|string|max:100',
            'description' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);
        $product->update($data);

        return response()->json(['success' => true, 'data' => $product->load('variants')]);
    }

    public function destroy(int $id): JsonResponse
    {
        Product::findOrFail($id)->delete();

        return response()->json(['success' => true, 'message' => 'Product deleted']);
    }

    public function addVariant(Request $request, int $productId): JsonResponse
    {
        $product = Product::findOrFail($productId);
        $data = $request->validate([
            'sku' => 'required|string|max:80',
            'name' => 'required|string|max:120',
            'price' => 'required|numeric|min:0',
            'cogs' => 'nullable|numeric|min:0',
            'stock_qty' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
        ]);

        $variant = $product->variants()->create([
            'tenant_id' => $product->tenant_id,
            'sku' => $data['sku'],
            'name' => $data['name'],
            'price' => $data['price'],
            'cogs' => $data['cogs'] ?? 0,
            'stock_qty' => 0,
            'low_stock_threshold' => $data['low_stock_threshold'] ?? 5,
        ]);

        if (! empty($data['stock_qty']) && $data['stock_qty'] > 0) {
            $this->inventoryService->adjustStock($variant->id, (int) $data['stock_qty'], 'in', null, 'Initial variant stock');
        }

        return response()->json(['success' => true, 'data' => $variant->fresh()], 201);
    }

    public function adjustStock(Request $request, int $variantId): JsonResponse
    {
        $data = $request->validate([
            'quantity' => 'required|integer|not_in:0',
            'type' => 'required|string|in:in,out,adjustment,return_restock',
            'note' => 'nullable|string|max:255',
        ]);

        $movement = $this->inventoryService->adjustStock(
            variantId: $variantId,
            qtyDelta: (int) $data['quantity'],
            type: $data['type'],
            note: $data['note'] ?? null,
        );

        return response()->json([
            'success' => true,
            'data' => [
                'movement' => $movement,
                'variant' => ProductVariant::findOrFail($variantId),
            ],
        ]);
    }

    public function movements(int $variantId): JsonResponse
    {
        $variant = ProductVariant::findOrFail($variantId);

        return response()->json([
            'success' => true,
            'data' => $variant->movements()->with('user')->latest('created_at')->paginate(30),
        ]);
    }
}
