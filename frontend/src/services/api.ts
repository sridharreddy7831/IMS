const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Generic fetch helper with error handling
async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error || `API Error: ${res.status}`);
    }
    return res.json();
}

// ========================
// Products
// ========================
export const productsApi = {
    getAll: () => request<any[]>('/products'),
    getOne: (id: string) => request<any>(`/products/${id}`),
    create: (data: any) => request<any>('/products', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    bulkUpdate: (products: any[]) => request<any[]>('/products/bulk/update', { method: 'PUT', body: JSON.stringify({ products }) }),
    delete: (id: string) => request<any>(`/products/${id}`, { method: 'DELETE' }),
    seed: (products: any[]) => request<any>('/products/seed', { method: 'POST', body: JSON.stringify({ products }) }),
};

// ========================
// Customers
// ========================
export const customersApi = {
    getAll: () => request<any[]>('/customers'),
    getOne: (id: string) => request<any>(`/customers/${id}`),
    create: (data: any) => request<any>('/customers', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/customers/${id}`, { method: 'DELETE' }),
    seed: (customers: any[]) => request<any>('/customers/seed', { method: 'POST', body: JSON.stringify({ customers }) }),
};

// ========================
// Vendors
// ========================
export const vendorsApi = {
    getAll: () => request<any[]>('/vendors'),
    getOne: (id: string) => request<any>(`/vendors/${id}`),
    create: (data: any) => request<any>('/vendors', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/vendors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/vendors/${id}`, { method: 'DELETE' }),
    seed: (vendors: any[]) => request<any>('/vendors/seed', { method: 'POST', body: JSON.stringify({ vendors }) }),
};

// ========================
// Transactions
// ========================
export const transactionsApi = {
    getAll: () => request<any[]>('/transactions'),
    getBySource: (source: 'online' | 'offline') => request<any[]>(`/transactions/source/${source}`),
    getOne: (id: string) => request<any>(`/transactions/${id}`),
    create: (data: any) => request<any>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/transactions/${id}`, { method: 'DELETE' }),
};

// ========================
// Purchases
// ========================
export const purchasesApi = {
    getAll: () => request<any[]>('/purchases'),
    create: (data: any) => request<any>('/purchases', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/purchases/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/purchases/${id}`, { method: 'DELETE' }),
};

// ========================
// Expenses
// ========================
export const expensesApi = {
    getAll: () => request<any[]>('/expenses'),
    create: (data: any) => request<any>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/expenses/${id}`, { method: 'DELETE' }),
};

// ========================
// Pre-Bookings
// ========================
export const preBookingsApi = {
    getAll: () => request<any[]>('/prebookings'),
    create: (data: any) => request<any>('/prebookings', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/prebookings/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/prebookings/${id}`, { method: 'DELETE' }),
};

// ========================
// Users (Admin Management)
// ========================
export const usersApi = {
    getAll: () => request<any[]>('/users'),
    login: (email: string, password: string) => request<any>('/users/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    create: (data: any) => request<any>('/users', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/users/${id}`, { method: 'DELETE' }),
    seed: (users?: any[]) => request<any>('/users/seed', { method: 'POST', body: JSON.stringify({ users }) }),
};

// ========================
// WhatsApp Integration
// ========================
export const whatsappApi = {
    getStatus: () => request<any>('/whatsapp/status'),
    getQr: () => request<any>('/whatsapp/qr'),
    send: (data: { to: string; type?: string; content: string; mediaUrl?: string; mediaFilename?: string; metadata?: any }) =>
        request<any>('/whatsapp/send', { method: 'POST', body: JSON.stringify(data) }),
    sendReceipt: (to: string, receipt: any) =>
        request<any>('/whatsapp/send-receipt', { method: 'POST', body: JSON.stringify({ to, receipt }) }),
    sendBulk: (messages: any[]) =>
        request<any>('/whatsapp/send-bulk', { method: 'POST', body: JSON.stringify({ messages }) }),
    getMessages: (params?: { page?: number; limit?: number; status?: string; to?: string }) => {
        const query = new URLSearchParams();
        if (params?.page) query.set('page', String(params.page));
        if (params?.limit) query.set('limit', String(params.limit));
        if (params?.status) query.set('status', params.status);
        if (params?.to) query.set('to', params.to);
        return request<any>(`/whatsapp/messages?${query.toString()}`);
    },
    requestPairingCode: (phoneNumber: string) =>
        request<any>('/whatsapp/pair', { method: 'POST', body: JSON.stringify({ phoneNumber }) }),
    logout: () => request<any>('/whatsapp/logout', { method: 'POST' }),
    restart: () => request<any>('/whatsapp/restart', { method: 'POST' }),
};

// ========================
// Store Auth (OTP via WhatsApp)
// ========================
export const storeAuthApi = {
    sendOtp: (phone: string) =>
        request<any>('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
    verifyOtp: (phone: string, otp: string) =>
        request<any>('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
    checkSession: (token: string) =>
        request<any>(`/auth/session`, { headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    logout: (token: string) =>
        request<any>('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    getProfile: (token: string) =>
        request<any>('/auth/profile', { headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    updateProfile: (token: string, data: { name: string; email: string }) =>
        request<any>('/auth/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token }, body: JSON.stringify(data) }),
    addAddress: (token: string, address: any) =>
        request<any>('/auth/addresses', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token }, body: JSON.stringify(address) }),
    updateAddress: (token: string, addrId: string, address: any) =>
        request<any>(`/auth/addresses/${addrId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token }, body: JSON.stringify(address) }),
    deleteAddress: (token: string, addrId: string) =>
        request<any>(`/auth/addresses/${addrId}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    getOrders: (token: string) =>
        request<any>('/auth/orders', { headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    getStoreCustomers: () =>
        request<any>('/auth/store-customers'),
    getWishlist: (token: string) =>
        request<any>('/auth/wishlist', { headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    addToWishlist: (token: string, productId: string) =>
        request<any>('/auth/wishlist', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token }, body: JSON.stringify({ productId }) }),
    removeFromWishlist: (token: string, productId: string) =>
        request<any>(`/auth/wishlist/${productId}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token } }),
    // New: signup with phone + name + password (after OTP verified)
    signup: (phone: string, name: string, password: string) =>
        request<any>('/auth/signup', { method: 'POST', body: JSON.stringify({ phone, name, password }) }),
    // New: login with phone + password
    loginWithPassword: (phone: string, password: string) =>
        request<any>('/auth/login-password', { method: 'POST', body: JSON.stringify({ phone, password }) }),
    // New: set/change password
    setPassword: (token: string, password: string) =>
        request<any>('/auth/set-password', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': token }, body: JSON.stringify({ password }) }),
};

// ========================
// Invoice Generation & Sending
// ========================
export const invoicesApi = {
    generate: (transactionId: string, format: 'a4' | 'thermal' = 'a4', shopSettings?: any) =>
        fetch(`${API_BASE}/invoices/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transactionId, format, shopSettings }),
        }).then(res => {
            if (!res.ok) throw new Error('PDF generation failed');
            return res.blob();
        }),
    generateDirect: (bill: any, shopSettings?: any, format: 'a4' | 'thermal' = 'a4') =>
        fetch(`${API_BASE}/invoices/generate-direct`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bill, shopSettings, format }),
        }).then(res => {
            if (!res.ok) throw new Error('PDF generation failed');
            return res.blob();
        }),
    sendWhatsApp: (bill: any, shopSettings?: any, format: 'a4' | 'thermal' = 'a4') =>
        request<any>('/invoices/send-whatsapp', { method: 'POST', body: JSON.stringify({ bill, shopSettings, format }) }),
    sendBulkMessage: (customers: { name: string; phone: string }[], messageTemplate: string) =>
        request<any>('/invoices/send-bulk-message', { method: 'POST', body: JSON.stringify({ customers, messageTemplate }) }),
};

