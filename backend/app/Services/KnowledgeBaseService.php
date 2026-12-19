<?php

namespace App\Services;

use App\Models\KnowledgeBaseEntry;
use App\Models\Product;

class KnowledgeBaseService
{
    /**
     * Hybrid MySQL RAG retrieval combining structured FAQ/Policy entries with live SKU/price/stock data.
     *
     * @return array{context_text: string, sources: array<int, array<string, mixed>>}
     */
    public function retrieveContext(int $tenantId, string $query, int $limit = 6): array
    {
        $tokens = $this->tokenize($query);
        $scored = [];

        // 1. Structured Knowledge Base entries (FAQs, policies, delivery rules)
        $entries = KnowledgeBaseEntry::withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->get();

        foreach ($entries as $entry) {
            $haystack = mb_strtolower($entry->title . ' ' . ($entry->keywords ?? '') . ' ' . $entry->content);
            $score = $this->scoreMatch($tokens, $haystack, mb_strtolower($entry->title . ' ' . ($entry->keywords ?? '')));
            if ($score > 0 || count($entries) <= 3) {
                $scored[] = [
                    'score' => $score > 0 ? $score : 0.1,
                    'source' => [
                        'type' => 'kb',
                        'id' => $entry->id,
                        'title' => $entry->title,
                        'category' => $entry->category,
                    ],
                    'line' => "[{$entry->category}] {$entry->title}: {$entry->content}",
                ];
            }
        }

        // 2. Live Product Catalog + Variants + Real-Time Stock
        $products = Product::withoutGlobalScopes()
            ->with('variants')
            ->where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->get();

        foreach ($products as $product) {
            $variantNames = $product->variants->map(fn ($v) => $v->name . ' ' . $v->sku)->implode(' ');
            $haystack = mb_strtolower($product->name . ' ' . ($product->category ?? '') . ' ' . ($product->description ?? '') . ' ' . $variantNames);
            $score = $this->scoreMatch($tokens, $haystack, mb_strtolower($product->name));

            if ($score > 0 || count($products) <= 3) {
                $variantSummary = $product->variants->map(function ($v) {
                    $status = $v->available_qty > 0 ? "{$v->available_qty} in stock" : 'OUT OF STOCK';
                    return "{$v->name} (SKU {$v->sku}): ৳{$v->price} — {$status}";
                })->implode('; ');

                $scored[] = [
                    'score' => $score > 0 ? $score : 0.1,
                    'source' => [
                        'type' => 'product',
                        'id' => $product->id,
                        'title' => $product->name,
                        'category' => $product->category ?? 'catalog',
                    ],
                    'line' => "[product] {$product->name}: {$variantSummary}",
                ];
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($scored, 0, $limit);

        return [
            'context_text' => implode("\n", array_column($top, 'line')),
            'sources' => array_column($top, 'source'),
        ];
    }

    /**
     * @return array<int, string>
     */
    private function tokenize(string $text): array
    {
        $clean = mb_strtolower($text);
        $parts = preg_split('/[\s,.\-?!:;()\/]+/u', $clean) ?: [];

        $stop = ['the', 'is', 'are', 'a', 'an', 'of', 'to', 'in', 'for', 'and', 'ki', 'koto', 'ache', 'chai', 'vai', 'bhai'];
        return array_values(array_unique(array_filter(
            $parts,
            fn ($t) => mb_strlen($t) >= 2 && ! in_array($t, $stop, true)
        )));
    }

    /**
     * @param  array<int, string>  $tokens
     */
    private function scoreMatch(array $tokens, string $haystack, string $boostedField): float
    {
        if (empty($tokens)) {
            return 0.0;
        }

        $score = 0.0;
        foreach ($tokens as $tok) {
            if (str_contains($boostedField, $tok)) {
                $score += 3.0;
            } elseif (str_contains($haystack, $tok)) {
                $score += 1.0;
            }
        }

        return $score;
    }
}
