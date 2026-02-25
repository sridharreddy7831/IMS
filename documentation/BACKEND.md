# 🛠️ Nexarats Backend Documentation (MongoDB Service)

The Nexarats Backend is a robust Node.js/Express service designed to handle store data, WhatsApp automation, and the online storefront ecosystem. It uses MongoDB for persistence and provides a bridge between physical inventory and digital sales.

---

## 🏗️ Technology Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB (using Mongoose ODM)
- **Messaging:** WhatsApp-web.js (Puppeteer-based)
- **Authentication:** Custom WhatsApp OTP & Persistent Session Management

---

## 🗄️ Database Schema (Models)

### 1. StoreCustomer (`StoreCustomer.js`)
Stores data for customers who use the online storefront.
- `phone`: Primary key (unique).
- `name` / `email`: Profile information.
- `addresses`: Array of delivery addresses with labels (Home, Work, etc.).
- `totalOrders` / `totalSpent`: Lifetime statistics.
- `lastLogin`: Timestamp for session tracking.

### 2. StoreSession (`StoreSession.js`)
Manages persistent user logins.
- `token`: Secure random string for authentication.
- `phone`: Linked user phone.
- `deviceInfo`: Browser/Device snippet.
- **TTL Index:** Sessions automatically expire after 24 hours to ensure security.

### 3. Transaction (`Transaction.js`)
The core model for orders.
- `source`: Distinguishes between `online` (storefront) and `offline` (POS).
- `orderStatus`: Tracks the lifecycle (`Pending` -> `Shipped` -> `Delivered`).
- `items`: Snapshot of products, prices, and quantities at the time of purchase.
- `customerPhone` / `deliveryAddress`: Online-specific delivery data.

### 4. Product (`Product.js`)
- `id`: Shared with POS inventory.
- `isOnline`: Toggle to show/hide items on the storefront.
- `stock`: Real-time stock counts.

---

## 📡 Core API Routes

### 🔐 Authentication (`/api/auth`)
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/send-otp` | `POST` | Generates 6-digit OTP and sends via WhatsApp message. |
| `/verify-otp` | `POST` | Validates OTP and creates a 24h `StoreSession`. |
| `/session` | `GET` | Validates an existing `sessionToken`. |
| `/profile` | `GET/PUT` | Manages customer name and email. |
| `/addresses` | `POST/PUT/DEL`| CRUD operations for customer delivery addresses. |
| `/store-customers`| `GET` | **Admin Only**: List all registered store users. |

### 🛒 Inventory & Sales
- **`/api/products`**: Fetch storefront-ready products and manage stock levels.
- **`/api/transactions`**: Create and retrieve orders. Online orders trigger automatic updates to customer statistics.

### 📱 WhatsApp Service (`/api/whatsapp`)
- **`/status`**: Check if the WhatsApp bot is 'ready', 'loading', or 'disconnected'.
- **`/qr`**: Fetch the QR code image for scanning in WhatsApp Linked Devices.
- **`/send`**: programmatic message sending (used for OTPs and Bills).

---

## 🔄 Integration Logic (Sync)

1. **Customer Sync**: When a user registers via the storefront, the system automatically checks the main `Customer` table. If the phone number is new, it creates a corresponding POS customer record.
2. **Order Flow**: 
   - Online Order → Saved as `Transaction` (source: `online`) → Updates `StoreCustomer` stats → Notifies Admin.
3. **Product Flow**:
   - POS Price/Stock Change → Saved to MongoDB → Instantly reflected in `StorefrontUI`.

---

## 🚀 Running Locally
1. `npm install`
2. Configure `.env` with `MONGODB_URI` and `STORE_NAME`.
3. `npm run dev` (Runs on port 5000 by default).
