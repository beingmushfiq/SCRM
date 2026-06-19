<div align="center">

# Smart CRM & Operations Management System

### Customer Management | Agent Management | Telesales | Fulfillment | Analytics | Automation

<br/>

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-13-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-24-2496ED?style=for-the-badge&logo=docker&logoColor=white)

<br/>

A modern, cloud-based CRM and Operations Management System that centralizes customer data, order processing, telesales activities, fulfillment operations, employee attendance, performance monitoring, and reporting into one unified platform.

[Getting Started](#-getting-started) · [Features](#-features) · [Architecture](#-architecture) · [API Reference](#-api-reference) · [Deployment](#-deployment)

</div>

---

## Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Configuration](#-configuration)
- [Database Schema](#-database-schema)
- [User Roles & Permissions](#-user-roles--permissions)
- [Architecture](#-architecture)
- [API Reference](#-api-reference)
- [Frontend Routes](#-frontend-routes)
- [Deployment](#-deployment)
- [Development](#-development)
- [Testing](#-testing)

---

## Overview

Smart CRM eliminates manual spreadsheets and fragmented workflows by providing a **single centralized platform** for all departments — from customer service to fulfillment.

### Problems We Solve

| Problem | Solution |
|---------|----------|
| Customer data scattered across spreadsheets | Centralized customer database with full history |
| No centralized order tracking | Real-time order pipeline with status tracking |
| Manual attendance tracking | Automated login/logout with hours calculation |
| Telesales teams lack analytics | Call tracking, conversion metrics, dashboards |
| Manual order entry from messages | AI-assisted text parser for Facebook/WhatsApp orders |
| Fragmented reporting | Unified reports with Excel/CSV/PDF export |

---

## Key Features

### Customer Management
- Complete customer profiles with contact info, addresses, and notes
- **Automatic duplicate detection** (phone, name, address similarity)
- Customer timeline showing all interactions chronologically
- Full-text search across name, phone, and address

### Order Management
- Create orders manually or via **AI-assisted text extraction**
- Order pipeline: New → Confirmed → Processing → Packed → Shipped → Delivered
- Status history tracking on every change
- Source tracking (Facebook, WhatsApp, Messenger, Website, Phone)

### Automatic Order Extraction
Paste order text from any messaging platform and the system automatically extracts:

```
Name: Rahim
Phone: 017xxxxxxxx
Address: Dhaka
Product: Herbal Oil
Qty: 2
```

→ Parsed into structured order data with confidence scoring

### Telesales Management
- Lead assignment and tracking
- Call logging with duration and status
- Conversion rate calculation
- Daily/weekly/monthly call metrics dashboard

### Fulfillment Pipeline
- Kanban-style order processing board
- Visual pipeline: New → Confirmed → Processing → Packed → Shipped → Delivered
- Return and exchange management with resolution tracking

### Attendance & Performance
- Automatic login/logout tracking with hours calculation
- Shift management with late/early detection
- Performance scoring formula:
  ```
  Score = Orders (40%) + Attendance (20%) + Return Rate (20%) + Tasks (20%)
  ```

### Task Management
- Create daily, weekly, monthly tasks
- Assign to users with priority and due dates
- Status tracking with overdue detection

### Reporting & Analytics
- Sales reports (daily/weekly/monthly)
- Employee performance reports
- Order status reports
- Telesales conversion reports
- Export as Excel, CSV, or PDF

### Notifications
- Real-time WebSocket notifications
- Event-driven alerts (task assignments, order updates, follow-ups)

### Security
- JWT authentication with refresh tokens
- Role-based access control (RBAC)
- Audit logging on all actions
- Rate limiting and CORS protection

---

## Tech Stack

### Frontend

| Technology | Purpose |
|-----------|---------|
| React 18 | UI framework |
| TypeScript 5 | Type safety |
| Vite 8 | Build tool & dev server |
| TailwindCSS 4 | Utility-first CSS |
| Shadcn UI | Component library (Radix primitives) |
| Zustand | State management |
| React Router 7 | Client-side routing |
| Axios | HTTP client |
| Recharts | Charts & visualizations |
| React Hook Form + Zod | Form management & validation |
| Lucide React | Icon library |
| Sonner | Toast notifications |

### Backend

| Technology | Purpose |
|-----------|---------|
| Laravel 13 | PHP framework |
| PHP 8.2+ | Runtime |
| MySQL 8 | Primary database |
| Redis 7 | Caching & sessions |
| Laravel Sanctum | API token authentication |

### DevOps

| Technology | Purpose |
|-----------|---------|
| Docker + Docker Compose | Containerized deployment |
| Nginx | Reverse proxy |
| ESLint + TypeScript | Code quality |

---

## Project Structure

```
SCRM/
├── frontend/                    # React + TypeScript frontend
│   ├── src/
│   │   ├── app/
│   │   │   └── router.tsx       # Route configuration
│   │   ├── components/
│   │   │   ├── auth/            # Login, ProtectedRoute
│   │   │   ├── layout/          # AppLayout, Sidebar, Header
│   │   │   ├── shared/          # DataTable, PageHeader, StatusBadge
│   │   │   └── ui/              # 14 Shadcn UI components
│   │   ├── hooks/               # useAuth, useRole
│   │   ├── lib/                 # API client, utils, constants
│   │   ├── pages/               # 23 page components
│   │   ├── stores/              # Zustand stores
│   │   └── types/               # TypeScript definitions
│   ├── Dockerfile
│   └── nginx.conf
│
├── backend/                     # Laravel PHP backend
│   ├── app/
│   │   ├── Enums/               # 8 PHP enums
│   │   ├── Http/
│   │   │   ├── Controllers/Api/ # 14 API controllers
│   │   │   ├── Middleware/       # Role + Audit middleware
│   │   │   └── Requests/        # 6 form request validators
│   │   ├── Models/              # 13 Eloquent models
│   │   └── Services/            # 13 service classes
│   ├── database/
│   │   ├── migrations/          # 14 migration files
│   │   └── seeders/             # Sample data seeder
│   ├── routes/api.php           # 65 API routes
│   └── Dockerfile
│
├── docker/                      # Docker configuration
│   └── nginx.conf
├── docker-compose.yml           # Full stack orchestration
└── .trae/documents/             # Project documentation
    ├── PRD.md
    ├── Technical-Architecture.md
    └── smart-crm-development-plan.md
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **PHP** 8.2+ and Composer
- **MySQL** 8.0+
- **Redis** (optional, for caching)

### Quick Start

**1. Clone the repository**

```bash
git clone https://github.com/beingmushfiq/SCRM.git
cd SCRM
```

**2. Setup Backend**

```bash
cd backend

# Install dependencies
composer install

# Copy environment file
cp .env.example .env

# Generate application key
php artisan key:generate

# Configure database in .env
# DB_CONNECTION=mysql
# DB_HOST=127.0.0.1
# DB_PORT=3306
# DB_DATABASE=scrm
# DB_USERNAME=root
# DB_PASSWORD=

# Create database
mysql -u root -e "CREATE DATABASE IF NOT EXISTS scrm;"

# Run migrations and seed
php artisan migrate:fresh --seed

# Start the server
php artisan serve --host=0.0.0.0 --port=8000
```

**3. Setup Frontend**

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

**4. Access the application**

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |

**5. Login**

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@scrm.com | admin123 |
| Agent | agent1@scrm.com | admin123 |
| Telesales | telesales1@scrm.com | admin123 |
| Fulfillment | fulfillment1@scrm.com | admin123 |

---

## Configuration

### Backend (.env)

```env
# Application
APP_NAME="Smart CRM"
APP_URL=http://localhost:8000

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=scrm
DB_USERNAME=root
DB_PASSWORD=

# Cache (optional)
CACHE_STORE=redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
```

### Frontend (vite.config.ts)

The frontend proxies API requests to the backend:

```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
    },
  },
},
```

---

## Database Schema

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ATTENDANCE : "has"
    USERS ||--o{ CUSTOMERS : "creates"
    USERS ||--o{ ORDERS : "agent"
    USERS ||--o{ TASKS : "assigned"
    USERS ||--o{ LEADS : "assigned"
    USERS ||--o{ CALL_LOGS : "calls"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "actions"

    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--o{ ORDER_HISTORY : "tracks"
    ORDERS ||--o| RETURNS : "may have"
    ORDERS ||--o| EXCHANGES : "may have"
    LEADS ||--o{ CALL_LOGS : "has"
```

### Tables Overview

| Table | Description |
|-------|-------------|
| `users` | System users with roles |
| `customers` | Customer profiles |
| `orders` | Customer orders |
| `order_histories` | Order status change log |
| `returns` | Return requests |
| `exchanges` | Exchange requests |
| `leads` | Telesales leads |
| `call_logs` | Call tracking records |
| `tasks` | Assigned tasks |
| `attendance` | Login/logout records |
| `notifications` | User notifications |
| `audit_logs` | System audit trail |
| `settings` | System configuration |

---

## User Roles & Permissions

| Module | Admin | Agent | Telesales | Fulfillment |
|--------|:-----:|:-----:|:---------:|:-----------:|
| Dashboard | Full | Own | Own | Own |
| Customers | CRUD | Create + View | - | - |
| Orders | Full | Create + Own | - | View |
| Order Extraction | Full | Full | - | - |
| Leads | Full | - | Full | - |
| Telesales Dashboard | Full | - | Full | - |
| Fulfillment Pipeline | Full | - | - | Full |
| Returns / Exchanges | Full | - | - | CRUD |
| Tasks | Assign All | View Own | View Own | View Own |
| Attendance | View All | View Own | View Own | View Own |
| Performance | View All | View Own | - | - |
| Reports | Full | - | - | - |
| User Management | CRUD | - | - | - |
| Audit Log | View | - | - | - |
| Settings | Full | - | - | - |

---

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                           │
│  ┌─────────┐  ┌──────────┐  ┌───────────┐  ┌───────────┐  │
│  │ React   │  │ Zustand  │  │ React     │  │ Axios     │  │
│  │ SPA     │  │ Store    │  │ Router    │  │ HTTP      │  │
│  └────┬────┘  └────┬─────┘  └─────┬─────┘  └─────┬─────┘  │
│       └────────────┴──────────────┴───────────────┘        │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP / WebSocket
┌─────────────────────────┴───────────────────────────────────┐
│                     API Gateway                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Nginx    │  │ Rate     │  │ CORS     │  │ Auth     │   │
│  │ Proxy    │  │ Limiter  │  │ Handler  │  │ Middleware│   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│       └──────────────┴─────────────┴──────────────┘        │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                  Application Layer (Laravel)                 │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐   │
│  │ Controllers │  │ Services    │  │ Repositories     │   │
│  │ (14)        │──│ (13)        │──│ (Eloquent ORM)   │   │
│  └─────────────┘  └─────────────┘  └────────┬─────────┘   │
│                                              │              │
│  ┌──────────────────────────────────────────┐│              │
│  │ Middleware: Auth │ RBAC │ Audit │ CORS   ││              │
│  └──────────────────────────────────────────┘│              │
└──────────────────────────────────────────────┼──────────────┘
                                               │
┌──────────────────────────────────────────────┼──────────────┐
│                    Data Layer                │              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────┴────────┐   │
│  │ MySQL 8      │  │ Redis 7      │  │ WebSocket     │   │
│  │ Primary DB   │  │ Cache        │  │ Notifications │   │
│  └──────────────┘  └──────────────┘  └───────────────┘   │
└────────────────────────────────────────────────────────────┘
```

### Request Flow

```
Client → Axios → Vite Proxy → Nginx → Laravel Router
  → Auth Middleware → RBAC Middleware → Controller
  → Form Request Validation → Service Layer
  → Repository/Eloquent → MySQL → Response
```

---

## API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login and get JWT token |
| POST | `/api/auth/logout` | Logout and revoke token |
| POST | `/api/auth/refresh` | Refresh JWT token |
| GET | `/api/auth/me` | Get current user |

### Customers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List customers (paginated) |
| POST | `/api/customers` | Create customer |
| GET | `/api/customers/{id}` | Get customer detail |
| PUT | `/api/customers/{id}` | Update customer |
| DELETE | `/api/customers/{id}` | Delete customer |
| POST | `/api/customers/check-duplicate` | Check for duplicates |
| GET | `/api/customers/{id}/timeline` | Get customer timeline |

### Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders` | List orders (paginated) |
| POST | `/api/orders` | Create order |
| GET | `/api/orders/{id}` | Get order detail |
| PUT | `/api/orders/{id}` | Update order |
| POST | `/api/orders/{id}/status` | Update order status |
| POST | `/api/orders/extract` | AI text extraction |

### Telesales

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leads` | List leads |
| POST | `/api/leads` | Create lead |
| PUT | `/api/leads/{id}` | Update lead |
| POST | `/api/leads/assign` | Assign leads to agent |
| GET | `/api/leads/{id}/calls` | Get call logs |
| POST | `/api/leads/{id}/calls` | Log a call |

### Fulfillment

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/fulfillment` | Pipeline view |
| PUT | `/api/fulfillment/{id}/status` | Update stage |
| POST | `/api/fulfillment/returns` | Create return |
| PUT | `/api/fulfillment/returns/{id}` | Update return |
| POST | `/api/fulfillment/exchanges` | Create exchange |
| PUT | `/api/fulfillment/exchanges/{id}` | Update exchange |

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/{id}` | Get task detail |
| PUT | `/api/tasks/{id}` | Update task |

### Attendance

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/attendance` | All attendance (admin) |
| GET | `/api/attendance/my` | Personal attendance |
| POST | `/api/attendance/login` | Record login |
| POST | `/api/attendance/logout` | Record logout |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/sales` | Sales report |
| GET | `/api/reports/employees` | Employee report |
| GET | `/api/reports/orders` | Order report |
| GET | `/api/reports/telesales` | Telesales report |
| GET | `/api/reports/export` | Export report data |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List users |
| POST | `/api/users` | Create user |
| PUT | `/api/users/{id}` | Update user |
| DELETE | `/api/users/{id}` | Delete user |
| GET | `/api/audit-logs` | Audit log |
| GET | `/api/settings` | Get settings |
| PUT | `/api/settings` | Update settings |
| GET | `/api/dashboard` | Dashboard metrics |

---

## Frontend Routes

| Route | Page | Access |
|-------|------|--------|
| `/login` | Login | Public |
| `/` | Dashboard | All |
| `/customers` | Customer List | Admin, Agent |
| `/customers/:id` | Customer Detail | Admin, Agent |
| `/orders` | Order List | Admin, Agent |
| `/orders/new` | New Order | Admin, Agent |
| `/orders/extract` | Order Extraction | Admin, Agent |
| `/orders/:id` | Order Detail | Admin, Agent |
| `/leads` | Lead List | Admin, Telesales |
| `/leads/:id` | Lead Detail | Admin, Telesales |
| `/telesales/dashboard` | Telesales Dashboard | Admin, Telesales |
| `/fulfillment` | Fulfillment Pipeline | Admin, Fulfillment |
| `/fulfillment/returns` | Returns | Admin, Fulfillment |
| `/fulfillment/exchanges` | Exchanges | Admin, Fulfillment |
| `/tasks` | Task List | All |
| `/tasks/:id` | Task Detail | All |
| `/attendance` | Attendance (Admin) | Admin |
| `/attendance/my` | My Attendance | Agent, Telesales, Fulfillment |
| `/performance` | Performance | Admin, Agent |
| `/reports` | Reports Center | Admin |
| `/notifications` | Notifications | All |
| `/settings/users` | User Management | Admin |
| `/settings/audit` | Audit Log | Admin |
| `/settings/config` | System Settings | Admin |

---

## Deployment

### Docker Deployment (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd SCRM

# Start all services
docker-compose up --build -d

# Run migrations
docker-compose exec app php artisan migrate:fresh --seed

# Access the application
# Frontend: http://localhost:5173
# Backend:  http://localhost:8000
```

### Docker Services

| Service | Port | Description |
|---------|------|-------------|
| `nginx` | 8000 | Reverse proxy |
| `app` | 9000 | PHP-FPM backend |
| `mysql` | 3306 | MySQL database |
| `redis` | 6379 | Redis cache |
| `frontend` | 5173 | React SPA |

### Production Deployment

```bash
# Build frontend
cd frontend && npm run build

# Optimize Laravel
cd backend
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Run with production server
php artisan serve --host=0.0.0.0 --port=8000
```

---

## Development

### Available Scripts

**Frontend:**
```bash
npm run dev          # Start development server
npm run build        # Production build
npm run lint         # Run ESLint
npx tsc --noEmit     # Type check
```

**Backend:**
```bash
php artisan serve              # Start dev server
php artisan migrate:fresh --seed  # Reset database
php artisan route:list         # List all routes
php artisan tinker             # Interactive shell
```

### Code Quality

- **Frontend:** ESLint + TypeScript strict mode
- **Backend:** PSR-12 coding standards
- **Forms:** React Hook Form + Zod validation
- **API:** Laravel Form Request validation

### Adding New Features

1. Backend: Create Migration → Model → Service → Controller → Routes
2. Frontend: Create Types → API calls → Store → Components → Pages → Routes

---

## Testing

### Backend API Testing

```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@scrm.com","password":"admin123"}'

# Get customers (with token)
curl http://localhost:8000/api/customers \
  -H "Authorization: Bearer <token>"

# Create order
curl -X POST http://localhost:8000/api/orders \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"product_name":"Test","quantity":1,"price":100}'
```

### Frontend Testing

```bash
# Type check
npx tsc --noEmit

# Build check
npm run build

# Lint check
npm run lint
```

---

## License

This project is proprietary software. All rights reserved.

---

<div align="center">

**Built with modern web technologies for the modern workplace**

React + TypeScript + TailwindCSS + Shadcn UI | Laravel + MySQL + Redis

</div>
