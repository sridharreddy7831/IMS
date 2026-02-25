# 🛒 Nexarats Inventory & Online Store

**NexaratsINV** is an all-in-one Smart Inventory Management and Online Storefront system. It bridges the gap between traditional retail operations (POS) and modern e-commerce by providing a unified platform for inventory, billing, and customer-facing digital sales.

---

## ✨ Key Features

### 🏢 Smart POS (Point of Sale)
- **Inventory Management**: Real-time stock tracking, product categorization, and barcode support.
- **Dynamic Billing**: Fast checkout systems with WhatsApp integration for digital bills.
- **Vendor/Customer Management**: Track balances, transaction history, and contact details.
- **Reports**: Daily sales, profit analysis, and expense tracking.

### 🌐 Premium Online Storefront
- **JioMart/BigBasket UI**: High-end, mobile-responsive shopping experience.
- **WhatsApp OTP Login**: Friction-less authentication using only a mobile number.
- **Persistent Profiles**: Saved addresses, order history, and account stats for every customer.
- **Store-to-POS Sync**: Online orders appear instantly in the admin panel for fulfillment.

### 📱 WhatsApp Integration
- **OTP Verification**: Secure login via automated WhatsApp messages.
- **Digital Receipts**: Send bills directly to customer phones upon transaction.
- **Management**: Integrated QR-code setup for linking your business WhatsApp account.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, Lucide Icons |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB (Mongoose ODM) |
| **Automation** | WhatsApp-web.js (Puppeteer) |
| **Styling** | Vanilla CSS (Premium Design System) |

---

## 📂 Project Structure

```text
NexaratsINV/
├── frontend/             # Desktop POS & Online Storefront (React)
├── mongodb-service/      # Main Backend & WhatsApp API (Node/Express)
├── documentation/        # Detailed technical guides
└── API_TESTING_GUIDE.md  # Postman testing instructions
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB** (Local instance or Atlas connection string)
- **WhatsApp** (Business or personal account for pairing)

### 2. Fast Start (Both Services)
You can now start both the Backend (WhatsApp/DB) and the Frontend with a single command from the root folder:
```bash
npm run dev
```

### 3. Manual Setup (Individual Services)
If you need to run them separately, you can do:
```bash
# Backend only
npm run dev --prefix mongodb-service

# Frontend only
npm run dev --prefix frontend
```

---

## 📖 Documentation Index

For detailed guides, please refer to the **[`documentation/`](./documentation/README.md)** folder:

1.  **[Architecture Overview](./documentation/ARCHITECTURE.md)**: How the POS and Web talk to each other.
2.  **[Backend Depth](./documentation/BACKEND.md)**: Models, Routes, and Logic.
3.  **[Frontend Architecture](./documentation/FRONTEND.md)**: Components, State, and UX.
4.  **[API Testing Guide](./API_TESTING_GUIDE.md)**: Postman endpoints & JSON payloads.

---

## 🤝 Support
For any technical issues or feature requests, contact the development lead.

*Nexarats — Elevating Retail Experience.*
