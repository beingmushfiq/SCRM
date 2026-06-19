# Smart CRM & Operations Management System — PRD

## 1. Product Overview

**Smart CRM & Operations Management System** is a modern cloud-based platform that centralizes customer data, order processing, telesales activities, fulfillment operations, employee attendance, performance monitoring, and reporting into one unified system.

**Main Purpose:** Eliminate manual spreadsheets and fragmented workflows by providing a single centralized platform for all departments — from customer service to fulfillment.

**Problems to Solve:**
- Customer data scattered across spreadsheets and messaging apps
- No centralized order tracking or fulfillment pipeline
- Manual attendance tracking and performance evaluation
- Telesales teams lack call tracking and conversion analytics
- No automated order extraction from copied text
- Fragmented reporting across departments

**Target Users:**
- System Administrators (full control)
- Sales Agents (customer management, order processing)
- Telesales Representatives (lead management, call tracking)
- Fulfillment Staff (order processing, delivery management)

**Market Value:** Provides SMBs with an enterprise-grade CRM at fraction of the cost, with Bangladesh-market-specific features (Bengali phone formats, local address structures, Facebook/Messenger order parsing).

---

## 2. Core Features

### 2.1 User Roles

| Role | Registration Method | Core Permissions |
|------|-------------------|-----------------|
| **Admin** | System-seeded / Invited | Full access: manage users, assign roles, view all reports, configure settings, export data |
| **Agent** | Admin-created | Manage assigned customers, create orders, view own attendance/performance |
| **Telesales** | Admin-created | Access assigned leads, update call results, manage follow-ups |
| **Fulfillment** | Admin-created | Process confirmed orders, update delivery status, manage returns/exchanges |

### 2.2 Feature Modules

| Module | Core Functionality |
|--------|-------------------|
| **Authentication & RBAC** | JWT login, role-based route protection, password hashing |
| **Dashboard** | KPI cards, real-time metrics, role-specific views |
| **Customer Management** | CRUD, timeline, duplicate detection, search |
| **Automatic Order Extraction** | AI-assisted text parser for Facebook/WhatsApp/Messenger orders |
| **Order Management** | CRUD, status pipeline, history tracking |
| **Agent Management** | Attendance tracking, performance scoring, workload |
| **Telesales Management** | Lead assignment, call tracking, conversion analytics |
| **Fulfillment Management** | Order pipeline, delivery status, returns, exchanges |
| **Task Management** | CRUD, assignment, priority, due dates, status |
| **Attendance Management** | Login/logout tracking, shift management, hours calculation |
| **Notifications** | Real-time alerts, WebSocket push |
| **Reporting & Analytics** | Sales, employee, order, telesales reports with export |
| **Audit Log** | Action tracking (who, what, when, IP) |
| **Settings** | System configuration, user management |

### 2.3 Page Details

| Page Name | Module | Feature Description |
|-----------|--------|-------------------|
| **Login Page** | Authentication | Email/password login, JWT token handling |
| **Dashboard** | Analytics | KPI cards (customers, orders, sales, calls, pending, attendance %), charts |
| **Customers List** | Customer Management | Searchable/filterable table, duplicate detection warning |
| **Customer Detail** | Customer Management | Profile, order history, returns, exchanges, timeline, notes |
| **Order Extraction** | Order Management | Text paste area, AI parser, extracted fields preview, confirm/edit |
| **Orders List** | Order Management | Filterable table by status, agent, date range |
| **Order Detail** | Order Management | Full order info, status history, assignment |
| **Leads List** | Telesales | Lead table, assignment, status filters |
| **Lead Detail** | Telesales | Lead profile, call logs, follow-up schedule |
| **Call Log Entry** | Telesales | Log call result, duration, remarks |
| **Telesales Dashboard** | Telesales | Daily calls, hourly breakdown, conversion %, success ratio |
| **Fulfillment Pipeline** | Fulfillment | Kanban/list view of order stages (New → Confirmed → Processing → Packed → Shipped → Delivered) |
| **Return Management** | Fulfillment | Return requests, reasons, resolution tracking |
| **Exchange Management** | Fulfillment | Exchange requests, reason, resolution |
| **Attendance List** | Attendance | Daily/monthly attendance records, hours worked |
| **My Attendance** | Attendance | Personal attendance view, login/logout times |
| **Tasks List** | Task Management | All/assigned tasks, filter by status/priority |
| **Task Detail** | Task Management | Task info, update status, comments |
| **Agent Performance** | Agent Management | Performance scores, targets, metrics |
| **Reports** | Analytics | Sales, employee, order, telesales report generation |
| **Export Center** | Reporting | Export data as Excel, CSV, PDF |
| **Notifications** | Notifications | Notification list, mark read/unread |
| **User Management** | Settings | Create/edit/delete users, assign roles |
| **Audit Log** | Settings | Filterable action log |
| **System Settings** | Settings | General configuration |

---

## 3. Core Process

### 3.1 Order Processing Flow

```mermaid
flowchart TD
    A[Order Created] --> B{Source?}
    B -->|Manual Entry| C[Agent Creates Order]
    B -->|Text Paste| D[AI Parser Extracts Data]
    D --> E[Agent Reviews & Confirms]
    E --> F[Duplicate Check]
    F -->|Existing Customer| G[Link to Existing Profile]
    F -->|New Customer| H[Create New Customer]
    C --> F
    G --> I[Order Saved]
    H --> I
    I --> J[Fulfillment Assigned]
    J --> K[Processing]
    K --> L[Packed]
    L --> M[Shipped]
    M --> N[Delivered]
    N --> O[Order Complete]
    K -->|Issue| P[Hold]
    K -->|Customer Request| Q[Return]
    K -->|Wrong Item| R[Exchange]
```

### 3.2 Telesales Flow

```mermaid
flowchart TD
    A[Admin Assigns Leads] --> B[Telesales Agent Receives Lead]
    B --> C[Agent Calls Lead]
    C --> D{Call Result}
    D -->|Success| E[Order Created]
    D -->|No Response| F[Schedule Follow-up]
    D -->|Rejected| G[Mark as Rejected]
    D -->|Busy| H[Schedule Retry]
    D -->|Confirmed| I[Lead Converted]
    F --> C
    H --> C
    I --> E
    E --> J[Fulfillment Pipeline]
```

### 3.3 Attendance Flow

```mermaid
flowchart TD
    A[Agent Logs In] --> B[System Records Login Time]
    B --> C[Track Active Hours]
    C --> D[Agent Logs Out]
    D --> E[System Records Logout Time]
    E --> F[Calculate Total Hours]
    F --> G[Compare with Shift]
    G -->|On Time| H[Mark as Present]
    G -->|Late Entry| I[Mark as Late]
    G -->|Early Leave| J[Mark as Partial]
    G -->|Absent| K[Mark as Absent]
```

---

## 4. User Interface Design

### 4.1 Design Style

- **Color Palette:** Deep navy primary (`#0F172A`), electric blue accent (`#3B82F6`), success green (`#10B981`), warning amber (`#F59E0B`), danger red (`#EF4444`), neutral grays (zinc scale)
- **Typography:** "Plus Jakarta Sans" for headings (bold, modern), "DM Sans" for body text (clean, readable)
- **Buttons:** Rounded-lg, subtle shadows, gradient accents for primary actions
- **Cards:** White backgrounds with subtle border, rounded-xl corners, soft shadows
- **Layout:** Sidebar navigation (collapsible), top header bar, main content area
- **Icons:** Lucide React icon set
- **Dark Mode:** Full dark theme support with zinc-900 base

### 4.2 Page Design Overview

| Page Name | Module | UI Elements |
|-----------|--------|------------|
| Login | Auth | Centered card, gradient background, logo, form fields |
| Dashboard | Analytics | KPI grid (6 cards), area/bar charts, recent activity feed |
| Customers | Customer Mgmt | Data table with search/filter, quick-add modal, duplicate warning toast |
| Order Extraction | Order Mgmt | Split layout: text area (left) + extracted preview (right), confirm button |
| Fulfillment Pipeline | Fulfillment | Kanban board with draggable columns, order cards |
| Telesales Dashboard | Telesales | Metric cards, call volume chart, conversion funnel |
| Tasks | Task Mgmt | Table view with status badges, priority indicators |
| Reports | Analytics | Filter bar, chart area, data table, export buttons |
| Settings | Admin | Tabbed layout (Users, Audit, Config) |

### 4.3 Responsiveness

- **Desktop-first** design with 1280px+ primary breakpoint
- **Tablet (768px):** Sidebar collapses to icons, tables scroll horizontally
- **Mobile (375px):** Bottom navigation bar, stacked cards, simplified forms
- Touch-optimized tap targets (min 44px)

### 4.4 Data Flow Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React + TypeScript)"]
        A[React SPA]
        B[Zustand Store]
        C[Axios HTTP Client]
    end
    subgraph Backend["Backend (Laravel)"]
        D[API Controllers]
        E[Service Layer]
        F[Repository Layer]
    end
    subgraph Database["Database"]
        G[(MySQL)]
    end
    subgraph External["External"]
        H[WebSocket Server]
    end
    A --> B --> C --> D --> E --> F --> G
    A --> H
```
