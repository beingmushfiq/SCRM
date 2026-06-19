# Smart CRM & Operations Management System — Implementation Plan

## Summary

Build a full-stack CRM system with React + TypeScript + TailwindCSS + Shadcn UI frontend and Laravel + MySQL backend. The system covers 14 modules across 25+ pages with JWT authentication, role-based access control, real-time notifications, and comprehensive reporting.

---

## Phase 1: Project Scaffolding & Foundation

### Step 1.1: Initialize Frontend Project
- Scaffold React + TypeScript + Vite project
- Install dependencies: TailwindCSS, Shadcn UI, React Router, Zustand, Axios, Recharts, Lucide React, React Hook Form, Zod, date-fns, sonner
- Configure TailwindCSS with custom theme (navy/blue color palette, Plus Jakarta Sans + DM Sans fonts)
- Set up Shadcn UI components (Button, Card, Table, Dialog, Input, Select, Badge, DropdownMenu, Sidebar)
- Configure path aliases (`@/`)

### Step 1.2: Initialize Backend Project
- Create Laravel 11 project with MySQL
- Install packages: Laravel Sanctum, Laravel WebSockets, Laravel Excel, dompdf, Intervention Image
- Configure `.env` (database, Redis, JWT settings)
- Set up database migration structure

### Step 1.3: Create Database Schema
- Run all DDL migrations from Technical Architecture document (13 tables)
- Seed admin user (`admin@scrm.com` / `admin123`)
- Seed default settings

### Step 1.4: Docker Configuration
- Create `docker-compose.yml` with services: nginx, php-fpm, mysql, redis, node (for frontend build)
- Create Dockerfiles for frontend and backend
- Configure nginx reverse proxy

---

## Phase 2: Authentication & Authorization

### Step 2.1: Backend Auth
- Create `AuthController` (login, logout, refresh, me)
- Implement JWT token generation with Laravel Sanctum
- Create `RoleMiddleware` for RBAC enforcement
- Create `AuditMiddleware` for action logging
- Define API routes in `routes/api.php`

### Step 2.2: Frontend Auth
- Create auth store (Zustand) with token management
- Create `LoginPage` component
- Implement Axios interceptors (token injection, refresh logic)
- Create `ProtectedRoute` component with role-based access
- Create auth hooks (`useAuth`, `useRole`)

### Step 2.3: Route Protection
- Set up React Router with role-based route guards
- Redirect unauthorized users to appropriate pages
- Handle token expiry and refresh flow

---

## Phase 3: Core Layout & Navigation

### Step 3.1: App Layout
- Create `AppLayout` with collapsible sidebar + top header
- Build sidebar navigation with role-based menu items
- Create header with user info, notifications bell, search
- Implement responsive behavior (sidebar collapse on tablet)

### Step 3.2: Shared Components
- `DataTable` — reusable table with sorting, filtering, pagination
- `PageHeader` — page title + breadcrumbs + action buttons
- `LoadingSpinner` — skeleton/spinner states
- `EmptyState` — no-data placeholder
- `ConfirmDialog` — confirmation modal
- `StatusBadge` — colored status indicators
- `SearchInput` — global search component

### Step 3.3: Global State
- Set up Zustand stores: `authStore`, `notificationStore`, `uiStore`
- Configure Axios base URL and default headers
- Set up WebSocket connection for real-time notifications

---

## Phase 4: Customer Management Module

### Step 4.1: Backend
- Create `CustomerController` (CRUD + duplicate check + timeline)
- Create `CustomerService` with business logic
- Create `CustomerRepository` for data access
- Implement duplicate detection (phone + name + address similarity)
- Create customer timeline aggregation

### Step 4.2: Frontend
- `CustomersList` — data table with search, filters (district, date range), quick-add
- `CustomerDetail` — profile card, order history, returns, exchanges, timeline, notes
- `CustomerForm` — create/edit modal with validation
- `DuplicateWarning` — toast/modal when duplicate detected
- `CustomerTimeline` — chronological event view

---

## Phase 5: Order Management & Extraction Engine

### Step 5.1: Backend — Orders
- Create `OrderController` (CRUD + status update)
- Create `OrderService` with status pipeline logic
- Create `OrderHistory` tracking on every status change
- Implement auto-assignment to fulfillment users

### Step 5.2: Backend — Order Extraction
- Create `OrderExtractionService` with 3-layer parser:
  - Layer 1: Regex patterns for structured text (Name:, Phone:, etc.)
  - Layer 2: NLP-style pattern matching for unstructured text
  - Layer 3: AI fallback (configurable endpoint)
- Create `/api/orders/extract` endpoint
- Support Bengali and English keywords

### Step 5.3: Frontend — Orders
- `OrdersList` — filterable table by status, agent, date, source
- `OrderDetail` — full info, status history, assignment
- `OrderForm` — create/edit order with customer selection
- `OrderExtraction` — split layout: text paste (left) + extracted preview (right) + confirm

---

## Phase 6: Telesales Module

### Step 6.1: Backend
- Create `LeadController` (CRUD + assign + call logs)
- Create `LeadService` with assignment logic
- Create `CallLogService` with metrics calculation
- Implement conversion rate calculation

### Step 6.2: Frontend
- `LeadsList` — lead table with status filters, bulk assign
- `LeadDetail` — profile, call log history, follow-up schedule
- `CallLogForm` — log call result, duration, remarks
- `TelesalesDashboard` — daily/hourly call volume, conversion %, success ratio charts

---

## Phase 7: Fulfillment Module

### Step 7.1: Backend
- Create `FulfillmentController` (pipeline view + status updates)
- Create `FulfillmentService` with pipeline state machine
- Create return/exchange CRUD endpoints
- Implement notification triggers on status changes

### Step 7.2: Frontend
- `FulfillmentPipeline` — Kanban board with columns (New, Confirmed, Processing, Packed, Shipped, Delivered)
- `ReturnsList` — return requests with status filters
- `ExchangesList` — exchange requests with status filters
- `ReturnForm` / `ExchangeForm` — create/edit modals

---

## Phase 8: Attendance & Agent Management

### Step 8.1: Backend
- Create `AttendanceController` (record login/logout, list, personal view)
- Create `AttendanceService` with hours calculation
- Create `PerformanceController` with scoring formula
- Create `PerformanceService` with configurable weights

### Step 8.2: Frontend
- `AttendanceList` — admin view of all attendance (date range, user filter)
- `MyAttendance` — personal attendance view
- `AgentPerformance` — performance scores, metrics, targets

---

## Phase 9: Task Management

### Step 9.1: Backend
- Create `TaskController` (CRUD + assignment)
- Create `TaskService` with overdue detection
- Implement notification on task assignment

### Step 9.2: Frontend
- `TasksList` — table with status/priority filters
- `TaskDetail` — task info, status update, assignee info
- `TaskForm` — create/edit task with user selection

---

## Phase 10: Notifications & Real-Time

### Step 10.1: Backend
- Create `NotificationController` (list, mark read, mark all read)
- Create `NotificationService` with WebSocket broadcasting
- Implement event triggers across all modules

### Step 10.2: Frontend
- `NotificationsList` — notification center with read/unread
- Notification bell with unread count badge
- Real-time toast notifications via WebSocket
- `notificationStore` (Zustand) for global state

---

## Phase 11: Reporting & Analytics

### Step 11.1: Backend
- Create `ReportController` with 4 report types (sales, employees, orders, telesales)
- Create `ReportService` with aggregation queries
- Implement Excel/CSV/PDF export via Laravel Excel + dompdf

### Step 11.2: Frontend
- `Dashboard` — KPI cards, charts (area, bar, pie), recent activity
- `SalesReport` — daily/weekly/monthly sales charts + table
- `EmployeeReport` — attendance, productivity, performance
- `OrderReport` — cancelled, hold, returns, exchanges
- `TelesalesReport` — calls per hour/day, conversion, success ratio
- `ExportCenter` — export dialog with format selection

---

## Phase 12: Settings & Audit

### Step 12.1: Backend
- Create `UserController` (CRUD + role assignment)
- Create `AuditController` with filtering
- Create `SettingsController` (get/update)
- Implement `AuditService` for action logging

### Step 12.2: Frontend
- `UserManagement` — user table, create/edit/delete modals
- `AuditLog` — filterable action log table
- `SystemSettings` — tabbed settings page

---

## Phase 13: Polish & Optimization

### Step 13.1: UI Polish
- Responsive testing and fixes (mobile, tablet, desktop)
- Loading states and skeleton screens
- Error boundaries and fallback UI
- Dark mode implementation
- Keyboard shortcuts

### Step 13.2: Performance
- API response caching with Redis
- Frontend code splitting (route-based)
- Image optimization
- Database query optimization (eager loading, indexing)

### Step 13.3: Security
- CSRF protection
- XSS prevention
- SQL injection prevention (Eloquent ORM)
- Rate limiting on auth endpoints
- Input validation on all endpoints
- CORS configuration

---

## Phase 14: Testing & Deployment

### Step 14.1: Testing
- Backend: PHPUnit tests for all controllers and services
- Frontend: Vitest tests for components and stores
- Integration tests for critical flows (auth, order creation, telesales)
- API endpoint tests with curl

### Step 14.2: Documentation
- Swagger/OpenAPI documentation for all endpoints
- README with setup instructions
- Docker deployment guide

### Step 14.3: Deployment
- Docker Compose production configuration
- Nginx configuration for SPA routing
- Database migration and seeding scripts
- Environment variable configuration

---

## Assumptions & Decisions

1. **Laravel Sanctum for JWT** — using token-based auth (not session-based) for API-first architecture
2. **Shadcn UI over custom components** — pre-built accessible components reduce development time
3. **Zustand over Redux** — lighter state management suitable for this scale
4. **WebSocket via Laravel WebSockets** — self-hosted solution, no external service dependency
5. **Regex-based extraction first** — AI fallback is optional, regex covers 80% of use cases
6. **Desktop-first responsive** — primary use case is desktop/office, mobile is secondary
7. **Single MySQL database** — sufficient for 10K+ customers and 1K+ orders/day
8. **Redis for caching only** — sessions handled by Sanctum tokens
9. **Monorepo structure** — frontend and backend in same repo under `/frontend` and `/backend` directories

---

## Verification Steps

1. **Auth Flow**: Login → JWT received → Protected routes accessible → Token refresh works → Logout clears tokens
2. **Customer Flow**: Create customer → Duplicate detection triggers → Timeline shows events → Search finds customer
3. **Order Flow**: Paste text → Extract fields → Confirm order → Status pipeline progresses → History tracked
4. **Telesales Flow**: Admin assigns leads → Agent calls → Log result → Dashboard updates metrics
5. **Fulfillment Flow**: Order appears in pipeline → Status updates → Return/exchange created → Notifications sent
6. **Attendance Flow**: Login recorded → Hours calculated → Late/partial detection → Monthly summary
7. **Task Flow**: Admin creates task → Assigned user notified → Status updated → Overdue detection
8. **Reports Flow**: Select date range → Report generates → Export as Excel/CSV/PDF
9. **RBAC Flow**: Agent cannot access admin pages → Telesales cannot see fulfillment → Unauthorized API returns 403
10. **Real-Time Flow**: Action triggers notification → WebSocket delivers → Bell updates → Mark as read works

---

## Files to Create/Modify

### Frontend (`/frontend`)
```
src/
├── app/
│   ├── router.tsx
│   └── providers.tsx
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   ├── shared/
│   │   ├── DataTable.tsx
│   │   ├── PageHeader.tsx
│   │   ├── StatusBadge.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── LoadingSpinner.tsx
│   │   └── EmptyState.tsx
│   ├── auth/
│   │   ├── LoginPage.tsx
│   │   └── ProtectedRoute.tsx
│   ├── dashboard/
│   │   ├── Dashboard.tsx
│   │   ├── KPICard.tsx
│   │   └── RecentActivity.tsx
│   ├── customers/
│   │   ├── CustomersList.tsx
│   │   ├── CustomerDetail.tsx
│   │   ├── CustomerForm.tsx
│   │   ├── CustomerTimeline.tsx
│   │   └── DuplicateWarning.tsx
│   ├── orders/
│   │   ├── OrdersList.tsx
│   │   ├── OrderDetail.tsx
│   │   ├── OrderForm.tsx
│   │   ├── OrderExtraction.tsx
│   │   └── ExtractedPreview.tsx
│   ├── leads/
│   │   ├── LeadsList.tsx
│   │   ├── LeadDetail.tsx
│   │   ├── CallLogForm.tsx
│   │   └── TelesalesDashboard.tsx
│   ├── fulfillment/
│   │   ├── FulfillmentPipeline.tsx
│   │   ├── ReturnsList.tsx
│   │   ├── ExchangesList.tsx
│   │   └── FulfillmentCard.tsx
│   ├── tasks/
│   │   ├── TasksList.tsx
│   │   ├── TaskDetail.tsx
│   │   └── TaskForm.tsx
│   ├── attendance/
│   │   ├── AttendanceList.tsx
│   │   └── MyAttendance.tsx
│   ├── performance/
│   │   └── AgentPerformance.tsx
│   ├── reports/
│   │   ├── ReportsCenter.tsx
│   │   ├── SalesReport.tsx
│   │   ├── EmployeeReport.tsx
│   │   ├── OrderReport.tsx
│   │   ├── TelesalesReport.tsx
│   │   └── ExportDialog.tsx
│   ├── notifications/
│   │   └── NotificationsList.tsx
│   └── settings/
│       ├── UserManagement.tsx
│       ├── AuditLog.tsx
│       └── SystemSettings.tsx
├── stores/
│   ├── authStore.ts
│   ├── notificationStore.ts
│   └── uiStore.ts
├── hooks/
│   ├── useAuth.ts
│   ├── useRole.ts
│   └── useWebSocket.ts
├── lib/
│   ├── axios.ts
│   ├── api.ts
│   ├── utils.ts
│   └── constants.ts
├── types/
│   └── index.ts
└── pages/
    └── index.tsx
```

### Backend (`/backend`)
```
app/
├── Http/
│   ├── Controllers/Api/
│   │   ├── AuthController.php
│   │   ├── CustomerController.php
│   │   ├── OrderController.php
│   │   ├── LeadController.php
│   │   ├── FulfillmentController.php
│   │   ├── TaskController.php
│   │   ├── AttendanceController.php
│   │   ├── PerformanceController.php
│   │   ├── ReportController.php
│   │   ├── NotificationController.php
│   │   ├── UserController.php
│   │   ├── AuditController.php
│   │   ├── DashboardController.php
│   │   └── SettingsController.php
│   ├── Middleware/
│   │   ├── RoleMiddleware.php
│   │   └── AuditMiddleware.php
│   └── Requests/
│       ├── LoginRequest.php
│       ├── StoreCustomerRequest.php
│       ├── StoreOrderRequest.php
│       └── ... (per module)
├── Services/
│   ├── AuthService.php
│   ├── CustomerService.php
│   ├── OrderService.php
│   ├── OrderExtractionService.php
│   ├── LeadService.php
│   ├── FulfillmentService.php
│   ├── TaskService.php
│   ├── AttendanceService.php
│   ├── PerformanceService.php
│   ├── ReportService.php
│   ├── NotificationService.php
│   └── AuditService.php
├── Models/
│   ├── User.php
│   ├── Customer.php
│   ├── Order.php
│   ├── OrderHistory.php
│   ├── Return.php
│   ├── Exchange.php
│   ├── Task.php
│   ├── Lead.php
│   ├── CallLog.php
│   ├── Attendance.php
│   ├── Notification.php
│   ├── AuditLog.php
│   └── Setting.php
└── Enums/
    ├── UserRole.php
    ├── OrderStatus.php
    ├── LeadStatus.php
    ├── CallStatus.php
    ├── TaskStatus.php
    ├── TaskPriority.php
    └── AttendanceStatus.php

database/
├── migrations/
│   ├── 001_create_users_table.php
│   ├── 002_create_attendance_table.php
│   ├── 003_create_customers_table.php
│   ├── 004_create_orders_table.php
│   ├── 005_create_order_history_table.php
│   ├── 006_create_returns_table.php
│   ├── 007_create_exchanges_table.php
│   ├── 008_create_tasks_table.php
│   ├── 009_create_leads_table.php
│   ├── 010_create_call_logs_table.php
│   ├── 011_create_notifications_table.php
│   ├── 012_create_audit_logs_table.php
│   └── 013_create_settings_table.php
└── seeders/
    ├── DatabaseSeeder.php
    ├── UserSeeder.php
    └── SettingsSeeder.php
```

---

## Implementation Order (Priority)

| Priority | Phase | Estimated Complexity |
|----------|-------|---------------------|
| 1 | Project Scaffolding | Medium |
| 2 | Authentication & RBAC | Medium |
| 3 | Core Layout & Navigation | Medium |
| 4 | Customer Management | Medium |
| 5 | Order Management + Extraction | High |
| 6 | Telesales Module | Medium |
| 7 | Fulfillment Module | Medium |
| 8 | Attendance & Performance | Medium |
| 9 | Task Management | Low |
| 10 | Notifications | Medium |
| 11 | Reporting & Analytics | High |
| 12 | Settings & Audit | Low |
| 13 | Polish & Optimization | Medium |
| 14 | Testing & Deployment | Medium |
