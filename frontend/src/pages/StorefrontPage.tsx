import React, { useState, useEffect, useCallback } from 'react';
import StoreLoginModal from './StoreLogin';
import StorefrontMain from './Storefront';
import { productsApi, preBookingsApi, transactionsApi, customersApi, storeAuthApi } from '../services/api';
import { Product, StoreAddress, StoreCustomerProfile } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';

const StorefrontPage: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [authChecking, setAuthChecking] = useState(true);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [userPhone, setUserPhone] = useState('');
    const [customerProfile, setCustomerProfile] = useState<StoreCustomerProfile | null>(null);
    const [orders, setOrders] = useState<any[]>([]);
    const [wishlistIds, setWishlistIds] = useState<string[]>([]);
    const [sessionToken, setSessionToken] = useLocalStorage<string>('nx_store_session', '');

    const [storeSettings] = useLocalStorage('nx_store_settings', {
        name: 'NEXA Store',
        domain: 'shop.nexapos.com',
        currency: 'INR (₹) - Indian Rupee',
        minOrder: '499',
        isOnline: true,
    });

    // ─── Check existing session on mount ──────────────────────────────────────
    useEffect(() => {
        const checkSession = async () => {
            if (!sessionToken) { setAuthChecking(false); return; }

            // Safety timeout: don't stick on spinner forever
            const timeout = setTimeout(() => {
                if (authChecking) {
                    console.warn('Session check timed out');
                    setAuthChecking(false);
                }
            }, 6000);

            try {
                const res = await storeAuthApi.checkSession(sessionToken);
                if (res.loggedIn) {
                    setIsLoggedIn(true);
                    setUserPhone(res.phone);
                    if (res.customer) {
                        setCustomerProfile(res.customer);
                        setWishlistIds((res.customer.wishlist || []).map((w: any) => w.productId));
                    }
                } else {
                    setSessionToken('');
                }
            } catch (err) {
                console.error('Session check error:', err);
                setSessionToken('');
            } finally {
                clearTimeout(timeout);
                setAuthChecking(false);
            }
        };
        checkSession();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Load products (always — no login required) ───────────────────────────
    const loadProducts = useCallback(async () => {
        try {
            const prods = await productsApi.getAll();
            setProducts(prods.length > 0 ? prods : []);
        } catch {
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadProducts(); }, [loadProducts]);

    // ─── Load orders & wishlist (only when logged in) ─────────────────────────
    const loadOrders = useCallback(async () => {
        if (!sessionToken) return;
        try {
            const res = await storeAuthApi.getOrders(sessionToken);
            if (res.orders) setOrders(res.orders);
        } catch { setOrders([]); }
    }, [sessionToken]);

    const loadWishlist = useCallback(async () => {
        if (!sessionToken) return;
        try {
            const res = await storeAuthApi.getWishlist(sessionToken);
            if (res.wishlist) setWishlistIds(res.wishlist.map((w: any) => w.productId));
        } catch { setWishlistIds([]); }
    }, [sessionToken]);

    useEffect(() => {
        if (isLoggedIn) { loadOrders(); loadWishlist(); }
    }, [isLoggedIn, loadOrders, loadWishlist]);

    // ─── Handle login success ──────────────────────────────────────────────────
    const handleLoginSuccess = (phone: string, token: string, customer?: any) => {
        setSessionToken(token);
        setUserPhone(phone);
        setIsLoggedIn(true);
        setShowAuthModal(false);
        if (customer) {
            setCustomerProfile(customer);
            setWishlistIds((customer.wishlist || []).map((w: any) => w.productId));
        }
        // Force a re-load of orders/wishlist now that we have a token
        loadOrders();
        loadWishlist();
    };

    // ─── Handle logout ─────────────────────────────────────────────────────────
    const handleLogout = async () => {
        try { if (sessionToken) await storeAuthApi.logout(sessionToken); } catch { /* ignore */ }
        setSessionToken(''); setIsLoggedIn(false); setUserPhone('');
        setCustomerProfile(null); setOrders([]); setWishlistIds([]);
        sessionStorage.removeItem('nx_store_tab');
    };

    // ─── Guard: require login before protected actions ─────────────────────────
    const requireLogin = (action: () => void) => {
        if (!isLoggedIn) { setShowAuthModal(true); return; }
        action();
    };

    // ─── Update profile ────────────────────────────────────────────────────────
    const handleUpdateProfile = async (name: string, email: string) => {
        try {
            const res = await storeAuthApi.updateProfile(sessionToken, { name, email });
            if (res.customer) setCustomerProfile(prev => ({ ...prev!, name: res.customer.name, email: res.customer.email }));
        } catch (err) { console.error('Profile update error:', err); }
    };

    // ─── Address CRUD ──────────────────────────────────────────────────────────
    const handleAddAddress = async (address: Omit<StoreAddress, 'id'>) => {
        try {
            const res = await storeAuthApi.addAddress(sessionToken, address);
            if (res.addresses) setCustomerProfile(prev => prev ? { ...prev, addresses: res.addresses } : null);
            return res;
        } catch (err) { console.error('Add address error:', err); throw err; }
    };

    const handleUpdateAddress = async (addrId: string, address: Partial<StoreAddress>) => {
        try {
            const res = await storeAuthApi.updateAddress(sessionToken, addrId, address);
            if (res.addresses) setCustomerProfile(prev => prev ? { ...prev, addresses: res.addresses } : null);
        } catch (err) { console.error('Update address error:', err); }
    };

    const handleDeleteAddress = async (addrId: string) => {
        try {
            const res = await storeAuthApi.deleteAddress(sessionToken, addrId);
            if (res.addresses) setCustomerProfile(prev => prev ? { ...prev, addresses: res.addresses } : null);
        } catch (err) { console.error('Delete address error:', err); }
    };

    // ─── Wishlist toggle (requires login) ─────────────────────────────────────
    const handleToggleWishlist = async (productId: string) => {
        if (!isLoggedIn) { setShowAuthModal(true); return; }
        const isInWishlist = wishlistIds.includes(productId);
        if (isInWishlist) setWishlistIds(prev => prev.filter(id => id !== productId));
        else setWishlistIds(prev => [...prev, productId]);
        try {
            if (isInWishlist) await storeAuthApi.removeFromWishlist(sessionToken, productId);
            else await storeAuthApi.addToWishlist(sessionToken, productId);
        } catch {
            if (isInWishlist) setWishlistIds(prev => [...prev, productId]);
            else setWishlistIds(prev => prev.filter(id => id !== productId));
        }
    };

    // ─── Checkout (requires login) ─────────────────────────────────────────────
    const handleCheckout = async (
        cart: any[],
        total: number,
        gstAmount: number,
        custName?: string,
        custPhone?: string,
        custAddress?: string,
        paymentMethod?: string,
    ) => {
        // This is called from inside the storefront — user must already be logged in to reach checkout
        try {
            const localDate = new Date().toISOString().split('T')[0];
            const custId = `CUST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
            const finalPhone = custPhone?.trim() || userPhone;
            const finalName = custName?.trim() || (customerProfile?.name || `Customer +91${userPhone}`);

            const orderId = `INV-${Math.floor(100000 + Math.random() * 900000)}`;
            const newTxn = {
                id: orderId,
                customerId: finalName ? custId : 'WALK-IN',
                customerName: finalName,
                customerPhone: finalPhone,
                deliveryAddress: custAddress || '',
                items: cart.map(item => ({ ...item, quantity: item.quantity || item.qty || 1 })),
                total,
                paidAmount: total,
                gstAmount,
                date: localDate,
                method: paymentMethod || 'cash',
                paymentMethod: paymentMethod || 'cash',
                status: 'Paid' as const,
                source: 'online' as const,
                orderStatus: 'Pending' as const,
            };
            await transactionsApi.create(newTxn);

            if (customerProfile) {
                setCustomerProfile(prev => prev ? {
                    ...prev,
                    totalOrders: (prev.totalOrders || 0) + 1,
                    totalSpent: (prev.totalSpent || 0) + total,
                } : null);
            }

            setOrders(prev => [newTxn, ...prev]);

            const stockUpdates = cart.map(item => ({
                id: item.id,
                stock: Math.max(0, (products.find(p => p.id === item.id)?.stock || 0) - (item.quantity || item.qty || 1)),
            }));
            productsApi.bulkUpdate(stockUpdates).catch(() => { });
            setTimeout(() => loadProducts(), 1000);
        } catch (err) {
            console.error('Checkout error:', err);
            throw err;
        }
    };

    // ─── Pre-Booking ──────────────────────────────────────────────────────────
    const handlePreBook = async (custId: string, name: string, phone: string, pid: string, pname: string, qty: number) => {
        try {
            const newBooking = {
                id: `PB-${Date.now()}`,
                customerId: custId,
                customerName: name || customerProfile?.name || `Customer ${userPhone}`,
                customerPhone: phone || userPhone,
                productId: pid,
                productName: pname,
                quantity: qty,
                status: 'Pending' as const,
                timestamp: new Date().toISOString()
            };
            await preBookingsApi.create(newBooking);
        } catch (err) { console.error('Pre-booking error:', err); }
    };

    // ─── Auth checking spinner ─────────────────────────────────────────────────
    if (authChecking) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
                <div style={{ width: 52, height: 52, border: '4px solid #d1fae5', borderTopColor: '#10b981', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: 18 }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <p style={{ color: '#94a3b8', fontWeight: 700, fontSize: 13 }}>Loading store…</p>
            </div>
        );
    }

    // ─── Store offline check ──────────────────────────────────────────────────
    if (!storeSettings?.isOnline) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', padding: 32, textAlign: 'center' }}>
                <div style={{ fontSize: 64, marginBottom: 24 }}>🔒</div>
                <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', marginBottom: 12 }}>Store Coming Soon</h1>
                <p style={{ color: '#64748b', fontWeight: 600, maxWidth: 400 }}>
                    {storeSettings?.name || 'NEXA'} is currently being set up. Please check back later.
                </p>
            </div>
        );
    }

    // ─── Main storefront (always shown — login popup on demand) ───────────────
    return (
        <>
            {/* Auth Modal Popup */}
            {showAuthModal && (
                <StoreLoginModal
                    onLoginSuccess={handleLoginSuccess}
                    onClose={() => setShowAuthModal(false)}
                    storeName={storeSettings?.name || 'NEXA Store'}
                />
            )}

            <StorefrontMain
                products={products}
                loadingProducts={loading}
                userPhone={userPhone}
                sessionToken={sessionToken}
                customerProfile={customerProfile}
                orders={orders}
                wishlistIds={wishlistIds}
                storeName={storeSettings?.name || 'NEXA Store'}
                isLoggedIn={isLoggedIn}
                onCheckoutSuccess={handleCheckout}
                onPreBook={handlePreBook}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                onAddAddress={handleAddAddress}
                onUpdateAddress={handleUpdateAddress}
                onDeleteAddress={handleDeleteAddress}
                onReloadOrders={loadOrders}
                onToggleWishlist={handleToggleWishlist}
                onRequireLogin={() => setShowAuthModal(true)}
            />
        </>
    );
};

export default StorefrontPage;
