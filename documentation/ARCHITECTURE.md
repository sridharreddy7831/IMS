# 🏗️ Nexarats Full-Stack Architecture

This document describes the interaction between the POS (Point of Sale) system and the Online Storefront.

---

## 🛰️ System Overview

Nexarats is split into two primary segments:
1. **The Core POS (Desktop/Admin)**: Handles inventory, physical billing, vendor management, and business reports.
2. **The Online Store (Customer Facing)**: A web-portal where customers can browse inventory, pre-book items, or place direct orders.

---

## 🔄 Data Synchronization Flow

### 1. Inventory Sync (POS → Web)
When an admin adds a product or updates stock in the POS:
- The data is pushed to the **MongoDB Service**.
- The `isOnline` flag determines if the product appears on the storefront URL.
- Stock is updated in real-time.

### 2. Transaction Flow (Web → POS)
When a customer places an order online:
1. The **Frontend** calls `POST /api/transactions`.
2. The **Backend** saves the order with `source: online`.
3. The **Backend** updates the `StoreCustomer` record (Total Orders/Spent).
4. The order appears in the **Admin Dashboard** (`OnlineStore.tsx`) under the "Orders" tab.
5. The Admin can change status (Confirmed -> Shipped -> Delivered).

### 3. Identity Flow (Unified Customers)
- A "Store Customer" is anyone who logs into the storefront.
- When they first log in, a corresponding "POS Customer" record is created.
- This links online shopping habits with physical store relationships.

---

## 🛠️ Network & Deployment

- **Frontend**: Runs on a high-port (e.g., 3300) and communicates with the backend via REST API.
- **Backend (API)**: Runs on port 5000. It handles all DB requests and WhatsApp communication.
- **Database**: MongoDB (Local or Atlas).

---

## 📂 Folder Structure
```text
NexaratsINV/
├── frontend/             # React application (Vite)
│   ├── src/
│   │   ├── pages/        # Storefront, Admin, Login pages
│   │   ├── services/     # api.ts (API definitions)
│   │   └── types/        # TypeScript interfaces
├── mongodb-service/      # Express Backend
│   ├── models/           # Mongoose schemas
│   ├── routes/           # API endpoints logic
│   ├── whatsapp/         # W-Web.js client logic
│   └── server.js         # Entry point
└── documentation/        # Detailed guides (Current Folder)
```
