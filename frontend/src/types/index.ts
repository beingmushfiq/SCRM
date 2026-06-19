// ============================================================
// User
// ============================================================

export type UserRole = 'admin' | 'agent' | 'telesales' | 'fulfillment';

export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  shift: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Attendance
// ============================================================

export type AttendanceStatus = 'present' | 'late' | 'partial' | 'absent';

export interface Attendance {
  id: string;
  userId: string;
  date: string;
  loginTime: string;
  logoutTime: string;
  totalHours: number;
  shift: string;
  status: AttendanceStatus;
}

// ============================================================
// Customer
// ============================================================

export interface Customer {
  id: string;
  customerName: string;
  phone: string;
  secondaryPhone: string;
  address: string;
  district: string;
  area: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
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

export interface Order {
  id: string;
  customerId: string;
  productName: string;
  quantity: number;
  price: number;
  orderNotes: string;
  status: OrderStatus;
  assignedAgent: string;
  assignedFulfillment: string;
  source: OrderSource;
  createdAt: string;
  updatedAt: string;
}

export interface OrderHistory {
  id: string;
  orderId: string;
  oldStatus: OrderStatus;
  newStatus: OrderStatus;
  updatedBy: string;
  updatedAt: string;
}

// ============================================================
// Return & Exchange
// ============================================================

export interface Return {
  id: string;
  orderId: string;
  reason: string;
  createdBy: string;
  status: string;
  resolution: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exchange {
  id: string;
  orderId: string;
  reason: string;
  createdBy: string;
  status: string;
  resolution: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Task
// ============================================================

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  assignedTo: string;
  assignedBy: string;
  title: string;
  description: string;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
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
  id: string;
  name: string;
  phone: string;
  product: string;
  status: LeadStatus;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
}

export type CallStatus =
  | 'success'
  | 'rejected'
  | 'no_response'
  | 'busy'
  | 'follow_up'
  | 'confirmed';

export interface CallLog {
  id: string;
  leadId: string;
  telesalesId: string;
  callDate: string;
  callDuration: number;
  callStatus: CallStatus;
  remarks: string;
  createdAt: string;
}

// ============================================================
// Notification
// ============================================================

export type NotificationStatus = 'unread' | 'read';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  status: NotificationStatus;
  createdAt: string;
}

// ============================================================
// Audit Log
// ============================================================

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  modelType: string;
  modelId: string;
  oldValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

// ============================================================
// Setting
// ============================================================

export interface Setting {
  id: string;
  key: string;
  value: string;
  group: string;
  updatedAt: string;
}

// ============================================================
// Extracted Order (AI / OCR extraction result)
// ============================================================

export interface ExtractedOrder {
  name: string;
  phone: string;
  address: string;
  product: string;
  quantity: number;
  confidence: number;
  source: string;
}

// ============================================================
// Dashboard Metrics
// ============================================================

export interface DashboardMetrics {
  totalCustomers: number;
  totalOrders: number;
  todaySales: number;
  todayCalls: number;
  pendingOrders: number;
  attendancePercentage: number;
}

// ============================================================
// API Helpers
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  last_page: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
