# 🛒 ShopSphere - Modern Supershop Management & POS System

[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Vite%20%7C%20TailwindCSS-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript%205-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%7C%20Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel Client](https://img.shields.io/badge/Vercel-Live%20Client-000000?logo=vercel&logoColor=white)](https://client-superswart.vercel.app)
[![Vercel Server](https://img.shields.io/badge/Vercel-Live%20Server-000000?logo=vercel&logoColor=white)](https://shopsphere-server-orpin.vercel.app)
[![License](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

**ShopSphere** is a modern, production-grade Point of Sale (POS), real-time inventory ledger, automated restock procurement, financial audit, and multi-counter staff management system designed specifically for supershops, grocery marts, and retail departmental stores.

---

## 🌐 Live Deployments & Demo

Both Frontend and Backend are deployed as separate high-availability projects on **Vercel** with a managed **MongoDB Atlas** cloud database:

| Service | Environment | Live URL | Description |
| :--- | :--- | :--- | :--- |
| **Frontend Application** | Production (Vercel) | [https://client-superswart.vercel.app](https://client-superswart.vercel.app) | React 18 + Vite SPA, responsive POS & analytics |
| **Backend REST API** | Production (Vercel) | [https://shopsphere-server-orpin.vercel.app](https://shopsphere-server-orpin.vercel.app) | Serverless Express REST API connected to MongoDB Atlas |
| **API Health Status** | Production | [https://shopsphere-server-orpin.vercel.app/api/health](https://shopsphere-server-orpin.vercel.app/api/health) | Live serverless health monitor and database state |

### 🔑 Live Demo Credentials
- **Role:** Store Owner (Full Admin & Financial Access)
- **Email / Login ID:** `owner@shopsphere.com`
- **Password:** `owner123456`

---

## 🌟 Key Features & Modules

### ⚡ 1. High-Speed POS Counter Billing
- **Keyboard-First Experience:** Fast counter workflows with intuitive shortcuts (`F2` product search, `Ctrl+Enter` instant checkout, `Esc` clear cart).
- **Barcode Scanner Support:** Instant item addition via standard USB or Bluetooth 1D/2D barcode scanners.
- **Decimal & Weighted Quantities:** Native support for fractional measurements (e.g. `1.250 kg` rice, `2.5 litres` cooking oil, `0.5 kg` lentils, pieces, packets, and boxes).
- **Flexible Discounts:** Apply flat amount (`৳`) or percentage (`%`) discounts with automatic recalculation.
- **Multi-Channel Payments:** Supports Cash, Card, bKash, and Nagad with real-time change calculation.
- **Thermal Receipt Printing:** Formatted 58mm and 80mm thermal receipt generator with store branding, VAT details, cashier identification, and 1-click reprint anytime.
- **Audio & Haptic Feedback:** Cash register sound effects and toast notifications on successful transactions.

---

### 📦 2. Products & Inventory Management
- **Product Catalog:** Comprehensive product directory with category classification, SKU generator, purchase cost, and retail selling price.
- **Decimal Stock Control:** Real-time stock counts that support fractional units (`kg`, `litre`, `piece`, `packet`, `box`, `gram`).
- **Low Stock Alerts:** Automatic threshold detection and low-stock badge counters in the sidebar.
- **Immutable Stock Ledger (`StockMovement`):** Complete audit trail recording every inventory change with source types:
  - `sale` (deducted automatically on completed POS bill)
  - `purchase_order` (added on receiving goods from suppliers)
  - `manual_add` (stock adjustment by owner)
  - `manual_deduct` (damages, breakage, or spoilage)
  - `return_in` (customer returns back to inventory)
  - `return_out` (damaged/expired items returned to vendors)
- **Restock Requests:** Cashiers and counter salesmen can submit stock replenishment requests directly to the store owner.

---

### 🚚 3. Suppliers & Restock Procurement
- **Supplier Directory:** Manage vendor contacts, payment terms, company profiles, and supply categories.
- **Purchase Order (PO) Lifecycle:** Full procurement workflow:
  `Draft` ➔ `Ordered` ➔ `Received` (automatically updates stock ledger and live inventory) ➔ `Cancelled`.
- **1-Click PO Generation:** Generate purchase orders instantly from low-stock product alerts.
- **Supplier History & Ledgers:** Audit past supply invoices and procurement costs.

---

### 📊 4. Financial Audit & Business Reports
- **Sales & Product Profits:**
  - True net gross profit calculated via historical unit cost snapshots: `(Selling Price - Purchase Cost) × Qty`.
  - Product-by-product margin percentage and revenue contribution.
- **Stock In & Purchases:**
  - Audit total procurement expenditures broken down into Purchase Orders, new product registrations, and manual stock intakes.
- **Damages & Losses:**
  - Track broken, expired, and damaged merchandise with exact loss valuation.
- **Returns & Expiry:**
  - Customer return analysis and vendor returns for expired or defective goods.
- **Timeframe Filtering:** Instant aggregation by `Today`, `Last 7 Days`, `This Month`, or custom date ranges.
- **Instant CSV Data Exports:**
  - **Summary Financial Audit CSV:** Executive summary of sales, cost of goods, net margins, purchases, and total losses.
  - **Category Breakdown CSV:** Revenue, units sold, and profit margins aggregated per category.
  - **Product Sales & Profit Ledger CSV:** Granular row-by-row SKU analysis sorted by highest gross profit.
  - **Procurement & Loss CSVs:** Stock addition invoices and damaged/returned items export.

---

### 👥 5. Staff & Counter Salesman Management
- **Role-Based Access Control (RBAC):**
  - **Owner (Admin):** Full executive privileges, financial analytics, purchase costs, inventory control, and staff credential management.
  - **Salesman (Cashier):** Secure POS billing interface only. Sensitive business data (wholesale purchase cost, margins, and financial reports) is strictly protected.
- **Dedicated Submenus:**
  - **Account Manage (`/staff?tab=accounts`):** Create new salesman accounts, update names and phone numbers, reset login passwords, and activate/deactivate counter accounts.
  - **Performance (`/staff?tab=performance`):** Real-time monitoring of each salesman's:
    - Total Sales Revenue (`৳`)
    - Total Completed Customer Bills
    - Average Ticket Size (`৳ / customer`)
    - Today's Sales Volume & Customer Count
    - Latest Active Shift Timestamp
    - **View Sales Receipts Modal:** Browse any salesman's entire billing history and reprint customer receipts with 1 click.

---

### 🎨 6. Store Branding & Logo Upload
- **Custom Supermarket Logo:** Upload store logo images directly or configure custom store names.
- **Dynamic Receipt & Header Display:** The uploaded logo seamlessly appears in the application navigation header and on printed thermal POS receipts.

---

### 📈 7. Executive Overview Dashboard
- **Live Sales & Profit Area Charts:** Real-time revenue vs. net gross profit trends with interactive tooltips.
- **Shift Performance KPIs:** Today's revenue, net profit margin, stock value, and cash flow summary.
- **Top Performing Counter Salesman:** Live leader recognition with sales volume and trophy badge.
- **Mission Control Shortcuts:** Quick navigation pills for POS Billing, Product Inventory, Restock POs, and Reports.
- **Recent Receipts Stream:** Instant reprint access for the latest POS bills.

---

## 🏗️ Architecture & Monorepo Structure

ShopSphere is organized as an npm workspaces monorepo with full-stack TypeScript:

```
ShopSphere/
├── shared/                     # Shared TypeScript Library
│   ├── src/
│   │   ├── types/              # DTOs, interfaces (User, Product, Sale, PO, etc.)
│   │   └── validators/         # Zod schemas shared across client and server
│   └── package.json
│
├── server/                     # Backend REST API (Node.js, Express, TypeScript)
│   ├── api/                    # Vercel Serverless Function entry point (index.ts)
│   ├── src/
│   │   ├── config/             # Environment & database connection
│   │   ├── controllers/        # Business logic (Sale, Product, PO, Report, User)
│   │   ├── middleware/         # Auth (JWT), role guards, error handling, audit logger
│   │   ├── models/             # Mongoose schemas (User, Product, Sale, StockMovement, etc.)
│   │   ├── routes/             # API route definitions
│   │   ├── scripts/            # Database seeder (seed.ts)
│   │   └── validators/         # Request validation schemas
│   ├── vercel.json             # Vercel serverless deployment configuration
│   └── package.json
│
├── client/                     # Frontend Application (React 18, Vite, Tailwind CSS)
│   ├── src/
│   │   ├── components/         # Reusable UI (Sidebar, TopHeader, PrintReceiptModal, etc.)
│   │   ├── context/            # Global state (AuthContext, ToastContext)
│   │   ├── pages/              # Views (Dashboard, POS, Products, Suppliers, Reports, Staff)
│   │   ├── services/           # Axios API client
│   │   └── index.css           # Tailwind CSS & thermal print layout styling
│   ├── vercel.json             # Vercel SPA routing and /api proxy configuration
│   └── package.json
│
└── package.json                # Root workspaces orchestrator
```

---

## 🛠️ Tech Stack

| Domain | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite | High-performance reactive UI |
| **Language** | TypeScript 5 | Strict end-to-end type safety |
| **Styling** | Tailwind CSS | Modern, responsive supershop UI |
| **Icons** | Lucide React | Clean, intuitive iconography |
| **Charts** | Recharts | Revenue, margin, and trend visualizations |
| **Backend** | Node.js + Express | Fast and robust REST API |
| **Database** | MongoDB + Mongoose | Document database with aggregation pipelines |
| **Auth** | JWT + BcryptJS | Secure token authentication & password hashing |
| **Validation** | Zod | Runtime request and DTO schema validation |
| **Print Engine** | Browser Print API + CSS Media | 58mm / 80mm thermal receipts |
| **Hosting** | Vercel (Client & Serverless) | Global CDN edge network and serverless functions |

---

## 🚀 Setup & Installation

### Prerequisites
- **Node.js** >= `18.x`
- **npm** >= `9.x`
- **MongoDB** (Local instance or MongoDB Atlas connection string)

### 1. Clone the Repository
```bash
git clone https://github.com/AbirhossenCSE/ShopSphere.git
cd ShopSphere
```

### 2. Install Dependencies
```bash
# Installs dependencies for shared, server, and client workspaces
npm install
```

### 3. Build Shared Library
```bash
# Compiles shared TypeScript types and DTOs
npm run build:shared
```

### 4. Configure Environment Variables
Create a `.env` file in the `server/` directory:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# MongoDB Connection String (Local or Atlas)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/shopsphere_supershop?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Default Store Owner Credentials (used on seeding)
DEFAULT_OWNER_EMAIL=owner@shopsphere.com
DEFAULT_OWNER_PASSWORD=owner123456
DEFAULT_OWNER_NAME=SuperShop Owner
DEFAULT_OWNER_PHONE=01700000000
```

### 5. Seed Demo Data
Populate the database with realistic supershop categories, weighted products, suppliers, salesmen, purchase orders, and sales history:

```bash
npm run seed
```

### 6. Start Development Servers
Open two terminal windows or run both workspaces:

```bash
# Terminal 1: Backend API (runs on http://localhost:5000)
npm run dev:server

# Terminal 2: Frontend Client (runs on http://localhost:5173)
npm run dev:client
```

---

## 🌐 Deploying to Vercel (CLI)

Both Client and Server can be deployed independently using the Vercel CLI without connecting GitHub:

```bash
# 1. Login to Vercel CLI
vercel login

# 2. Deploy Backend Server
cd server
vercel --prod --yes

# 3. Deploy Frontend Client
cd ../client
vercel --prod --yes
```

---

## 🔑 Default Demo Accounts

After running `npm run seed` or on the live Vercel deployment:

| Role | Email / Login ID | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@shopsphere.com` | `owner123456` | Full administrative, financial, & staff management access |
| **Salesman (Day Shift)** | `salesman1@shopsphere.com` | `salesman123456` | POS Billing & counter operations only |
| **Salesman (Evening Shift)** | `salesman2@shopsphere.com` | `salesman123456` | POS Billing & counter operations only |

---

## ⌨️ POS Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `F2` | Focus search bar to scan barcode or search products |
| `Ctrl + Enter` | Instant checkout & process payment |
| `Esc` | Clear search / Close modal / Reset cart |
| `Enter` (in Quantity) | Update cart item quantity |

---

## 📡 Core REST API Endpoints

### Authentication & Users
- `POST /api/auth/login` — Sign in and receive JWT token
- `GET /api/auth/me` — Fetch current user profile
- `GET /api/users` — List salesmen with aggregated sales and customer metrics
- `POST /api/users` — Create new counter salesman account (Owner only)
- `PATCH /api/users/:id` — Update salesman details, password, or active status

### POS Billing & Sales
- `POST /api/sales` — Create completed sale with stock deduction & profit snapshot
- `GET /api/sales` — List customer bills (filterable by salesman, payment, and date range)
- `GET /api/sales/:id` — Retrieve single receipt details
- `POST /api/sales/:id/void` — Void completed bill and restore inventory

### Products & Inventory
- `GET /api/products` — List catalog products with decimal stock & search
- `POST /api/products` — Register new product (Owner only)
- `PATCH /api/products/:id` — Edit product pricing, stock, or unit details
- `POST /api/products/:id/adjust-stock` — Adjust inventory with reason & movement audit
- `GET /api/inventory/low-stock` — Low-stock threshold alerts
- `GET /api/inventory/movements` — Stock ledger audit trail

### Suppliers & Restock Orders
- `GET /api/suppliers` — List registered vendors
- `POST /api/suppliers` — Add new supplier
- `GET /api/purchase-orders` — List purchase orders
- `POST /api/purchase-orders` — Create new restock order
- `PATCH /api/purchase-orders/:id/status` — Advance PO status (`ordered`, `received`, `cancelled`)

### Financial Reports & Analytics
- `GET /api/reports/dashboard` — Executive KPI summary & revenue charts
- `GET /api/reports/sales-profit` — Product-wise sales and net profit analysis
- `GET /api/reports/stock-intake` — Procurement & stock additions audit
- `GET /api/reports/damages` — Damaged and loss stock audit
- `GET /api/reports/returns` — Customer and supplier return audit

---

## 📦 Production Build

To compile all packages for production deployment:

```bash
# Build shared library, backend, and frontend
npm run build
```

- **Frontend static files:** generated in `client/dist/`
- **Backend JavaScript build:** generated in `server/dist/`
- **Shared library types:** generated in `shared/dist/`

---

## 📄 License

This project is licensed under the **ISC License**. Built with ❤️ for modern retail operations.
