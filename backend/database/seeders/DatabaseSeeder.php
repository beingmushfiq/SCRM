<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\CallLog;
use App\Models\Customer;
use App\Models\Lead;
use App\Models\Order;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create Admin User
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@scrm.com',
            'phone' => '01700000000',
            'password' => Hash::make('admin123'),
            'role' => 'admin',
            'status' => 'active',
            'shift' => 'morning',
        ]);

        // Create Agent Users
        $agent1 = User::create([
            'name' => 'Rahim Ahmed',
            'email' => 'agent1@scrm.com',
            'phone' => '01711111111',
            'password' => Hash::make('password'),
            'role' => 'agent',
            'status' => 'active',
            'shift' => 'morning',
        ]);

        $agent2 = User::create([
            'name' => 'Karim Hassan',
            'email' => 'agent2@scrm.com',
            'phone' => '01722222222',
            'password' => Hash::make('password'),
            'role' => 'agent',
            'status' => 'active',
            'shift' => 'evening',
        ]);

        // Create Telesales Users
        $telesales1 = User::create([
            'name' => 'Fatima Begum',
            'email' => 'telesales1@scrm.com',
            'phone' => '01733333333',
            'password' => Hash::make('password'),
            'role' => 'telesales',
            'status' => 'active',
            'shift' => 'morning',
        ]);

        $telesales2 = User::create([
            'name' => 'Nadia Khan',
            'email' => 'telesales2@scrm.com',
            'phone' => '01744444444',
            'password' => Hash::make('password'),
            'role' => 'telesales',
            'status' => 'active',
            'shift' => 'evening',
        ]);

        // Create Fulfillment Users
        $fulfillment1 = User::create([
            'name' => 'Sohel Rahman',
            'email' => 'fulfillment1@scrm.com',
            'phone' => '01755555555',
            'password' => Hash::make('password'),
            'role' => 'fulfillment',
            'status' => 'active',
            'shift' => 'morning',
        ]);

        $fulfillment2 = User::create([
            'name' => 'Jamal Uddin',
            'email' => 'fulfillment2@scrm.com',
            'phone' => '01766666666',
            'password' => Hash::make('password'),
            'role' => 'fulfillment',
            'status' => 'active',
            'shift' => 'evening',
        ]);

        // Create Sample Customers
        $customers = [];
        $customerData = [
            ['customer_name' => 'Kabir Mia', 'phone' => '01810000001', 'district' => 'Dhaka', 'area' => 'Gulshan'],
            ['customer_name' => 'Rashida Khatun', 'phone' => '01810000002', 'district' => 'Dhaka', 'area' => 'Banani'],
            ['customer_name' => 'Abdur Rahim', 'phone' => '01810000003', 'district' => 'Chittagong', 'area' => 'Agrabad'],
            ['customer_name' => 'Salma Begum', 'phone' => '01810000004', 'district' => 'Sylhet', 'area' => 'Zindabazar'],
            ['customer_name' => 'Mohammad Ali', 'phone' => '01810000005', 'district' => 'Rajshahi', 'area' => 'Boalia'],
            ['customer_name' => 'Nasrin Akter', 'phone' => '01810000006', 'district' => 'Khulna', 'area' => 'Sonadanga'],
            ['customer_name' => 'Habibur Rahman', 'phone' => '01810000007', 'district' => 'Dhaka', 'area' => 'Dhanmondi'],
            ['customer_name' => 'Ayesha Siddiqua', 'phone' => '01810000008', 'district' => 'Chittagong', 'area' => 'Nasirabad'],
            ['customer_name' => 'Mizanur Rahman', 'phone' => '01810000009', 'district' => 'Dhaka', 'area' => 'Uttara'],
            ['customer_name' => 'Sharmin Sultana', 'phone' => '01810000010', 'district' => 'Comilla', 'area' => 'Kandirpar'],
            ['customer_name' => 'Anowar Hossain', 'phone' => '01810000011', 'district' => 'Dhaka', 'area' => 'Motijheel'],
            ['customer_name' => 'Roksana Ara', 'phone' => '01810000012', 'district' => 'Barishal', 'area' => 'Sadar'],
            ['customer_name' => 'Shahjahan Ali', 'phone' => '01810000013', 'district' => 'Rangpur', 'area' => 'Kalibari'],
            ['customer_name' => 'Monira Khatun', 'phone' => '01810000014', 'district' => 'Mymensingh', 'area' => 'Ganginarpar'],
            ['customer_name' => 'Zahirul Islam', 'phone' => '01810000015', 'district' => 'Dhaka', 'area' => 'Mirpur'],
        ];

        foreach ($customerData as $index => $data) {
            $data['created_by'] = $agent1->id;
            $data['address'] = 'House ' . ($index + 1) . ', Road ' . ($index + 5) . ', ' . $data['area'];
            $customers[] = Customer::create($data);
        }

        // Create Sample Orders
        $products = ['Premium Widget', 'Smart Device', 'Deluxe Package', 'Basic Kit', 'Pro Bundle', 'Ultra Set'];
        $sources = ['manual', 'facebook', 'whatsapp', 'messenger', 'website', 'phone'];
        $statuses = ['new', 'confirmed', 'processing', 'packed', 'shipped', 'delivered'];

        for ($i = 0; $i < 20; $i++) {
            $customer = $customers[array_rand($customers)];
            Order::create([
                'customer_id' => $customer->id,
                'product_name' => $products[array_rand($products)],
                'quantity' => rand(1, 5),
                'price' => rand(500, 5000),
                'order_notes' => $i % 3 === 0 ? 'Handle with care' : null,
                'status' => $statuses[array_rand($statuses)],
                'assigned_agent' => $i % 2 === 0 ? $agent1->id : $agent2->id,
                'assigned_fulfillment' => $i % 2 === 0 ? $fulfillment1->id : $fulfillment2->id,
                'source' => $sources[array_rand($sources)],
                'created_at' => Carbon::now()->subDays(rand(0, 30)),
            ]);
        }

        // Create Sample Leads
        $leadData = [
            ['name' => 'Lead One', 'phone' => '01910000001', 'product' => 'Premium Widget'],
            ['name' => 'Lead Two', 'phone' => '01910000002', 'product' => 'Smart Device'],
            ['name' => 'Lead Three', 'phone' => '01910000003', 'product' => 'Deluxe Package'],
            ['name' => 'Lead Four', 'phone' => '01910000004', 'product' => 'Basic Kit'],
            ['name' => 'Lead Five', 'phone' => '01910000005', 'product' => 'Pro Bundle'],
            ['name' => 'Lead Six', 'phone' => '01910000006', 'product' => 'Ultra Set'],
            ['name' => 'Lead Seven', 'phone' => '01910000007', 'product' => 'Premium Widget'],
            ['name' => 'Lead Eight', 'phone' => '01910000008', 'product' => 'Smart Device'],
        ];

        $leads = [];
        foreach ($leadData as $index => $data) {
            $data['status'] = ['new', 'contacted', 'interested', 'confirmed'][$index % 4];
            $data['assigned_to'] = $index % 2 === 0 ? $telesales1->id : $telesales2->id;
            $leads[] = Lead::create($data);
        }

        // Create Sample Call Logs
        foreach ($leads as $lead) {
            CallLog::create([
                'lead_id' => $lead->id,
                'telesales_id' => $lead->assigned_to,
                'call_date' => Carbon::now()->subDays(rand(0, 7)),
                'call_duration' => rand(30, 600),
                'call_status' => ['success', 'no_response', 'follow_up', 'confirmed'][array_rand(['success', 'no_response', 'follow_up', 'confirmed'])],
                'remarks' => 'Initial contact call',
            ]);
        }

        // Create Sample Tasks
        $taskData = [
            ['title' => 'Follow up with Kabir Mia', 'priority' => 'high', 'status' => 'pending'],
            ['title' => 'Process pending orders', 'priority' => 'urgent', 'status' => 'in_progress'],
            ['title' => 'Call lead about delivery', 'priority' => 'medium', 'status' => 'completed'],
            ['title' => 'Update customer records', 'priority' => 'low', 'status' => 'pending'],
            ['title' => 'Review weekly report', 'priority' => 'high', 'status' => 'overdue'],
            ['title' => 'Train new telesales staff', 'priority' => 'medium', 'status' => 'in_progress'],
        ];

        foreach ($taskData as $index => $data) {
            Task::create(array_merge($data, [
                'assigned_to' => $index % 2 === 0 ? $agent1->id : $telesales1->id,
                'assigned_by' => $admin->id,
                'description' => 'Task description for: ' . $data['title'],
                'due_date' => Carbon::now()->addDays(rand(1, 14)),
            ]));
        }

        // Create Default Settings
        $settings = [
            ['key' => 'company_name', 'value' => 'Smart CRM', 'group' => 'general'],
            ['key' => 'currency', 'value' => 'BDT', 'group' => 'general'],
            ['key' => 'timezone', 'value' => 'Asia/Dhaka', 'group' => 'general'],
            ['key' => 'default_shift', 'value' => 'morning', 'group' => 'attendance'],
            ['key' => 'late_threshold_minutes', 'value' => '15', 'group' => 'attendance'],
            ['key' => 'min_working_hours', 'value' => '6', 'group' => 'attendance'],
            ['key' => 'order_auto_assign', 'value' => 'false', 'group' => 'orders'],
            ['key' => 'notification_enabled', 'value' => 'true', 'group' => 'notifications'],
            ['key' => 'sms_gateway', 'value' => '', 'group' => 'integrations'],
            ['key' => 'facebook_page_token', 'value' => '', 'group' => 'integrations'],
        ];

        foreach ($settings as $setting) {
            Setting::create($setting);
        }
    }
}
