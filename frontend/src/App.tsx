import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';

// Admin layout
import Sidebar from './layouts/Sidebar';
import Header from './layouts/Header';

// Admin pages
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import Inventory from './pages/Inventory';
import Customers from './pages/Customers';
import Vendors from './pages/Vendors';
import Analytics from './pages/Analytics';
import Settings from './pages/settings/Settings';
import OnlineStore from './pages/OnlineStore';
import Storefront from './pages/Storefront';
import Login from './pages/Login';
import AdminAccess from './pages/AdminAccess';
import Expenses from './pages/Expenses';

// Public storefront
import StorefrontPage from './pages/StorefrontPage';

import { useSessionStorage } from './hooks/useSessionStorage';
import { Globe, Lock, ArrowLeft } from 'lucide-react';

import { Page, Product, Customer, Vendor, CartItem, Transaction, PurchaseOrder, User, PreBooking, OrderStatus } from './types';
import { DEFAULT_PRODUCTS, DEFAULT_CUSTOMERS, DEFAULT_VENDORS } from './data/mockData';

import { useLocalStorage } from './hooks/useLocalStorage';
import { productsApi, customersApi, vendorsApi, transactionsApi, purchasesApi, expensesApi, preBookingsApi } from './services/api';

// =============================================
// ADMIN PANEL — mounted at /admin/*
// =============================================
const AdminPanel: React.FC = () => {
    const [page, setPage] = useSessionStorage<Page>('inv_page', 'dashboard');

    // State — starts empty, loaded from MongoDB API
    const [products, setProducts] = useState<Product[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
    const [expenses, setExpenses] = useState<any[]>([]);
    const [preBookings, setPreBookings] = useState<PreBooking[]>([]);
    const [currentUser, setCurrentUser] = useSessionStorage<User | null>('inv_user', null);
    const [dataLoaded, setDataLoaded] = useState(false);

    const [settingsValue] = useLocalStorage('nx_store_settings', {
        name: 'NEXA Store',
        domain: 'shop.nexapos.com',
        currency: 'INR (₹) - Indian Rupee',
        minOrder: '499',
        isOnline: true
    });

    const storeSettings = settingsValue || { name: 'NEXA Store', isOnline: true };

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const navigate = useNavigate();

    // =============================================
    // LOAD ALL DATA FROM MONGODB
    // =============================================
    const loadData = useCallback(async () => {
        try {
            const [prods, custs, vends, txns, purch, exps, pbs] = await Promise.all([
                productsApi.getAll().catch(() => []),
                customersApi.getAll().catch(() => []),
                vendorsApi.getAll().catch(() => []),
                transactionsApi.getAll().catch(() => []),
                purchasesApi.getAll().catch(() => []),
                expensesApi.getAll().catch(() => []),
                preBookingsApi.getAll().catch(() => []),
            ]);

            // If DB is empty, seed with default mock data
            if (prods.length === 0) {
                console.log('🌱 Seeding default products...');
                const seeded = await productsApi.seed(DEFAULT_PRODUCTS);
                setProducts(seeded.products || DEFAULT_PRODUCTS);
            } else {
                setProducts(prods);
            }

            if (custs.length === 0) {
                console.log('🌱 Seeding default customers...');
                const seeded = await customersApi.seed(DEFAULT_CUSTOMERS);
                setCustomers(seeded.customers || DEFAULT_CUSTOMERS);
            } else {
                setCustomers(custs);
            }

            if (vends.length === 0) {
                console.log('🌱 Seeding default vendors...');
                const seeded = await vendorsApi.seed(DEFAULT_VENDORS);
                setVendors(seeded.vendors || DEFAULT_VENDORS);
            } else {
                setVendors(vends);
            }

            setTransactions(txns);
            setPurchases(purch);
            setExpenses(exps);
            setPreBookings(pbs);
            setDataLoaded(true);
            console.log('✅ All data loaded from MongoDB');
        } catch (error) {
            console.error('❌ Failed to load data from MongoDB, falling back to localStorage:', error);
            const fallback = (key: string, def: any) => {
                try {
                    const saved = localStorage.getItem(key);
                    return saved ? JSON.parse(saved) : def;
                } catch { return def; }
            };
            setProducts(fallback('inv_products', DEFAULT_PRODUCTS));
            setCustomers(fallback('inv_customers', DEFAULT_CUSTOMERS));
            setVendors(fallback('inv_vendors', DEFAULT_VENDORS));
            setTransactions(fallback('inv_transactions', []));
            setPurchases(fallback('inv_purchases', []));
            setExpenses(fallback('nx_expenses', []));
            setPreBookings(fallback('inv_prebookings', []));
            setDataLoaded(true);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const hasCredsParams = params.has('view_creds') || params.has('login_email');

        if (hasCredsParams) {
            sessionStorage.removeItem('inv_user');
            setCurrentUser(null);
            setPage('login');
        }
    }, [setCurrentUser, setPage]);

    // Sync currentUser with latest admin changes from localStorage
    useEffect(() => {
        if (!currentUser || currentUser.role === 'Super Admin') return;

        const syncUser = () => {
            const storedAdminsStr = localStorage.getItem('nx_admin_users');
            if (storedAdminsStr) {
                const storedAdmins = JSON.parse(storedAdminsStr);
                const updatedData = storedAdmins.find((u: any) => u.id === currentUser.id);
                if (updatedData) {
                    const hasChanged = JSON.stringify(updatedData.permissions) !== JSON.stringify(currentUser.permissions) ||
                        updatedData.role !== currentUser.role;

                    if (hasChanged) {
                        setCurrentUser({
                            ...currentUser,
                            role: updatedData.role,
                            permissions: updatedData.permissions || {}
                        });
                    }
                } else {
                    handleLogout();
                    alert('Access Revoked: Your administrator account has been removed.');
                }
            }
        };

        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'nx_admin_users') syncUser();
        };

        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [currentUser, setCurrentUser]);

    useEffect(() => {
        document.title = `${currentUser?.name || 'NEXA'} POS - Inventory Control`;
    }, [currentUser]);

    const inventoryValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
    const lowStockCount = products.filter(p => p.status === 'Low Stock' || p.status === 'Out of Stock').length;

    // =============================================
    // SALE HANDLER — Now syncs to MongoDB
    // =============================================
    const handleSale = async (cart: CartItem[], total: number, gstAmount: number, custName?: string, custPhone?: string, custAddress?: string, source: 'online' | 'offline' = 'offline', paid?: number) => {

        // 1. Update Inventory Stocks
        const updatedProducts = products.map(p => {
            const sold = cart.find(c => c.id === p.id);
            if (!sold) return p;
            const newStock = p.stock - sold.quantity;
            return {
                ...p,
                stock: newStock,
                status: (newStock === 0 ? 'Out of Stock' : newStock < 10 ? 'Low Stock' : 'In Stock') as Product['status'],
            };
        });
        setProducts(updatedProducts);

        // Sync stock changes to MongoDB
        const changedProducts = cart.map(c => {
            const updated = updatedProducts.find(p => p.id === c.id);
            return updated ? { id: updated.id, stock: updated.stock, status: updated.status } : null;
        }).filter(Boolean);
        try {
            await productsApi.bulkUpdate(changedProducts as any[]);
        } catch (err) {
            console.error('Stock sync error:', err);
            // Non-blocking but logged
        }

        const now = new Date();
        const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        // 2. Determine Customer ID
        let finalCustId = 'WALK-IN';
        const paidAmount = paid !== undefined ? paid : total;
        const pendingAmount = total > paidAmount ? total - paidAmount : 0;

        if (custName && custName.trim()) {
            const phone = custPhone?.trim() || '';
            const existingCustomer = phone !== ''
                ? customers.find(c => c.phone === phone)
                : null;

            finalCustId = existingCustomer ? existingCustomer.id : `CUST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            if (existingCustomer) {
                const updatedCust = {
                    ...existingCustomer,
                    totalPaid: existingCustomer.totalPaid + paidAmount,
                    pending: (existingCustomer.pending || 0) + pendingAmount,
                    lastTransaction: localDate,
                    totalInvoices: (existingCustomer.totalInvoices || 0) + 1,
                    status: ((existingCustomer.pending || 0) + pendingAmount) > 0 ? 'Partial' as const : 'Paid' as const,
                    address: custAddress || existingCustomer.address
                };
                setCustomers(prev => prev.map(c => c.id === existingCustomer.id ? updatedCust : c));
                try {
                    await customersApi.update(existingCustomer.id, updatedCust);
                } catch (err) {
                    console.error('Customer update error:', err);
                }
            } else {
                const newCustomer: Customer = {
                    id: finalCustId,
                    name: custName.trim(),
                    email: '',
                    phone,
                    totalPaid: paidAmount,
                    pending: pendingAmount,
                    status: pendingAmount > 0 ? 'Partial' : 'Paid',
                    lastTransaction: localDate,
                    totalInvoices: 1,
                    address: custAddress || '',
                };
                setCustomers(prev => [...prev, newCustomer]);
                try {
                    await customersApi.create(newCustomer);
                } catch (err) {
                    console.error('Customer create error:', err);
                }
            }

        } else {
            // Walk-in customer
            setCustomers(prev => {
                if (prev.find(c => c.id === 'WALK-IN')) return prev;
                const walkIn: Customer = {
                    id: 'WALK-IN',
                    name: 'Walk-in Customer',
                    email: '',
                    phone: '',
                    totalPaid: 0,
                    pending: 0,
                    status: 'Paid',
                    lastTransaction: localDate,
                    totalInvoices: 0
                };
                customersApi.create(walkIn).catch(() => { });
                return [...prev, walkIn];
            });
        }

        // 3. Record transaction
        const newTxn: Transaction = {
            id: `INV-${Math.floor(100000 + Math.random() * 900000)}`,
            customerId: finalCustId,
            items: [...cart],
            total: total,
            paidAmount: paidAmount,
            gstAmount: gstAmount,
            date: localDate,
            method: 'cash',
            status: pendingAmount > 0 ? 'Partial' : 'Paid',
            source: source,
            orderStatus: source === 'online' ? 'Pending' : undefined
        };

        setTransactions(prev => [newTxn, ...prev]);
        try {
            await transactionsApi.create(newTxn);
        } catch (err) {
            console.error('Transaction create error:', err);
            alert('Sale recorded locally but failed to save to database. Check connection.');
        }

        // Update Walk-in totals
        if (finalCustId === 'WALK-IN' && source === 'offline') {
            setCustomers(prev => prev.map(c => c.id === 'WALK-IN' ? {
                ...c,
                totalPaid: c.totalPaid + total,
                totalInvoices: (c.totalInvoices || 0) + 1,
                lastTransaction: localDate
            } : c));
        }
    };

    // =============================================
    // HANDLERS — Now sync to MongoDB
    // =============================================
    const handlePreBooking = async (customerId: string, name: string, phone: string, productId: string, productName: string, qty: number) => {
        const newBooking: PreBooking = {
            id: `PB-${Date.now()}`,
            customerId,
            customerName: name,
            customerPhone: phone,
            productId,
            productName,
            quantity: qty,
            status: 'Pending',
            timestamp: new Date().toISOString()
        };
        setPreBookings(prev => [newBooking, ...prev]);
        preBookingsApi.create(newBooking).catch(err => console.error('PreBooking create error:', err));
    };

    const updateOrderStatus = async (txnId: string, newStatus: OrderStatus) => {
        setTransactions(prev => prev.map(t => t.id === txnId ? { ...t, orderStatus: newStatus } : t));
        transactionsApi.update(txnId, { orderStatus: newStatus }).catch(err => console.error('Order status update error:', err));
    };

    const updatePreBookingStatus = async (bookingId: string, newStatus: PreBooking['status']) => {
        setPreBookings(prev => prev.map(pb => pb.id === bookingId ? { ...pb, status: newStatus } : pb));
        preBookingsApi.update(bookingId, { status: newStatus }).catch(err => console.error('PreBooking status update error:', err));
    };

    const handleDeleteCustomer = async (id: string) => {
        if (!window.confirm('Delete this customer and all their history?')) return;

        const originalCustomers = [...customers];
        const originalTxns = [...transactions];

        setCustomers(prev => prev.filter(c => c.id !== id));
        setTransactions(prev => prev.filter(t => t.customerId !== id));

        try {
            await customersApi.delete(id);
        } catch (err) {
            console.error('Customer delete error:', err);
            alert('Failed to delete customer. Reverting...');
            setCustomers(originalCustomers);
            setTransactions(originalTxns);
        }
    };

    const handleDeleteVendor = async (id: string) => {
        setVendors(prev => prev.filter(v => v.id !== id));
        setPurchases(prev => prev.filter(p => p.vendorId !== id));
        vendorsApi.delete(id).catch(err => console.error('Vendor delete error:', err));
    };

    const handleLogout = () => {
        sessionStorage.removeItem('inv_user');
        setCurrentUser(null);
        setPage('login');
        setSidebarOpen(false);
    };

    const handleLogin = (user: User) => {
        setCurrentUser(user);
        setPage('dashboard');
    };

    if (page === 'login' || !currentUser) {
        return <Login onLogin={handleLogin} />;
    }

    // Show loading state while data is being fetched from MongoDB
    if (!dataLoaded) {
        return (
            <div className="h-screen flex flex-col items-center justify-center bg-[#F8F9FC]">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
                <p className="text-slate-500 font-bold text-lg">Loading from database...</p>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-[#F8F9FC]">
            <Sidebar
                activePage={page}
                onPageChange={setPage}
                onLogout={handleLogout}
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                user={currentUser}
            />

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Header
                    activePage={page}
                    onPageChange={setPage}
                    onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                    user={currentUser}
                    onRefresh={loadData}
                    products={products}
                    customers={customers}
                    transactions={transactions}
                />

                <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-8 vyapar-scrollbar bg-[#F8F9FC]" style={{ position: 'relative' }}>
                    {page === 'dashboard' && (
                        <Dashboard
                            onNavigateBilling={() => setPage('billing')}
                            onVisitStore={() => window.open('/', '_blank')}
                            stats={{ inventoryValue, lowStockCount }}
                            products={products}
                            customers={customers}
                            vendors={vendors}
                            transactions={transactions}
                            purchases={purchases}
                            expenses={expenses}
                            user={currentUser}
                            onRefresh={loadData}
                        />


                    )}
                    {page === 'billing' && <Billing user={currentUser} products={products} customers={customers} onSaleSuccess={handleSale} onRefresh={loadData} />}
                    {page === 'inventory' && <Inventory user={currentUser} products={products} onUpdate={setProducts} onRefresh={loadData} />}
                    {page === 'customers' && <Customers user={currentUser} customers={customers} transactions={transactions} onUpdate={setCustomers} onUpdateTransactions={setTransactions} onDelete={handleDeleteCustomer} onRefresh={loadData} />}
                    {page === 'vendors' && <Vendors user={currentUser} vendors={vendors} purchases={purchases} onUpdate={setVendors} onDelete={handleDeleteVendor} onRefresh={loadData} />}
                    {page === 'analytics' && <Analytics user={currentUser} products={products} customers={customers} vendors={vendors} transactions={transactions} onRefresh={loadData} />}
                    {page === 'settings' && <Settings user={currentUser} />}
                    {page === 'online-store' && (
                        <OnlineStore
                            user={currentUser}
                            onVisitStore={() => window.open('/', '_blank')}
                            transactions={transactions.filter(t => t.source === 'online')}
                            customers={customers}
                            onUpdateOrderStatus={updateOrderStatus}
                            preBookings={preBookings}
                            onUpdatePreBooking={updatePreBookingStatus}
                            products={products}
                        />
                    )}
                    {page === 'expenses' && <Expenses user={currentUser} expenses={expenses} onUpdate={setExpenses} onRefresh={loadData} />}
                    {page === 'admin' && <AdminAccess user={currentUser} />}
                    {page === 'storefront' && (
                        storeSettings.isOnline ? (
                            <Storefront
                                products={products}
                                loadingProducts={false}
                                userPhone={currentUser?.email || 'admin'}
                                sessionToken="admin-preview"
                                customerProfile={null}
                                orders={[]}
                                wishlistIds={[]}
                                storeName={storeSettings?.name || 'NEXA Store'}
                                onCheckoutSuccess={async (cart, total, gst, name, phone, addr, method) => handleSale(cart, total, gst, name, phone, addr, 'online')}
                                onPreBook={handlePreBooking}
                                onLogout={() => setPage('online-store')}
                                onUpdateProfile={() => { }}
                                onAddAddress={async () => { return {}; }}
                                onUpdateAddress={() => { }}
                                onDeleteAddress={() => { }}
                                onReloadOrders={() => { }}
                                onToggleWishlist={() => { }}
                                isLoggedIn={true}
                                onRequireLogin={() => { }}
                                onBackToAdmin={() => setPage('online-store')}
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center p-8 text-center animate-in fade-in slide-in-from-bottom-8 duration-500">
                                <div className="w-24 h-24 bg-rose-50 rounded-[40px] flex items-center justify-center mb-8 relative">
                                    <div className="absolute inset-0 bg-rose-500/10 rounded-[40px] animate-ping" />
                                    <div className="bg-rose-500 p-5 rounded-[28px] shadow-xl shadow-rose-200">
                                        <Globe className="w-10 h-10 text-white" />
                                    </div>
                                    <div className="absolute -bottom-2 -right-2 bg-white p-2 rounded-xl shadow-lg border border-rose-100">
                                        <Lock className="w-4 h-4 text-rose-500" />
                                    </div>
                                </div>
                                <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Store is Currently Offline</h1>
                                <p className="text-slate-500 font-bold max-w-sm leading-relaxed mb-10">
                                    The {storeSettings?.name || 'NEXA'} storefront is currently undergoing maintenance. Please contact the administrator or check back later.
                                </p>
                                <button
                                    onClick={() => setPage('online-store')}
                                    className="px-10 py-4 bg-slate-900 text-white font-black rounded-2xl shadow-2xl shadow-slate-200 hover:bg-black transition-all active:scale-95 flex items-center gap-3"
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                    Return to Dashboard
                                </button>
                            </div>
                        )
                    )}
                </main>

            </div>
        </div>
    );
};

// =============================================
// APP — Root router
// =============================================
const App: React.FC = () => {
    return (
        <Routes>
            {/* Public storefront at / */}
            <Route path="/" element={<StorefrontPage />} />

            {/* Admin panel at /admin */}
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/admin/*" element={<AdminPanel />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

export default App;
