<?php

namespace App\Services;

use App\Services\AI\AiGateway;

class OrderExtractionService
{
    private const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    private const ENGLISH_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    private const DISTRICTS = [
        'ঢাকা' => 'Dhaka', 'dhaka' => 'Dhaka',
        'চট্টগ্রাম' => 'Chattogram', 'chittagong' => 'Chattogram', 'chattogram' => 'Chattogram', 'ctg' => 'Chattogram',
        'রাজশাহী' => 'Rajshahi', 'rajshahi' => 'Rajshahi',
        'খুলনা' => 'Khulna', 'khulna' => 'Khulna',
        'সিলেট' => 'Sylhet', 'sylhet' => 'Sylhet',
        'রংপুর' => 'Rangpur', 'rangpur' => 'Rangpur',
        'বরিশাল' => 'Barishal', 'barisal' => 'Barishal', 'barishal' => 'Barishal',
        'ময়মনসিংহ' => 'Mymensingh', 'mymensingh' => 'Mymensingh',
        'কুমিল্লা' => 'Cumilla', 'comilla' => 'Cumilla', 'cumilla' => 'Cumilla',
        'গাজীপুর' => 'Gazipur', 'gazipur' => 'Gazipur',
        'নারায়ণগঞ্জ' => 'Narayanganj', 'narayanganj' => 'Narayanganj',
        'সাভার' => 'Dhaka', 'savar' => 'Dhaka',
        'বগুড়া' => 'Bogura', 'bogra' => 'Bogura', 'bogura' => 'Bogura',
        'যশোর' => 'Jashore', 'jessore' => 'Jashore', 'jashore' => 'Jashore',
        'কক্সবাজার' => 'Cox\'s Bazar', 'coxs bazar' => 'Cox\'s Bazar', 'cox\'s bazar' => 'Cox\'s Bazar',
        'নোয়াখালী' => 'Noakhali', 'noakhali' => 'Noakhali',
        'ফেনী' => 'Feni', 'feni' => 'Feni',
        'ব্রাহ্মণবাড়িয়া' => 'Brahmanbaria', 'brahmanbaria' => 'Brahmanbaria',
        'টাঙ্গাইল' => 'Tangail', 'tangail' => 'Tangail',
        'ফরিদপুর' => 'Faridpur', 'faridpur' => 'Faridpur',
        'কুষ্টিয়া' => 'Kushtia', 'kushtia' => 'Kushtia',
        'পাবনা' => 'Pabna', 'pabna' => 'Pabna',
        'দিনাজপুর' => 'Dinajpur', 'dinajpur' => 'Dinajpur',
        'নরসিংদী' => 'Narsingdi', 'narsingdi' => 'Narsingdi',
        'সিরাজগঞ্জ' => 'Sirajganj', 'sirajganj' => 'Sirajganj',
        'চাঁদপুর' => 'Chandpur', 'chandpur' => 'Chandpur',
        'হবিগঞ্জ' => 'Habiganj', 'habiganj' => 'Habiganj',
        'মৌলভীবাজার' => 'Moulvibazar', 'moulvibazar' => 'Moulvibazar',
        'সুনামগঞ্জ' => 'Sunamganj', 'sunamganj' => 'Sunamganj',
        'সাতক্ষীরা' => 'Satkhira', 'satkhira' => 'Satkhira',
        'ঝিনাইদহ' => 'Jhenaidah', 'jhenaidah' => 'Jhenaidah',
        'নাটোর' => 'Natore', 'natore' => 'Natore',
        'নওগাঁ' => 'Naogaon', 'naogaon' => 'Naogaon',
        'জামালপুর' => 'Jamalpur', 'jamalpur' => 'Jamalpur',
        'কিশোরগঞ্জ' => 'Kishoreganj', 'kishoreganj' => 'Kishoreganj',
        'মানিকগঞ্জ' => 'Manikganj', 'manikganj' => 'Manikganj',
        'মুন্সীগঞ্জ' => 'Munshiganj', 'munshiganj' => 'Munshiganj',
        'মাদারীপুর' => 'Madaripur', 'madaripur' => 'Madaripur',
        'গোপালগঞ্জ' => 'Gopalganj', 'gopalganj' => 'Gopalganj',
        'শরীয়তপুর' => 'Shariatpur', 'shariatpur' => 'Shariatpur',
        'রাজবাড়ী' => 'Rajbari', 'rajbari' => 'Rajbari',
        'নেত্রকোনা' => 'Netrokona', 'netrokona' => 'Netrokona',
        'শেরপুর' => 'Sherpur', 'sherpur' => 'Sherpur',
        'লক্ষ্মীপুর' => 'Lakshmipur', 'lakshmipur' => 'Lakshmipur',
        'রাঙ্গামাটি' => 'Rangamati', 'rangamati' => 'Rangamati',
        'বান্দরবান' => 'Bandarban', 'bandarban' => 'Bandarban',
        'খাগড়াছড়ি' => 'Khagrachari', 'khagrachari' => 'Khagrachari',
        'চাঁপাইনবাবগঞ্জ' => 'Chapainawabganj', 'chapainawabganj' => 'Chapainawabganj',
        'জয়পুরহাট' => 'Joypurhat', 'joypurhat' => 'Joypurhat',
        'নীলফামারী' => 'Nilphamari', 'nilphamari' => 'Nilphamari',
        'লালমনিরহাট' => 'Lalmonirhat', 'lalmonirhat' => 'Lalmonirhat',
        'কুড়িগ্রাম' => 'Kurigram', 'kurigram' => 'Kurigram',
        'গাইবান্ধা' => 'Gaibandha', 'gaibandha' => 'Gaibandha',
        'ঠাকুরগাঁও' => 'Thakurgaon', 'thakurgaon' => 'Thakurgaon',
        'পঞ্চগড়' => 'Panchagarh', 'panchagarh' => 'Panchagarh',
        'বাগেরহাট' => 'Bagerhat', 'bagerhat' => 'Bagerhat',
        'নড়াইল' => 'Narail', 'narail' => 'Narail',
        'মাগুরা' => 'Magura', 'magura' => 'Magura',
        'মেহেরপুর' => 'Meherpur', 'meherpur' => 'Meherpur',
        'চুয়াডাঙ্গা' => 'Chuadanga', 'chuadanga' => 'Chuadanga',
        'পটুয়াখালী' => 'Patuakhali', 'patuakhali' => 'Patuakhali',
        'ভোলা' => 'Bhola', 'bhola' => 'Bhola',
        'পিরোজপুর' => 'Pirojpur', 'pirojpur' => 'Pirojpur',
        'ঝালকাঠি' => 'Jhalokati', 'jhalokati' => 'Jhalokati',
        'বরগুনা' => 'Barguna', 'barguna' => 'Barguna',
    ];

    public function __construct(
        private AiGateway $aiGateway,
        private CustomerService $customerService,
        private FraudRiskService $fraudRiskService,
    ) {}

    public function extract(string $text, ?string $source = null): array
    {
        // Stage 1: Deterministic pre-parser (always runs, 0ms, converts Bengali digits globally)
        $regexData = $this->parseWithRegex($text, $source);
        $method = 'regex';

        $missingCoreField = empty($regexData['customer_name'])
            || empty($regexData['phone'])
            || empty($regexData['address'])
            || empty($regexData['product_name'])
            || $regexData['price'] === null;

        // Stage 2: LLM Gateway structured extraction when unstructured or fields are missing
        if ($missingCoreField && $this->aiGateway->hasActiveProvider()) {
            $llmData = $this->parseWithLlm($text, $regexData);
            if ($llmData !== null) {
                $regexData = $this->mergeExtraction($regexData, $llmData['data']);
                $method = 'hybrid_' . $llmData['provider'];
            }
        }

        // Normalize phone & build items array
        $regexData['phone'] = $this->fraudRiskService->normalizePhone($regexData['phone']);

        if (empty($regexData['items']) && ! empty($regexData['product_name'])) {
            $unitPrice = ($regexData['price'] !== null && $regexData['quantity'] > 0)
                ? round((float) $regexData['price'] / $regexData['quantity'], 2)
                : null;
            $regexData['items'] = [[
                'product_name' => $regexData['product_name'],
                'variant' => null,
                'quantity' => $regexData['quantity'],
                'unit_price' => $unitPrice,
            ]];
        }

        // Confidence scoring per field
        $confidenceByField = $this->scoreConfidence($regexData, str_starts_with($method, 'hybrid_'));
        $overallConfidence = round(array_sum($confidenceByField) / max(1, count($confidenceByField)), 2);

        // Stage 3: Duplicate customer match & COD Fraud Risk assessment
        $existingCustomer = null;
        if (! empty($regexData['phone'])) {
            $existingCustomer = $this->customerService->checkDuplicate([
                'phone' => $regexData['phone'],
                'customer_name' => $regexData['customer_name'],
                'address' => $regexData['address'],
            ]);
        }

        $riskAssessment = $this->fraudRiskService->assess(
            phone: $regexData['phone'],
            address: $regexData['address'],
            orderPrice: $regexData['price'] !== null ? (float) $regexData['price'] : null,
            customer: $existingCustomer,
        );

        return array_merge($regexData, [
            'extraction_method' => $method,
            'confidence_by_field' => $confidenceByField,
            'overall_confidence' => $overallConfidence,
            'existing_customer' => $existingCustomer ? [
                'id' => $existingCustomer->id,
                'customer_name' => $existingCustomer->customer_name,
                'phone' => $existingCustomer->phone,
                'address' => $existingCustomer->address,
                'district' => $existingCustomer->district,
                'risk_score' => $existingCustomer->risk_score,
                'risk_level' => $existingCustomer->risk_level,
            ] : null,
            'risk_assessment' => $riskAssessment,
        ]);
    }

    private function parseWithRegex(string $rawText, ?string $explicitSource = null): array
    {
        $text = $this->convertBengaliToEnglish($rawText);

        $result = [
            'customer_name' => null,
            'phone' => null,
            'address' => null,
            'area' => null,
            'district' => null,
            'product_name' => null,
            'quantity' => 1,
            'price' => null,
            'items' => [],
            'order_notes' => null,
            'payment_method_hint' => null,
            'source' => $explicitSource ?: $this->guessSource($text),
        ];

        // Phone
        $phonePatterns = [
            '/(?:মোবাইল|ফোন|phone|mobile|tel|contact|নম্বর|number)[:\s-]*((?:\+?88)?01[3-9][\d\s-]{8,11})/iu',
            '/(\+?8801[3-9]\d{8})/u',
            '/\b(01[3-9]\d{8})\b/u',
        ];
        foreach ($phonePatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['phone'] = $this->fraudRiskService->normalizePhone($matches[1]);
                break;
            }
        }

        // Price
        $pricePatterns = [
            '/(?:মূল্য|দাম|মোট|total|price|cost|amount)[:\s-]*(?:৳|Tk\.?|BDT)?\s*([0-9][0-9,\.]*)/iu',
            '/(?:৳|Tk\.?|BDT)\s*([0-9][0-9,\.]*)/iu',
            '/([0-9][0-9,\.]*)\s*(?:টাকা|taka|tk|bdt)/iu',
        ];
        foreach ($pricePatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['price'] = (float) str_replace(',', '', $matches[1]);
                break;
            }
        }

        // Quantity
        $qtyPatterns = [
            '/(?:পরিমাণ|quantity|qty|সংখ্যা)[:\s-]*(\d+)/iu',
            '/\bx\s*(\d+)\b/i',
            '/(\d+)\s*(?:টি|টা|pcs?|pieces?|units?|পিচ|পিস)/iu',
        ];
        foreach ($qtyPatterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                $result['quantity'] = max(1, (int) $matches[1]);
                break;
            }
        }

        // Address (keep full line including comma-separated area/district)
        if (preg_match('/(?:ঠিকানা|address|location|বাসা)[:\s-]*(.+)/iu', $text, $matches)) {
            $result['address'] = trim($matches[1]);
        }

        // District (explicit label first, then scan all 64 districts in Bengali/English)
        if (preg_match('/(?:জেলা|district)[:\s-]*([^\n,]+)/iu', $text, $matches)) {
            $rawDistrict = trim($matches[1]);
            $result['district'] = self::DISTRICTS[mb_strtolower($rawDistrict)] ?? $rawDistrict;
        } else {
            $lowerText = mb_strtolower($text);
            foreach (self::DISTRICTS as $needle => $canonical) {
                if (str_contains($lowerText, mb_strtolower($needle))) {
                    $result['district'] = $canonical;
                    break;
                }
            }
        }

        // Customer name
        if (preg_match('/(?:নাম|name|customer)[:\s-]*([^\n]+)/iu', $text, $matches)) {
            $result['customer_name'] = trim($matches[1]);
        }

        // Product name
        if (preg_match('/(?:পণ্য|product|item|সামগ্রী|অর্ডার)[:\s-]*([^\n]+)/iu', $text, $matches)) {
            $product = trim($matches[1]);
            $product = preg_replace('/\s*x\s*\d+\s*$/i', '', $product);
            $result['product_name'] = trim((string) $product);
        }

        // Notes
        if (preg_match('/(?:নোট|note|notes|remark|মন্তব্য)[:\s-]*([^\n]+)/iu', $text, $matches)) {
            $result['order_notes'] = trim($matches[1]);
        }

        // Payment hint
        $lower = mb_strtolower($text);
        if (str_contains($lower, 'bkash') || str_contains($lower, 'বিকাশ')) {
            $result['payment_method_hint'] = 'bkash';
        } elseif (str_contains($lower, 'nagad') || str_contains($lower, 'নগদ')) {
            $result['payment_method_hint'] = 'nagad';
        } elseif (str_contains($lower, 'cod') || str_contains($lower, 'cash on')) {
            $result['payment_method_hint'] = 'cod';
        }

        return $result;
    }

    private function parseWithLlm(string $text, array $regexHints): ?array
    {
        $systemPrompt = <<<'PROMPT'
You are an expert e-commerce order extraction assistant for Bangladesh social commerce (Messenger, WhatsApp, Facebook).
Understand Bengali, English, and Banglish (Bengali written in Latin script).
Return ONLY a valid JSON object with these keys:
- customer_name (string|null)
- phone (string|null, normalized to 01XXXXXXXXX if BD mobile)
- address (string|null)
- area (string|null)
- district (string|null, canonical English name of Bangladesh district)
- product_name (string|null, primary product name or summary)
- quantity (integer, total quantity, min 1)
- price (number|null, total order price in BDT)
- items (array of {product_name, variant, quantity, unit_price})
- order_notes (string|null)
- payment_method_hint ("cod"|"bkash"|"nagad"|null)
Do not hallucinate missing values; return null when genuinely absent.
PROMPT;

        $response = $this->aiGateway->generateJson(
            feature: 'order_extraction',
            systemPrompt: $systemPrompt,
            userPrompt: "Message text:\n{$text}\n\nRegex pre-parse hints (verify/correct if needed):\n" . json_encode($regexHints),
        );

        if (! $response || ! is_array($response->json)) {
            return null;
        }

        return [
            'provider' => $response->provider,
            'data' => $response->json,
        ];
    }

    private function mergeExtraction(array $base, array $llm): array
    {
        $scalarKeys = [
            'customer_name', 'phone', 'address', 'area', 'district',
            'product_name', 'price', 'order_notes', 'payment_method_hint',
        ];

        foreach ($scalarKeys as $key) {
            if (($base[$key] === null || $base[$key] === '') && isset($llm[$key]) && $llm[$key] !== '') {
                $base[$key] = $llm[$key];
            }
        }

        if (! empty($llm['items']) && is_array($llm['items'])) {
            $base['items'] = $llm['items'];
        }

        if (isset($llm['quantity']) && is_numeric($llm['quantity']) && (int) $llm['quantity'] > 0 && $base['quantity'] === 1) {
            $base['quantity'] = (int) $llm['quantity'];
        }

        return $base;
    }

    private function scoreConfidence(array $data, bool $usedLlm): array
    {
        $boost = $usedLlm ? 0.08 : 0.0;

        return [
            'customer_name' => ! empty($data['customer_name']) ? min(0.99, 0.85 + $boost) : 0.0,
            'phone' => (! empty($data['phone']) && preg_match('/^01[3-9]\d{8}$/', $data['phone'])) ? 0.99 : (! empty($data['phone']) ? 0.55 : 0.0),
            'address' => ! empty($data['address']) ? (mb_strlen($data['address']) >= 10 ? min(0.97, 0.85 + $boost) : 0.6) : 0.0,
            'district' => ! empty($data['district']) ? 0.95 : 0.0,
            'product_name' => ! empty($data['product_name']) ? min(0.96, 0.82 + $boost) : 0.0,
            'quantity' => $data['quantity'] >= 1 ? 0.9 : 0.0,
            'price' => $data['price'] !== null ? min(0.96, 0.85 + $boost) : 0.0,
        ];
    }

    private function guessSource(string $text): string
    {
        $lower = mb_strtolower($text);
        if (str_contains($lower, 'whatsapp')) {
            return 'whatsapp';
        }
        if (str_contains($lower, 'messenger') || str_contains($lower, 'inbox')) {
            return 'messenger';
        }
        if (str_contains($lower, 'facebook') || str_contains($lower, 'fb')) {
            return 'facebook';
        }
        return 'manual';
    }

    private function convertBengaliToEnglish(string $text): string
    {
        return str_replace(self::BENGALI_DIGITS, self::ENGLISH_DIGITS, $text);
    }
}
