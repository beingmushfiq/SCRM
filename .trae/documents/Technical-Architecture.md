# Smart CRM & Operations Management System — Technical Architecture

## 1. Architecture Design

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        A[React SPA]
        B[TypeScript]
        C[TailwindCSS + Shadcn UI]
        D[Zustand State]
        E[Axios HTTP]
    end

    subgraph API["API Gateway Layer"]
        F[Nginx Reverse Proxy]
        G[Rate Limiter]
        H[CORS Handler]
    end

    subgraph Backend["Application Layer (Laravel)"]
        I[API Controllers]
        J[Middleware - Auth + RBAC]
        K[Service Layer]
        L[Repository Layer]
        M[Form Requests - Validation]
    end

    subgraph Services["Service Layer"]
        N[AuthService]
        O[CustomerService]
        P[OrderService]
        Q[TelesalesService]
        R[FulfillmentService]
        S[AttendanceService]
        T[TaskService]
        U[NotificationService]
        V[ReportService]
        W[OrderExtractionService]
    end

    subgraph Data["Data Layer"]
        X[(MySQL Database)]
        Y[Redis Cache]
        Z[WebSocket Server]
    end

    subgraph External["External"]
        AA[File Storage]
        BB[Email Service]
    end

    A --> F
    F --> G --> H --> I
    I --> J --> M --> K --> L --> X
    K --> N
    K --> O
    K --> P
    K --> Q
    K --> R
    K --> S
    K --> T
    K --> U
    K --> V
    K --> W
    A --> Z
    U --> Z
    K --> Y
    L --> AA
    U --> BB
```

## 2. Technology Description

### Frontend Stack
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.x | UI framework |
| TypeScript | 5.x | Type safety |
| Vite | 5.x | Build tool & dev server |
| TailwindCSS | 3.x | Utility-first CSS |
| Shadcn UI | Latest | Component library (Radix primitives) |
| Zustand | 4.x | State management |
| React Router | 6.x | Client-side routing |
| Axios | 1.x | HTTP client |
| Recharts | 2.x | Chart library |
| Lucide React | Latest | Icon library |
| React Hook Form | 7.x | Form management |
| Zod | 3.x | Schema validation |
| date-fns | 3.x | Date utilities |
| sonner | Latest | Toast notifications |

### Backend Stack
| Technology | Version | Purpose |
|-----------|---------|---------|
| Laravel | 11.x | PHP framework |
| PHP | 8.2+ | Runtime |
| MySQL | 8.x | Primary database |
| Redis | 7.x | Caching & sessions |
| Laravel Sanctum | Latest | JWT token authentication |
| Laravel WebSockets | Latest | Real-time notifications |
| Intervention Image | Latest | Image processing |
| Laravel Excel | 3.x | Excel export/import |
| dompdf | Latest | PDF generation |

### Development Tools
| Tool | Purpose |
|------|---------|
| Docker + Docker Compose | Containerized deployment |
| Laravel Telescope | Debugging & monitoring |
| ESLint + Prettier | Code formatting |
| PHPUnit + Pest | Backend testing |
| Vitest | Frontend testing |

## 3. Route Definitions

### Frontend Routes

| Route | Component | Purpose | Auth Required | Roles |
|-------|-----------|---------|--------------|-------|
| `/login` | LoginPage | Authentication | No | All |
| `/` | Dashboard | Main dashboard | Yes | All |
| `/customers` | CustomersList | Customer listing | Yes | Admin, Agent |
| `/customers/:id` | CustomerDetail | Customer profile | Yes | Admin, Agent |
| `/orders` | OrdersList | Order listing | Yes | Admin, Agent |
| `/orders/new` | OrderForm | Create order | Yes | Admin, Agent |
| `/orders/extract` | OrderExtraction | AI text parser | Yes | Admin, Agent |
| `/orders/:id` | OrderDetail | Order details | Yes | Admin, Agent |
| `/leads` | LeadsList | Telesales leads | Yes | Admin, Telesales |
| `/leads/:id` | LeadDetail | Lead profile + calls | Yes | Admin, Telesales |
| `/telesales/dashboard` | TelesalesDashboard | Call metrics | Yes | Admin, Telesales |
| `/fulfillment` | FulfillmentPipeline | Order pipeline | Yes | Admin, Fulfillment |
| `/fulfillment/returns` | ReturnsList | Return management | Yes | Admin, Fulfillment |
| `/fulfillment/exchanges` | ExchangesList | Exchange management | Yes | Admin, Fulfillment |
| `/tasks` | TasksList | Task management | Yes | All |
| `/tasks/:id` | TaskDetail | Task details | Yes | All |
| `/attendance` | AttendanceList | All attendance | Yes | Admin |
| `/attendance/my` | MyAttendance | Personal attendance | Yes | Agent, Telesales, Fulfillment |
| `/performance` | AgentPerformance | Performance scores | Yes | Admin, Agent |
| `/reports` | ReportsCenter | Report generation | Yes | Admin |
| `/reports/sales` | SalesReport | Sales analytics | Yes | Admin |
| `/reports/employees` | EmployeeReport | Employee analytics | Yes | Admin |
| `/reports/orders` | OrderReport | Order analytics | Yes | Admin |
| `/reports/telesales` | TelesalesReport | Telesales analytics | Yes | Admin |
| `/notifications` | NotificationsList | Notification center | Yes | All |
| `/settings/users` | UserManagement | User CRUD | Yes | Admin |
| `/settings/audit` | AuditLog | Action log | Yes | Admin |
| `/settings/config` | SystemSettings | Configuration | Yes | Admin |

### Backend API Routes

| Method | Endpoint | Controller | Purpose |
|--------|----------|-----------|---------|
| POST | `/api/auth/login` | AuthController@login | User login |
| POST | `/api/auth/logout` | AuthController@logout | User logout |
| POST | `/api/auth/refresh` | AuthController@refresh | Refresh JWT |
| GET | `/api/auth/me` | AuthController@me | Current user |
| GET | `/api/dashboard` | DashboardController@index | Dashboard metrics |
| GET | `/api/customers` | CustomerController@index | List customers |
| POST | `/api/customers` | CustomerController@store | Create customer |
| GET | `/api/customers/{id}` | CustomerController@show | Customer detail |
| PUT | `/api/customers/{id}` | CustomerController@update | Update customer |
| DELETE | `/api/customers/{id}` | CustomerController@destroy | Delete customer |
| POST | `/api/customers/check-duplicate` | CustomerController@checkDuplicate | Duplicate check |
| GET | `/api/customers/{id}/timeline` | CustomerController@timeline | Customer timeline |
| POST | `/api/orders` | OrderController@store | Create order |
| GET | `/api/orders` | OrderController@index | List orders |
| GET | `/api/orders/{id}` | OrderController@show | Order detail |
| PUT | `/api/orders/{id}` | OrderController@update | Update order |
| PUT | `/api/orders/{id}/status` | OrderController@updateStatus | Change status |
| POST | `/api/orders/extract` | OrderController@extract | AI text extraction |
| GET | `/api/leads` | LeadController@index | List leads |
| POST | `/api/leads` | LeadController@store | Create lead |
| GET | `/api/leads/{id}` | LeadController@show | Lead detail |
| PUT | `/api/leads/{id}` | LeadController@update | Update lead |
| POST | `/api/leads/assign` | LeadController@assign | Assign leads |
| GET | `/api/leads/{id}/calls` | LeadController@callLogs | Call history |
| POST | `/api/leads/{id}/calls` | LeadController@logCall | Log call |
| GET | `/api/fulfillment` | FulfillmentController@index | Pipeline view |
| PUT | `/api/fulfillment/{orderId}/status` | FulfillmentController@updateStatus | Update stage |
| POST | `/api/fulfillment/returns` | FulfillmentController@createReturn | Create return |
| PUT | `/api/fulfillment/returns/{id}` | FulfillmentController@updateReturn | Update return |
| POST | `/api/fulfillment/exchanges` | FulfillmentController@createExchange | Create exchange |
| PUT | `/api/fulfillment/exchanges/{id}` | FulfillmentController@updateExchange | Update exchange |
| GET | `/api/tasks` | TaskController@index | List tasks |
| POST | `/api/tasks` | TaskController@store | Create task |
| GET | `/api/tasks/{id}` | TaskController@show | Task detail |
| PUT | `/api/tasks/{id}` | TaskController@update | Update task |
| GET | `/api/attendance` | AttendanceController@index | All attendance |
| GET | `/api/attendance/my` | AttendanceController@myAttendance | Personal |
| POST | `/api/attendance/login` | AttendanceController@recordLogin | Record login |
| POST | `/api/attendance/logout` | AttendanceController@recordLogout | Record logout |
| GET | `/api/performance` | PerformanceController@index | Performance data |
| GET | `/api/performance/{userId}` | PerformanceController@show | User performance |
| GET | `/api/reports/sales` | ReportController@sales | Sales report |
| GET | `/api/reports/employees` | ReportController@employees | Employee report |
| GET | `/api/reports/orders` | ReportController@orders | Order report |
| GET | `/api/reports/telesales` | ReportController@telesales | Telesales report |
| GET | `/api/reports/export` | ReportController@export | Export data |
| GET | `/api/notifications` | NotificationController@index | List notifications |
| PUT | `/api/notifications/{id}/read` | NotificationController@markRead | Mark read |
| PUT | `/api/notifications/read-all` | NotificationController@markAllRead | Mark all read |
| GET | `/api/users` | UserController@index | List users |
| POST | `/api/users` | UserController@store | Create user |
| PUT | `/api/users/{id}` | UserController@update | Update user |
| DELETE | `/api/users/{id}` | UserController@destroy | Delete user |
| GET | `/api/audit-log` | AuditController@index | Audit log |
| GET | `/api/settings` | SettingsController@index | Get settings |
| PUT | `/api/settings` | SettingsController@update | Update settings |

## 4. Server Architecture Diagram

```mermaid
flowchart TB
    subgraph Presentation["Presentation Layer"]
        A[React SPA]
    end

    subgraph API["API Layer"]
        B[Route.php]
        C[Auth Middleware]
        D[RBAC Middleware]
        E[Rate Limit Middleware]
    end

    subgraph Controller["Controller Layer"]
        F[AuthController]
        G[CustomerController]
        H[OrderController]
        I[LeadController]
        J[FulfillmentController]
        K[TaskController]
        L[AttendanceController]
        M[PerformanceController]
        N[ReportController]
        O[NotificationController]
        P[UserController]
        Q[AuditController]
    end

    subgraph Service["Service Layer"]
        R[AuthService]
        S[CustomerService]
        T[OrderService]
        U[LeadService]
        V[FulfillmentService]
        W[TaskService]
        X[AttendanceService]
        Y[PerformanceService]
        Z[ReportService]
        AA[NotificationService]
        BB[OrderExtractionService]
        CC[AuditService]
    end

    subgraph Repository["Repository / Eloquent Layer"]
        DD[UserRepository]
        EE[CustomerRepository]
        FF[OrderRepository]
        GG[LeadRepository]
        HH[CallLogRepository]
        II[TaskRepository]
        JJ[AttendanceRepository]
        KK[ReturnRepository]
        LL[ExchangeRepository]
        MM[NotificationRepository]
        NN[AuditLogRepository]
    end

    subgraph Database["Database"]
        OO[(MySQL)]
        PP[(Redis Cache)]
    end

    A --> B --> C --> D --> E
    E --> F
    E --> G
    E --> H
    E --> I
    E --> J
    E --> K
    E --> L
    E --> M
    E --> N
    E --> O
    E --> P
    E --> Q

    F --> R
    G --> S
    H --> T
    I --> U
    J --> V
    K --> W
    L --> X
    M --> Y
    N --> Z
    O --> AA
    H --> BB
    F --> CC

    R --> DD
    S --> EE
    T --> FF
    U --> GG
    U --> HH
    W --> II
    X --> JJ
    V --> KK
    V --> LL
    AA --> MM
    CC --> NN

    DD --> OO
    EE --> OO
    FF --> OO
    GG --> OO
    HH --> OO
    II --> OO
    JJ --> OO
    KK --> OO
    LL --> OO
    MM --> OO
    NN --> OO
    R --> PP
```

## 5. Data Model

### ER Diagram

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar phone
        varchar password_hash
        enum role
        enum status
        varchar shift
        timestamp created_at
        timestamp updated_at
    }

    ATTENDANCE {
        bigint id PK
        bigint user_id FK
        date date
        time login_time
        time logout_time
        decimal total_hours
        varchar shift
        enum status
        timestamp created_at
    }

    CUSTOMERS {
        bigint id PK
        varchar customer_name
        varchar phone
        varchar secondary_phone
        text address
        varchar district
        varchar area
        bigint created_by FK
        timestamp created_at
        timestamp updated_at
    }

    ORDERS {
        bigint id PK
        bigint customer_id FK
        varchar product_name
        int quantity
        decimal price
        text order_notes
        enum status
        bigint assigned_agent FK
        bigint assigned_fulfillment FK
        varchar source
        timestamp created_at
        timestamp updated_at
    }

    ORDER_HISTORY {
        bigint id PK
        bigint order_id FK
        varchar old_status
        varchar new_status
        bigint updated_by FK
        timestamp updated_at
    }

    RETURNS {
        bigint id PK
        bigint order_id FK
        text reason
        bigint created_by FK
        enum status
        timestamp created_at
        timestamp updated_at
    }

    EXCHANGES {
        bigint id PK
        bigint order_id FK
        text reason
        bigint created_by FK
        enum status
        timestamp created_at
        timestamp updated_at
    }

    TASKS {
        bigint id PK
        bigint assigned_to FK
        bigint assigned_by FK
        varchar title
        text description
        date due_date
        enum status
        enum priority
        timestamp created_at
        timestamp updated_at
    }

    LEADS {
        bigint id PK
        varchar name
        varchar phone
        varchar product
        enum status
        bigint assigned_to FK
        timestamp created_at
        timestamp updated_at
    }

    CALL_LOGS {
        bigint id PK
        bigint lead_id FK
        bigint telesales_id FK
        date call_date
        int call_duration
        enum call_status
        text remarks
        timestamp created_at
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        varchar title
        text message
        enum status
        timestamp created_at
    }

    AUDIT_LOGS {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar model_type
        bigint model_id
        json old_values
        json new_values
        varchar ip_address
        varchar user_agent
        timestamp created_at
    }

    SETTINGS {
        bigint id PK
        varchar key UK
        text value
        varchar group
        timestamp updated_at
    }

    USERS ||--o{ ATTENDANCE : "has"
    USERS ||--o{ CUSTOMERS : "creates"
    USERS ||--o{ ORDERS : "assigned as agent"
    USERS ||--o{ ORDERS : "assigned as fulfillment"
    USERS ||--o{ TASKS : "assigned to"
    USERS ||--o{ TASKS : "assigned by"
    USERS ||--o{ LEADS : "assigned to"
    USERS ||--o{ CALL_LOGS : "makes calls"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ RETURNS : "creates"
    USERS ||--o{ EXCHANGES : "creates"
    USERS ||--o{ ORDER_HISTORY : "updates"

    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--o{ ORDER_HISTORY : "tracks"
    ORDERS ||--o| RETURNS : "may have"
    ORDERS ||--o| EXCHANGES : "may have"
    LEADS ||--o{ CALL_LOGS : "has calls"
```

### DDL Statements

```sql
-- Users Table
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'agent', 'telesales', 'fulfillment') NOT NULL DEFAULT 'agent',
    status ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
    shift VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Attendance Table
CREATE TABLE attendance (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    date DATE NOT NULL,
    login_time TIME NULL,
    logout_time TIME NULL,
    total_hours DECIMAL(4,2) GENERATED ALWAYS AS (
        CASE WHEN logout_time IS NOT NULL AND login_time IS NOT NULL
        THEN TIMESTAMPDIFF(MINUTE, login_time, logout_time) / 60.0
        ELSE NULL END
    ) STORED,
    shift VARCHAR(50) NULL,
    status ENUM('present', 'late', 'partial', 'absent') NOT NULL DEFAULT 'present',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_attendance_user_date (user_id, date),
    INDEX idx_attendance_date (date),
    INDEX idx_attendance_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Customers Table
CREATE TABLE customers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    secondary_phone VARCHAR(20) NULL,
    address TEXT NULL,
    district VARCHAR(100) NULL,
    area VARCHAR(100) NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_customers_phone (phone),
    INDEX idx_customers_name (customer_name),
    INDEX idx_customers_district (district),
    FULLTEXT INDEX ft_customers_search (customer_name, phone, address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Orders Table
CREATE TABLE orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    order_notes TEXT NULL,
    status ENUM('new', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'hold', 'cancelled', 'returned', 'exchanged') NOT NULL DEFAULT 'new',
    assigned_agent BIGINT UNSIGNED NULL,
    assigned_fulfillment BIGINT UNSIGNED NULL,
    source ENUM('manual', 'facebook', 'whatsapp', 'messenger', 'website', 'phone') NOT NULL DEFAULT 'manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
    FOREIGN KEY (assigned_agent) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_fulfillment) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_orders_status (status),
    INDEX idx_orders_agent (assigned_agent),
    INDEX idx_orders_fulfillment (assigned_fulfillment),
    INDEX idx_orders_customer (customer_id),
    INDEX idx_orders_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Order History Table
CREATE TABLE order_history (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    old_status VARCHAR(50) NULL,
    new_status VARCHAR(50) NOT NULL,
    updated_by BIGINT UNSIGNED NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_order_history_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Returns Table
CREATE TABLE returns (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    reason TEXT NOT NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'completed') NOT NULL DEFAULT 'pending',
    resolution TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_returns_order (order_id),
    INDEX idx_returns_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exchanges Table
CREATE TABLE exchanges (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    reason TEXT NOT NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'completed') NOT NULL DEFAULT 'pending',
    resolution TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_exchanges_order (order_id),
    INDEX idx_exchanges_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tasks Table
CREATE TABLE tasks (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    assigned_to BIGINT UNSIGNED NOT NULL,
    assigned_by BIGINT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    due_date DATE NULL,
    status ENUM('pending', 'in_progress', 'completed', 'overdue') NOT NULL DEFAULT 'pending',
    priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_tasks_assigned_to (assigned_to),
    INDEX idx_tasks_status (status),
    INDEX idx_tasks_priority (priority),
    INDEX idx_tasks_due_date (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Leads Table
CREATE TABLE leads (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    product VARCHAR(255) NULL,
    status ENUM('new', 'contacted', 'interested', 'confirmed', 'converted', 'rejected', 'follow_up') NOT NULL DEFAULT 'new',
    assigned_to BIGINT UNSIGNED NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_leads_status (status),
    INDEX idx_leads_assigned (assigned_to),
    INDEX idx_leads_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Call Logs Table
CREATE TABLE call_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    lead_id BIGINT UNSIGNED NOT NULL,
    telesales_id BIGINT UNSIGNED NOT NULL,
    call_date DATE NOT NULL,
    call_duration INT NOT NULL DEFAULT 0 COMMENT 'Duration in seconds',
    call_status ENUM('success', 'rejected', 'no_response', 'busy', 'follow_up', 'confirmed') NOT NULL,
    remarks TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
    FOREIGN KEY (telesales_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_call_logs_lead (lead_id),
    INDEX idx_call_logs_telesales (telesales_id),
    INDEX idx_call_logs_date (call_date),
    INDEX idx_call_logs_status (call_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Notifications Table
CREATE TABLE notifications (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('unread', 'read') NOT NULL DEFAULT 'unread',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user (user_id),
    INDEX idx_notifications_status (status),
    INDEX idx_notifications_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Logs Table
CREATE TABLE audit_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    model_type VARCHAR(100) NULL,
    model_id BIGINT UNSIGNED NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_model (model_type, model_id),
    INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Settings Table
CREATE TABLE settings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `key` VARCHAR(255) NOT NULL UNIQUE,
    `value` TEXT NULL,
    `group` VARCHAR(100) NOT NULL DEFAULT 'general',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_settings_group (`group`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Admin User (password: admin123)
INSERT INTO users (name, email, password_hash, role, status) VALUES
('System Admin', 'admin@scrm.com', '$2y$12$QIxTZOiGnVzAxlKErYKkxuRZfOe7QJ0vH5Y2X8mN1kL3pO6iU9rW', 'admin', 'active');

-- Seed Default Settings
INSERT INTO settings (`key`, `value`, `group`) VALUES
('company_name', 'Smart CRM', 'general'),
('timezone', 'Asia/Dhaka', 'general'),
('default_shift', '09:00-18:00', 'attendance'),
('order_auto_assign', 'true', 'fulfillment'),
('telesales_daily_target', '50', 'telesales'),
('performance_orders_weight', '40', 'performance'),
('performance_attendance_weight', '20', 'performance'),
('performance_return_rate_weight', '20', 'performance'),
('performance_task_weight', '20', 'performance');
```

## 6. Order Extraction Engine

The AI-assisted order parser uses a multi-layer approach:

### Layer 1: Regex Engine (Primary)
Parses common patterns from Facebook/WhatsApp/Messenger messages:
- `Name:`, `নাম:`, `Phone:`, `ফোন:`, `Phone:`, `মোবাইল:`
- `Address:`, `�িকানা:`, `Product:`, `পণ্য:`, `Qty:`, `পরিমাণ:`

### Layer 2: NLP Extraction (Secondary)
For unstructured text, uses pattern matching:
- Phone number extraction: `01[3-9]\d{8}` (Bangladesh format)
- Name detection: Common Bengali/English name patterns
- Address keywords: District names, area names
- Quantity: `(\d+)\s*(pcs|pieces|টি|পিস)`

### Layer 3: AI Fallback (Tertiary)
For complex/ambiguous text, sends to a local ML model or API for extraction.

### Frontend Component
```typescript
interface ExtractedOrder {
  name: string;
  phone: string;
  address: string;
  product: string;
  quantity: number;
  confidence: number; // 0-1 score
  source: 'regex' | 'nlp' | 'ai';
}
```

## 7. Performance Formula

```typescript
// Performance scoring formula (configurable via settings)
const performanceScore = (
  (ordersCompleted / monthlyTarget) * ordersWeight +
  (attendancePercentage / 100) * attendanceWeight +
  (1 - returnRate) * returnRateWeight +
  (tasksCompleted / tasksAssigned) * taskWeight
) * 100;

// Default weights: orders=40%, attendance=20%, returnRate=20%, tasks=20%
```

## 8. WebSocket Events

| Event | Trigger | Payload |
|-------|---------|---------|
| `notification.new` | New notification created | `{ userId, title, message, type }` |
| `order.status_changed` | Order status updated | `{ orderId, oldStatus, newStatus }` |
| `task.assigned` | Task assigned to user | `{ taskId, title, assignedTo }` |
| `lead.assigned` | Lead assigned to telesales | `{ leadId, name, assignedTo }` |
| `attendance.login` | User logs in | `{ userId, loginTime }` |
| `attendance.logout` | User logs out | `{ userId, logoutTime }` |
| `return.created` | Return request created | `{ returnId, orderId }` |
| `followup.due` | Follow-up reminder | `{ leadId, phone, scheduledTime }` |
