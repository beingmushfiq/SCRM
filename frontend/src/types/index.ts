// ============================================================
// User & Tenant
// ============================================================

export type UserRole = 'admin' | 'agent' | 'telesales' | 'fulfillment';

export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface Tenant {
  id: number;
  name: string;
  slug: string;
  plan: string;
  status: string;
  currency: string;
  timezone: string;
  ai_budget_monthly_usd?: number;
}

export interface User {
  id: number;
  tenant_id?: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status: UserStatus;
  shift?: string | null;
  tenant?: Tenant;
  created_at: string;
  updated_at: string;
}

export interface AssigneeOption {
  id: number;
  name: string;
  role: UserRole;
  shift?: string | null;
}

// ============================================================
// Attendance
// ============================================================

export type AttendanceStatus = 'present' | 'late' | 'partial' | 'absent';

export interface Attendance {
  id: number;
  user_id: number;
  user?: User;
  date: string;
  login_time?: string | null;
  logout_time?: string | null;
  total_hours?: number | null;
  shift?: string | null;
  status: AttendanceStatus;
}

// ============================================================
// Risk Assessment (COD Fraud & Return Shield)
// ============================================================

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactor {
  code: string;
  label: string;
  points: number;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  factors: RiskFactor[];
  recommendation?: string;
}

// ============================================================
// Customer
// ============================================================

export interface Customer {
  id: number;
  customer_name: string;
  phone: string;
  secondary_phone?: string | null;
  address?: string | null;
  district?: string | null;
  area?: string | null;
  created_by?: number | null;
  risk_score?: number;
  risk_level?: RiskLevel;
  risk_factors?: RiskFactor[];
  delivery_success_rate?: number | null;
  orders?: Order[];
  creator?: User;
  created_at: string;
  updated_at: string;
}

export interface TimelineEvent {
  id: string;
  entity_id: number;
  type: 'order' | 'status_change' | 'return' | 'exchange' | 'call';
  title: string;
  description: string;
  status?: string;
  risk_level?: RiskLevel;
  created_at: string;
}

// ============================================================
// Order
// ============================================================

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'hold'
  | 'cancelled'
  | 'returned'
  | 'exchanged';

export type OrderSource =
  | 'manual'
  | 'facebook'
  | 'whatsapp'
  | 'messenger'
  | 'website'
  | 'phone';

export interface OrderItem {
  product_name: string;
  variant?: string | null;
  quantity: number;
  unit_price?: number | null;
}

export interface Order {
  id: number;
  customer_id: number;
  customer?: Customer;
  product_name: string;
  quantity: number;
  price: number;
  order_notes?: string | null;
  status: OrderStatus;
  assigned_agent?: number | null;
  assigned_fulfillment?: number | null;
  agent?: User;
  fulfillment?: User;
  source: OrderSource;
  risk_score?: number;
  risk_level?: RiskLevel;
  risk_factors?: RiskFactor[];
  extracted_items?: OrderItem[] | null;
  histories?: OrderHistory[];
  return?: ReturnOrder | null;
  exchange?: Exchange | null;
  created_at: string;
  updated_at: string;
}

export interface OrderHistory {
  id: number;
  order_id: number;
  old_status: OrderStatus;
  new_status: OrderStatus;
  updated_by?: number | null;
  updater?: User;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Return & Exchange
// ============================================================

export interface ReturnOrder {
  id: number;
  order_id: number;
  order?: Order;
  reason: string;
  created_by?: number | null;
  creator?: User;
  status: string;
  resolution?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Exchange {
  id: number;
  order_id: number;
  order?: Order;
  reason: string;
  created_by?: number | null;
  creator?: User;
  status: string;
  resolution?: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Task
// ============================================================

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  assigned_to: number;
  assigned_by?: number | null;
  assignee?: User;
  assigner?: User;
  title: string;
  description?: string | null;
  due_date?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Lead & Call Log
// ============================================================

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'confirmed'
  | 'converted'
  | 'rejected'
  | 'follow_up';

export interface Lead {
  id: number;
  name: string;
  phone: string;
  product?: string | null;
  status: LeadStatus;
  assigned_to?: number | null;
  assignee?: User;
  score?: number;
  temperature?: 'cold' | 'warm' | 'hot';
  score_factors?: { code: string; label: string; points: number }[] | null;
  scored_at?: string | null;
  call_logs?: CallLog[];
  created_at: string;
  updated_at: string;
}

export type CallStatus =
  | 'success'
  | 'rejected'
  | 'no_response'
  | 'busy'
  | 'follow_up'
  | 'confirmed';

export interface CallLog {
  id: number;
  lead_id: number;
  lead?: Lead;
  telesales_id: number;
  telesales?: User;
  call_date: string;
  call_duration: number;
  call_status: CallStatus;
  remarks?: string | null;
  transcript?: string | null;
  ai_summary?: string | null;
  sentiment?: 'positive' | 'neutral' | 'negative' | null;
  objections?: string[] | null;
  next_best_action?: string | null;
  analyzed_at?: string | null;
  created_at: string;
}

// ============================================================
// Notification
// ============================================================

export type NotificationStatus = 'unread' | 'read';

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  status: NotificationStatus;
  created_at: string;
}

// ============================================================
// Audit Log
// ============================================================

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user?: User;
  action: string;
  model_type?: string | null;
  model_id?: number | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

// ============================================================
// Setting & AI Settings
// ============================================================

export interface Setting {
  id: number;
  key: string;
  value: string | null;
  group: string;
  updated_at?: string;
}

export interface AiProviderConfig {
  id: number;
  provider: 'gemini' | 'openai' | 'anthropic' | 'ollama';
  model: string;
  base_url?: string | null;
  is_default: boolean;
  is_active: boolean;
  priority: number;
  has_api_key: boolean;
  updated_at?: string;
}

export interface AiUsageLog {
  id: number;
  feature: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  latency_ms: number;
  status: string;
  error_message?: string | null;
  created_at: string;
}

// ============================================================
// Extracted Order (Hybrid Regex + LLM Gateway)
// ============================================================

export interface ExtractedOrder {
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  area?: string | null;
  district?: string | null;
  product_name: string | null;
  quantity: number;
  price: number | null;
  items: OrderItem[];
  order_notes?: string | null;
  payment_method_hint?: string | null;
  source: OrderSource;
  extraction_method: string;
  confidence_by_field: Record<string, number>;
  overall_confidence: number;
  existing_customer?: {
    id: number;
    customer_name: string;
    phone: string;
    address?: string | null;
    district?: string | null;
    risk_score?: number;
    risk_level?: RiskLevel;
  } | null;
  risk_assessment: RiskAssessment;
}

// ============================================================
// API Helpers
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  current_page: number;
  per_page: number;
  last_page: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// ============================================================
// Phase 3: Inventory, Inbox, Shipments, Payments, Integrations
// ============================================================

export interface ProductVariant {
  id: number;
  product_id: number;
  sku: string;
  name: string;
  price: number;
  cogs: number;
  stock_qty: number;
  reserved_qty: number;
  available_qty: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  is_active: boolean;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  category?: string | null;
  description?: string | null;
  is_active: boolean;
  variants: ProductVariant[];
  created_at: string;
}

export interface StockMovement {
  id: number;
  product_variant_id: number;
  order_id?: number | null;
  type: string;
  quantity: number;
  balance_after: number;
  note?: string | null;
  created_at: string;
}

export interface ConversationMessage {
  id: number;
  conversation_id: number;
  direction: 'inbound' | 'outbound';
  body: string;
  media_url?: string | null;
  ai_generated: boolean;
  is_internal?: boolean;
  created_at: string;
}

export interface Conversation {
  id: number;
  customer_id?: number | null;
  customer?: Customer | null;
  channel: 'messenger' | 'whatsapp' | 'instagram' | 'webchat';
  external_thread_id: string;
  contact_name?: string | null;
  contact_handle?: string | null;
  status: 'open' | 'pending' | 'resolved';
  unread_count: number;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  first_response_due_at?: string | null;
  first_responded_at?: string | null;
  sla_breached?: boolean;
  messages?: ConversationMessage[];
}

export interface Shipment {
  id: number;
  order_id: number;
  provider: 'steadfast' | 'pathao' | 'redx';
  consignment_id?: string | null;
  tracking_code?: string | null;
  status: string;
  cod_amount: number;
  delivery_charge: number;
  is_sandbox: boolean;
  synced_at?: string | null;
}

export interface Payment {
  id: number;
  order_id: number;
  order?: Order;
  provider: string;
  type: string;
  amount: number;
  status: string;
  transaction_id?: string | null;
  payment_url?: string | null;
  is_sandbox: boolean;
  paid_at?: string | null;
  reconciled_at?: string | null;
  created_at: string;
}

export interface IntegrationItem {
  category: 'courier' | 'channel' | 'payment';
  provider: string;
  is_active: boolean;
  sandbox: boolean;
  has_credentials: boolean;
  has_webhook_secret: boolean;
  webhook_url: string;
  last_synced_at?: string | null;
}

// ============================================================
// Phase 4: Workflows & Autonomous AI Agents
// ============================================================

export interface WorkflowCondition {
  field: string;
  operator: string;
  value: string;
}

export interface WorkflowAction {
  type: string;
  config: Record<string, unknown>;
}

export interface Workflow {
  id: number;
  name: string;
  description?: string | null;
  trigger_event: string;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  is_active: boolean;
  run_count: number;
  last_run_at?: string | null;
  created_at: string;
}

export interface WorkflowRun {
  id: number;
  workflow_id: number;
  trigger_event: string;
  is_dry_run: boolean;
  status: string;
  actions_log: { type: string; status: string; detail?: string; error?: string }[];
  created_at: string;
}

export interface AiAgentSession {
  id: number;
  order_id: number;
  order?: Order;
  agent_type: string;
  status: 'pending' | 'awaiting_reply' | 'confirmed' | 'cancelled' | 'escalated';
  confidence?: number | null;
  confidence_threshold: number;
  attempts: number;
  last_message?: string | null;
  parsed_intent?: { intent?: string; confidence?: number; method?: string } | null;
  escalation_reason?: string | null;
  created_at: string;
}

// ============================================================
// Phase 6: RAG Knowledge Base, Social Comments & Canned Macros
// ============================================================

export interface KnowledgeBaseEntry {
  id: number;
  category: 'faq' | 'policy' | 'delivery' | 'product_note';
  title: string;
  content: string;
  keywords?: string | null;
  is_active: boolean;
}

export interface CannedResponse {
  id: number;
  shortcut: string;
  title: string;
  body: string;
  category?: string | null;
}

export interface SocialComment {
  id: number;
  platform: 'facebook' | 'instagram';
  external_comment_id: string;
  author_name?: string | null;
  body: string;
  public_reply?: string | null;
  private_dm?: string | null;
  conversation_id?: number | null;
  reply_status: string;
  is_sandbox: boolean;
  replied_at?: string | null;
}
