# NEXA Inventory Management System — API Testing Guide

This file contains example commands to test the backend API endpoints. You can run these commands in your terminal (Command Prompt, PowerShell, or Git Bash) to verify that the backend and database are working correctly.

> **Base URL:** `http://localhost:5000/api`

---

## 1. Storefront Authentication (New Features)

### Send OTP to WhatsApp
This initiates the login/signup process by sending a 6-digit code via WhatsApp.
```bash
curl -X POST http://localhost:5000/api/auth/send-otp \
     -H "Content-Type: application/json" \
     -d "{\"phone\": \"9000000000\"}"
```

### Login with Password
Authenticate using the password created during signup.
```bash
curl -X POST http://localhost:5000/api/auth/login-password \
     -H "Content-Type: application/json" \
     -d "{\"phone\": \"9000000000\", \"password\": \"your_password_here\"}"
```

### Complete Signup
After verifying the OTP via the frontend, this finalizes the account creation with a name and password.
```bash
curl -X POST http://localhost:5000/api/auth/signup \
     -H "Content-Type: application/json" \
     -d "{\"phone\": \"9000000000\", \"name\": \"John Doe\", \"password\": \"secure123\"}"
```

---

## 2. Products & Inventory

### Get All Products
Fetches the entire product catalog from the `IMS` database.
```bash
curl -X GET http://localhost:5000/api/products
```

### Get a Single Product
Replace `PRODUCT_ID` with an actual ID from the list above.
```bash
curl -X GET http://localhost:5000/api/products/PRODUCT_ID
```

---

## 3. Customers & POS

### Get All Customers
Fetches all retail and online customers.
```bash
curl -X GET http://localhost:5000/api/customers
```

### Add a New POS Customer
Manually create a customer for offline billing.
```bash
curl -X POST http://localhost:5000/api/customers \
     -H "Content-Type: application/json" \
     -d "{\"id\": \"CUST-999\", \"name\": \"Walk-in Customer\", \"phone\": \"9876543210\", \"channel\": \"offline\"}"
```

---

## 4. Transactions & Orders

### Get All Transactions
Fetches the history of both POS sales and Online orders.
```bash
curl -X GET http://localhost:5000/api/transactions
```

### Get Online Orders
Fetches orders filtered specifically for the store (usually requires a session token).
```bash
curl -X GET http://localhost:5000/api/auth/orders \
     -H "X-Session-Token: YOUR_SESSION_TOKEN"
```

---

## How to use these commands:
1.  **PowerShell:** Use `curl.exe` instead of `curl` to avoid the built-in alias.
2.  **Command Prompt:** Copy and paste the commands exactly as shown.
3.  **JSON Errors:** If you get a "Syntax Error", ensure the quotes are escaped correctly (e.g., `\"phone\"`).
