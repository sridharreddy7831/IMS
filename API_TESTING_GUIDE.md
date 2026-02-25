# 📡 Nexarats Inventory - API Testing Guide (Postman)

This document provides all the necessary endpoints, payloads, and instructions to test the Nexarats Backend API and Database integration using Postman.

**Base URL:** `http://localhost:5000/api`

---

## 🔐 1. Online Store Authentication (WhatsApp OTP)

These endpoints handle the customer login flow for the online storefront.

### A. Send OTP via WhatsApp
*   **Method:** `POST`
*   **URL:** `/auth/send-otp`
*   **Body (JSON):**
    ```json
    {
        "phone": "9999999999"
    }
    ```
    *(Note: The number must be 10 digits and registered on WhatsApp)*

### B. Verify OTP
*   **Method:** `POST`
*   **URL:** `/auth/verify-otp`
*   **Body (JSON):**
    ```json
    {
        "phone": "9999999999",
        "otp": "123456"
    }
    ```
    *Returns a `sessionToken`. Use this token in the headers of protected requests.*

---

## 👤 2. Customer Profile & Addresses (Protected)

*Most of these require the header:* `X-Session-Token: [YOUR_TOKEN]`

### A. Get Current Profile
*   **Method:** `GET`
*   **URL:** `/auth/session`
*   **Headers:** `X-Session-Token: ...`

### B. Update Profile
*   **Method:** `PUT`
*   **URL:** `/auth/profile`
*   **Headers:** `X-Session-Token: ...`
*   **Body (JSON):**
    ```json
    {
        "name": "Jane Doe",
        "email": "jane@example.com"
    }
    ```

### C. Add Delivery Address
*   **Method:** `POST`
*   **URL:** `/auth/addresses`
*   **Headers:** `X-Session-Token: ...`
*   **Body (JSON):**
    ```json
    {
        "label": "Home",
        "name": "Jane Doe",
        "phone": "9999999999",
        "line1": "Flat 101, Sunshine Apartments",
        "line2": "Hitech City",
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500081",
        "isDefault": true
    }
    ```

---

## 🛒 3. Storefront Operations

### A. Fetch All Products
*   **Method:** `GET`
*   **URL:** `/products`

### B. Create Online Order (Transaction)
*   **Method:** `POST`
*   **URL:** `/transactions`
*   **Body (JSON):**
    ```json
    {
        "id": "ORD-123456",
        "customerId": "CUST-999999",
        "customerName": "Jane Doe",
        "customerPhone": "9999999999",
        "total": 1250,
        "gstAmount": 62.5,
        "date": "2024-02-25",
        "source": "online",
        "orderStatus": "Pending",
        "deliveryAddress": "Flat 101, Sunshine Apartments, Hitech City, Hyderabad - 500081",
        "paymentMethod": "UPI",
        "items": [
            {
                "id": "PROD-1",
                "name": "Organic Apples",
                "price": 250,
                "quantity": 5
            }
        ]
    }
    ```

### C. Get My Order History
*   **Method:** `GET`
*   **URL:** `/auth/orders`
*   **Headers:** `X-Session-Token: ...`

---

## 🛠️ 4. Admin Operations (Online Store Management)

### A. List All Registered Store Customers
*   **Method:** `GET`
*   **URL:** `/auth/store-customers`
    *(Used by the admin dashboard to show the loyalty/registered user list)*

### B. Update Order Status
*   **Method:** `PUT`
*   **URL:** `/transactions/[ORDER_ID]`
*   **Body (JSON):**
    ```json
    {
        "orderStatus": "Shipped"
    }
    ```

### C. Sync/Seed Products (Admin Only)
*   **Method:** `POST`
*   **URL:** `/products/seed`
*   **Body (JSON):**
    ```json
    {
        "products": [
            {
                "id": "PROD-2",
                "name": "Fresh Bananas",
                "category": "Fruits",
                "price": 60,
                "stock": 100,
                "isOnline": true
            }
        ]
    }
    ```

---

## 📱 5. WhatsApp API status

### A. Check WhatsApp Connection
*   **Method:** `GET`
*   **URL:** `/whatsapp/status`

### B. Get Pairing QR Code
*   **Method:** `GET`
*   **URL:** `/whatsapp/qr`

---

## 💡 Pro Tips for Testing
1.  **Headers:** Ensure `Content-Type: application/json` is set for all POST/PUT requests.
2.  **Tokens:** After running `verify-otp`, copy-paste the `sessionToken` into the `X-Session-Token` header for all profile/address requests.
3.  **Phone Numbers:** Use standard 10-digit mobile numbers for `send-otp`.
4.  **Database:** You can verify changes by checking the `nexarats` database in MongoDB Compass or Atlas.
