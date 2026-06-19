<?php

namespace App\Services;

class OrderExtractionService
{
    public function extract(string $text): array
    {
        $result = [
            'customer_name' => null,
            'phone' => null,
            'address' => null,
            'district' => null,
            'product_name' => null,
            'quantity' => 1,
            'price' => null,
            'order_notes' => null,
        ];

        // Extract phone numbers (Bengali and English)
        $phonePatterns = [
            '/(?:মোবাইল|ফোন|phone|mobile|tel|contact|নম্বর)[:\s]*([0-9]{11})/i',
            '/\b(01[3-9]\d{8})\b/',
            '/\b(\+?8801[3-9]\d{8})\b/',
        ];

        foreach ($phonePatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['phone'] = $matches[1];
                break;
            }
        }

        // Extract price (Bengali and English)
        $pricePatterns = [
            '/(?:মূল্য|দাম|price|cost|টাকা|taka|tk)[:\s]*(?:৳)?\s*([০-৯0-9,\.]+)/i',
            '/(?:৳|Tk\.?|BDT)\s*([০-৯0-9,\.]+)/i',
            '/([০-৯0-9,]+)\s*(?:টাকা|taka|tk)/i',
        ];

        foreach ($pricePatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $price = $this->convertBengaliToEnglish($matches[1]);
                $result['price'] = (float) str_replace(',', '', $price);
                break;
            }
        }

        // Extract quantity
        $qtyPatterns = [
            '/(?:পরিমাণ|quantity|qty|সংখ্যা)[:\s]*(\d+)/i',
            '/(\d+)\s*(?:টি|pcs?|pieces?|units?)/i',
        ];

        foreach ($qtyPatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['quantity'] = (int) $matches[1];
                break;
            }
        }

        // Extract address
        $addressPatterns = [
            '/(?:ঠিকানা|address|location)[:\s]*([^\n,]+)/i',
        ];

        foreach ($addressPatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['address'] = trim($matches[1]);
                break;
            }
        }

        // Extract district
        $districtPatterns = [
            '/(?:জেলা|district)[:\s]*([^\n,]+)/i',
            '/(?:ঢাকা|চট্টগ্রাম|রাজশাহী|খুলনা|সিলেট|রংপুর|বরিশাল|ময়মনসিংহ)/i',
        ];

        foreach ($districtPatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['district'] = trim($matches[1] ?? $matches[0]);
                break;
            }
        }

        // Extract customer name
        $namePatterns = [
            '/(?:নাম|name)[:\s]*([^\n,]+)/i',
        ];

        foreach ($namePatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['customer_name'] = trim($matches[1]);
                break;
            }
        }

        // Extract product name
        $productPatterns = [
            '/(?:পণ্য|product|item|সামগ্রী)[:\s]*([^\n,]+)/i',
        ];

        foreach ($productPatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['product_name'] = trim($matches[1]);
                break;
            }
        }

        return $result;
    }

    private function convertBengaliToEnglish(string $text): string
    {
        $bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        $englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        return str_replace($bengaliDigits, $englishDigits, $text);
    }
}
