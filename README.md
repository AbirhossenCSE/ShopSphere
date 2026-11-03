# ShopSphere - Supershop Management System (POS & Inventory)

A modern, production-grade management system for supershops and retail departmental stores built with MERN stack and TypeScript.

## 🌟 Key Features
- **Role-Based Access:** Owner (full administrative & profit access) vs Salesman (POS billing only, purchase costs hidden).
- **Inventory Ledger:** Real-time stock counts with `StockMovement` audit logs for all sales, purchases, and adjustments.
- **Decimal Quantity Support:** Easily sell weighted and measured items (e.g. 1.5 kg, 2.5 litres).
- **Fast POS Counter:** High-speed keyboard-friendly billing with Cash/Card/bKash/Nagad options, change calculation, and printable receipts.
- **Supplier & Purchase Orders (Restock):** 1-click purchase order generation from low-stock alerts.
- **Profit & Performance Analytics:** Accurate profit tracking `(Selling Price - Purchase Cost) * Qty` using historical price snapshots.

## 🏗️ Architecture
```
ShopSphere/
├── shared/           # Common TypeScript types, interfaces, & DTOs
├── server/           # Express.js REST API with TypeScript & MongoDB
├── client/           # React + Vite + TypeScript + Tailwind CSS POS Frontend
└── package.json      # Root workspaces configuration
```

## 🚀 Setup & Installation
```bash
# Install all dependencies across workspaces
npm install

# Build shared types
npm run build:shared
```

