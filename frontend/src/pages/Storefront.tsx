import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingCart, Search, User, MapPin, Plus, Minus, X, ChevronRight, Package, LogOut, Home, Briefcase, MoreHorizontal, Check, Clock, Truck, CheckCircle, XCircle, ShoppingBag, Star, Tag, Phone, Mail, Edit2, Trash2, ArrowLeft, Heart, ChevronDown } from 'lucide-react';
import { Product, StoreAddress, StoreCustomerProfile } from '../types';

type TabType = 'shop' | 'account' | 'orders' | 'addresses' | 'wishlist';

interface Props {
    products: Product[];
    loadingProducts: boolean;
    userPhone: string;
    sessionToken: string;
    customerProfile: StoreCustomerProfile | null;
    orders: any[];
    wishlistIds: string[];
    storeName: string;
    onCheckoutSuccess: (cart: any[], total: number, gst: number, name?: string, phone?: string, addr?: string, method?: string) => Promise<void>;
    onPreBook: (custId: string, name: string, phone: string, pid: string, pname: string, qty: number) => void;
    onLogout: () => void;
    onUpdateProfile: (name: string, email: string) => void;
    onAddAddress: (a: Omit<StoreAddress, 'id'>) => Promise<any>;
    onUpdateAddress: (id: string, a: Partial<StoreAddress>) => void;
    onDeleteAddress: (id: string) => void;
    onReloadOrders: () => void;
    onToggleWishlist: (productId: string) => void;
    onBackToAdmin?: () => void;
    isLoggedIn: boolean;
    onRequireLogin: () => void;
}

const CATEGORY_ICONS: Record<string, string> = {
    All: '🛍️', Groceries: '🥦', Fruits: '🍎', Vegetables: '🥕',
    Dairy: '🥛', Snacks: '🍿', Beverages: '🧃', Bakery: '🍞',
    Meat: '🍗', Personal: '🧴', Household: '🧹', Electronics: '📱',
    Clothing: '👕', Health: '💊', Baby: '🍼', Pets: '🐾',
    Stationery: '📚', Sports: '⚽', Toys: '🧸', Other: '📦',
};
function getCatIcon(cat: string) {
    return CATEGORY_ICONS[cat] || '📦';
}

const STATUS_MAP: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    Pending: { icon: <Clock size={14} />, color: '#f59e0b', label: 'Pending' },
    Confirmed: { icon: <Check size={14} />, color: '#3b82f6', label: 'Confirmed' },
    Shipped: { icon: <Truck size={14} />, color: '#8b5cf6', label: 'Shipped' },
    Delivered: { icon: <CheckCircle size={14} />, color: '#10b981', label: 'Delivered' },
    Cancelled: { icon: <XCircle size={14} />, color: '#ef4444', label: 'Cancelled' },
};

const S: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f8fafc', fontFamily: 'Inter,system-ui,sans-serif', transition: 'all 0.3s ease' },
    topBar: { background: '#0d3b00', color: '#fff', fontSize: 12, padding: '4px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
    navbar: { background: '#fff', borderBottom: '1px solid #e2e8f0', position: 'sticky' as const, top: 0, zIndex: 100, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' },
    navInner: { maxWidth: 1280, margin: '0 auto', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12 },
    logo: { fontWeight: 900, fontSize: 24, color: '#15803d', letterSpacing: -1, cursor: 'pointer', whiteSpace: 'nowrap' as const, display: 'flex', alignItems: 'center', gap: 8 },
    searchBox: { flex: 1, display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: 10, padding: '10px 16px', gap: 10, transition: 'all 0.2s', border: '1px solid transparent' },
    searchInput: { flex: 1, border: 'none', background: 'transparent', outline: 'none', fontSize: 14, color: '#0f172a' },
    navBtn: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 2, cursor: 'pointer', padding: '6px 12px', borderRadius: 10, background: 'none', border: 'none', color: '#374151', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' as const, transition: 'all 0.2s' },
    cartBtn: { display: 'flex', alignItems: 'center', gap: 8, background: '#15803d', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 20px', fontWeight: 800, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(21,128,61,0.2)' },
    catBar: { background: '#fff', borderBottom: '1px solid #e2e8f0', overflowX: 'auto' as const, whiteSpace: 'nowrap' as const, position: 'sticky' as const, top: 65, zIndex: 90 },
    catBarInner: { maxWidth: 1280, margin: '0 auto', padding: '0 16px', display: 'flex', gap: 0 },
    catBtn: { display: 'inline-flex', flexDirection: 'column' as const, alignItems: 'center', gap: 4, padding: '12px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '4px solid transparent', transition: 'all 0.2s' },
    body: { maxWidth: 1280, margin: '0 auto', padding: '24px 16px', display: 'flex', gap: 24 },
    sidebar: { width: 220, flexShrink: 0, background: '#fff', borderRadius: 16, padding: 16, height: 'fit-content', position: 'sticky' as const, top: 130, border: '1px solid #e2e8f0', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' },
    sideItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#475569', border: 'none', background: 'none', width: '100%', textAlign: 'left' as const, transition: 'all 0.2s' },
    grid: { flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px,1fr))', gap: 16 },
    card: { background: '#fff', borderRadius: 16, overflow: 'hidden', cursor: 'pointer', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', border: '1px solid #e2e8f0', position: 'relative' as const },
    cardImg: { width: '100%', aspectRatio: '1', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, position: 'relative' as const, overflow: 'hidden' },
    cardBody: { padding: '16px' },
    tag: { fontSize: 11, fontWeight: 800, color: '#15803d', background: '#f0fdf4', borderRadius: 6, padding: '4px 8px', display: 'inline-block', marginBottom: 8 },
    price: { fontWeight: 900, fontSize: 20, color: '#0f172a' },
    mrp: { fontSize: 13, color: '#94a3b8', textDecoration: 'line-through', marginLeft: 8 },
    disc: { fontSize: 11, color: '#fff', fontWeight: 800, background: '#ef4444', borderRadius: 6, padding: '2px 8px' },
    addBtn: { background: '#15803d', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 14px', fontWeight: 800, fontSize: 13, cursor: 'pointer', width: '100%', marginTop: 12, transition: 'all 0.2s', boxShadow: '0 4px 10px rgba(21,128,61,0.1)' },
    qtyRow: { display: 'flex', alignItems: 'center', gap: 0, background: '#f0fdf4', borderRadius: 10, overflow: 'hidden', marginTop: 12, border: '1px solid #86efac' },
    qtyBtn: { background: 'none', border: 'none', color: '#15803d', fontWeight: 900, fontSize: 18, padding: '8px 15px', cursor: 'pointer', flex: 1, transition: 'background 0.2s' },
    qtyNum: { flex: 1, textAlign: 'center' as const, fontWeight: 900, color: '#15803d', fontSize: 15 },
    drawer: { position: 'fixed' as const, inset: 0, zIndex: 200 },
    drawerBg: { position: 'absolute' as const, inset: 0, background: 'rgba(0,0,0,.4)' },
    drawerBox: { position: 'absolute' as const, right: 0, top: 0, bottom: 0, width: '100%', maxWidth: 420, background: '#fff', display: 'flex', flexDirection: 'column' as const, boxShadow: '-4px 0 24px rgba(0,0,0,.15)' },
    overlay: { position: 'fixed' as const, inset: 0, zIndex: 300, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto' as const },
    input: { display: 'block', width: '100%', padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontWeight: 500, outline: 'none', boxSizing: 'border-box' as const, marginTop: 6 },
    label: { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as const, letterSpacing: .5 },
    btn: { padding: '11px 20px', borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: 'pointer', border: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 },
};

const Storefront: React.FC<Props> = ({
    products, loadingProducts, userPhone, sessionToken,
    customerProfile, orders, wishlistIds, storeName,
    onCheckoutSuccess, onPreBook, onLogout,
    onUpdateProfile, onAddAddress, onUpdateAddress, onDeleteAddress, onReloadOrders, onToggleWishlist,
    isLoggedIn,
    onRequireLogin,
}) => {
    const [search, setSearch] = useState('');
    const [activeCat, setActiveCat] = useState('All');
    const [cart, setCart] = useState<{ id: string; qty: number }[]>([]);
    const [cartOpen, setCartOpen] = useState(false);
    const [profileDropdown, setProfileDropdown] = useState(false);

    // Tab persistence: survive page refresh
    const [tab, setTabState] = useState<TabType>(() => {
        const saved = sessionStorage.getItem('nx_store_tab');
        return (saved as TabType) || 'shop';
    });
    const setTab = (t: TabType) => { setTabState(t); sessionStorage.setItem('nx_store_tab', t); };

    // Checkout
    const [showCheckout, setShowCheckout] = useState(false);
    const [selectedAddr, setSelectedAddr] = useState<StoreAddress | null>(null);
    const [custName, setCustName] = useState(customerProfile?.name || '');
    const [custPhone, setCustPhone] = useState(userPhone);
    const [addrText, setAddrText] = useState('');
    const [payMethod, setPayMethod] = useState('upi');
    const [checkoutDone, setCheckoutDone] = useState(false);
    const [checkoutLoading, setCheckoutLoading] = useState(false);

    // Address form
    const [showAddrForm, setShowAddrForm] = useState(false);
    const [editingAddr, setEditingAddr] = useState<StoreAddress | null>(null);
    const [addrForm, setAddrForm] = useState({ label: 'Home', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
    const [addrLoading, setAddrLoading] = useState(false);

    // Profile edit
    const [editProfile, setEditProfile] = useState(false);
    const [profileName, setProfileName] = useState(customerProfile?.name || '');
    const [profileEmail, setProfileEmail] = useState(customerProfile?.email || '');

    // Password change state
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [pwdLoading, setPwdLoading] = useState(false);
    const [pwdError, setPwdError] = useState('');
    const [pwdSuccess, setPwdSuccess] = useState('');

    const handleSetPassword = async () => {
        if (newPassword.length < 6) { setPwdError('Password must be at least 6 characters'); return; }
        if (newPassword !== confirmPassword) { setPwdError('Passwords do not match'); return; }
        setPwdLoading(true); setPwdError(''); setPwdSuccess('');
        try {
            const { storeAuthApi } = await import('../services/api');
            await storeAuthApi.setPassword(sessionToken, newPassword);
            setPwdSuccess('Password updated successfully!');
            setNewPassword(''); setConfirmPassword('');
            setTimeout(() => { setShowPasswordForm(false); setPwdSuccess(''); }, 2000);
        } catch (err: any) { setPwdError(err.message || 'Failed to update password'); }
        finally { setPwdLoading(false); }
    };

    const categories = useMemo(() => ['All', ...Array.from(new Set(products.map(p => p.category)))], [products]);

    const filtered = useMemo(() => products.filter(p => {
        const ms = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
        const mc = activeCat === 'All' || p.category === activeCat;
        return ms && mc;
    }), [products, search, activeCat]);

    const getQty = (id: string) => cart.find(c => c.id === id)?.qty || 0;

    const addToCart = (p: Product) => {
        if (!isLoggedIn) { onRequireLogin(); return; }
        if (p.stock <= 0) return;
        setCart(prev => {
            const ex = prev.find(c => c.id === p.id);
            if (ex) {
                if (ex.qty >= p.stock) return prev;
                return prev.map(c => c.id === p.id ? { ...c, qty: c.qty + 1 } : c);
            }
            return [...prev, { id: p.id, qty: 1 }];
        });
    };

    const changeQty = (id: string, delta: number) => {
        setCart(prev => prev.map(c => c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c).filter(c => c.qty > 0));
    };

    const resolved = useMemo(() => cart.map(c => {
        const p = products.find(pp => pp.id === c.id);
        if (!p) return null;
        const base = p.price * c.qty;
        const gstRate = p.gstRate || 0;
        const incl = p.taxType === 'Inclusive';
        const tax = incl ? base - base / (1 + gstRate / 100) : base * gstRate / 100;
        const total = incl ? base : base + tax;
        return { p, qty: c.qty, tax, total };
    }).filter(Boolean) as { p: Product; qty: number; tax: number; total: number }[], [cart, products]);

    const cartTotal = resolved.reduce((s, i) => s + i.total, 0);
    const cartTax = resolved.reduce((s, i) => s + i.tax, 0);
    const cartCount = resolved.reduce((s, i) => s + i.qty, 0);

    const openCheckout = () => {
        setCustName(customerProfile?.name || '');
        setCustPhone(userPhone);
        const def = customerProfile?.addresses?.find(a => a.isDefault);
        setSelectedAddr(def || null);
        setAddrText(def ? `${def.line1}${def.line2 ? ', ' + def.line2 : ''}, ${def.city}, ${def.state} - ${def.pincode} ` : '');
        setCheckoutDone(false);
        setShowCheckout(true);
        setCartOpen(false);
    };

    const placeOrder = async () => {
        setCheckoutLoading(true);
        try {
            const addr = selectedAddr
                ? `${selectedAddr.line1}${selectedAddr.line2 ? ', ' + selectedAddr.line2 : ''}, ${selectedAddr.city}, ${selectedAddr.state} - ${selectedAddr.pincode} `
                : addrText;
            await onCheckoutSuccess(
                resolved.map(i => ({ ...i.p, quantity: i.qty })),
                cartTotal, cartTax, custName, custPhone, addr, payMethod
            );
            setCheckoutDone(true);
            setCart([]);
        } catch (e) { alert('Order failed. Please try again.'); }
        setCheckoutLoading(false);
    };

    const saveAddress = async () => {
        if (!addrForm.name || !addrForm.line1 || !addrForm.city || !addrForm.state || !addrForm.pincode) {
            alert('Please fill all required fields.'); return;
        }
        setAddrLoading(true);
        try {
            if (editingAddr) {
                await onUpdateAddress(editingAddr.id, addrForm);
            } else {
                await onAddAddress({ ...addrForm, isDefault: !customerProfile?.addresses?.length });
            }
            setShowAddrForm(false); setEditingAddr(null);
            setAddrForm({ label: 'Home', name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
        } catch { alert('Failed to save address.'); }
        setAddrLoading(false);
    };

    const openAddAddr = () => {
        setEditingAddr(null);
        setAddrForm({ label: 'Home', name: customerProfile?.name || '', phone: userPhone, line1: '', line2: '', city: '', state: '', pincode: '' });
        setShowAddrForm(true);
    };

    const openEditAddr = (a: StoreAddress) => {
        setEditingAddr(a);
        setAddrForm({ label: a.label, name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode });
        setShowAddrForm(true);
    };

    const getStatusInfo = (s: string) => STATUS_MAP[s] || STATUS_MAP['Pending'];

    return (
        <div style={S.page}>
            {/* Green top info bar */}
            <div style={S.topBar}>
                <span>🚀 Fast delivery | Fresh products daily</span>
                <span>📞 Store Helpline: +91 {userPhone}</span>
            </div>

            {/* Main Navbar */}
            <div style={S.navbar}>
                <div style={S.navInner}>
                    <div style={S.logo} onClick={() => setTab('shop')}>
                        🛒 {storeName}
                    </div>

                    {/* Location */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', color: '#374151', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', padding: '6px 8px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                        <MapPin size={14} color="#15803d" />
                        <span style={{ color: '#15803d', fontSize: 11 }}>Deliver to</span>
                        <span style={{ maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {customerProfile?.addresses?.find(a => a.isDefault)?.city || 'Select area'}
                        </span>
                        <ChevronRight size={12} />
                    </div>

                    {/* Search */}
                    <div style={S.searchBox}>
                        <Search size={16} color="#94a3b8" />
                        <input style={S.searchInput} placeholder={`Search in ${storeName}...`} value={search} onChange={e => setSearch(e.target.value)} />
                    </div>

                    {/* Profile Dropdown */}
                    <div style={{ position: 'relative' }}>
                        <button style={S.navBtn} onClick={() => isLoggedIn ? setProfileDropdown(!profileDropdown) : onRequireLogin()}>
                            <User size={20} />
                            <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                {isLoggedIn ? (customerProfile?.name?.split(' ')[0] || 'Account') : 'Login / Sign Up'}
                                {isLoggedIn && <ChevronDown size={10} />}
                            </span>
                        </button>
                        {isLoggedIn && profileDropdown && <>
                            <div style={{ position: 'fixed', inset: 0, zIndex: 149 }} onClick={() => setProfileDropdown(false)} />
                            <div style={{ position: 'absolute', top: '100%', right: 0, background: '#fff', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,.15)', padding: '8px 0', minWidth: 200, zIndex: 150, border: '1px solid #e2e8f0' }}>
                                <div style={{ padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
                                    <div style={{ fontWeight: 800, fontSize: 14 }}>{customerProfile?.name || 'Customer'}</div>
                                    <div style={{ fontSize: 12, color: '#94a3b8' }}>+91 {userPhone}</div>
                                </div>
                                {[
                                    { icon: <User size={16} />, label: 'My Profile', action: () => { setTab('account'); setProfileDropdown(false); } },
                                    { icon: <Package size={16} />, label: 'My Orders', action: () => { setTab('orders'); onReloadOrders(); setProfileDropdown(false); } },
                                    { icon: <Heart size={16} />, label: 'My Wishlist', action: () => { setTab('wishlist'); setProfileDropdown(false); } },
                                    { icon: <MapPin size={16} />, label: 'My Addresses', action: () => { setTab('addresses'); setProfileDropdown(false); } },
                                ].map((item, i) => (
                                    <button key={i} onClick={item.action} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151', textAlign: 'left' }}
                                        onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')} onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                                        {item.icon} {item.label}
                                    </button>
                                ))}
                                <div style={{ borderTop: '1px solid #f1f5f9', margin: '4px 0' }} />
                                <button onClick={() => { setProfileDropdown(false); onLogout(); }} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#ef4444', textAlign: 'left' }}
                                    onMouseEnter={e => (e.currentTarget.style.background = '#fef2f2')} onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                                    <LogOut size={16} /> Logout
                                </button>
                            </div>
                        </>}
                    </div>

                    {/* Wishlist */}
                    <button style={S.navBtn} onClick={() => isLoggedIn ? setTab('wishlist') : onRequireLogin()}>
                        <div style={{ position: 'relative' }}>
                            <Heart size={20} fill={isLoggedIn && wishlistIds.length > 0 ? '#ef4444' : 'none'} color={isLoggedIn && wishlistIds.length > 0 ? '#ef4444' : '#374151'} />
                            {isLoggedIn && wishlistIds.length > 0 && <span style={{ position: 'absolute', top: -6, right: -8, background: '#ef4444', color: '#fff', borderRadius: 10, fontSize: 9, fontWeight: 800, padding: '1px 5px', minWidth: 16, textAlign: 'center' }}>{wishlistIds.length}</span>}
                        </div>
                        <span>Wishlist</span>
                    </button>

                    {/* Cart */}
                    <button style={S.cartBtn} onClick={() => isLoggedIn ? setCartOpen(true) : onRequireLogin()}>
                        <ShoppingCart size={18} />
                        <span>{isLoggedIn && cartCount > 0 ? `${cartCount} item${cartCount > 1 ? 's' : ''} ` : 'Cart'}</span>
                        {isLoggedIn && cartCount > 0 && <span>| ₹{Math.round(cartTotal)}</span>}
                    </button>
                </div>
            </div>

            {/* Category scroll bar */}
            <div style={S.catBar}>
                <div style={S.catBarInner}>
                    {categories.map(cat => (
                        <button key={cat} style={{ ...S.catBtn, color: activeCat === cat ? '#15803d' : '#64748b', borderBottomColor: activeCat === cat ? '#15803d' : 'transparent', background: 'none' }}
                            onClick={() => { setActiveCat(cat); setTab('shop'); }}>
                            <span style={{ fontSize: 20 }}>{getCatIcon(cat)}</span>
                            <span>{cat}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Body */}
            {tab === 'shop' && (
                <div style={S.body}>
                    {/* Sidebar */}
                    <div style={{ ...S.sidebar, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, padding: '4px 10px 8px' }}>Categories</div>
                        {categories.map(cat => (
                            <button key={cat} style={{ ...S.sideItem, background: activeCat === cat ? '#f0fdf4' : 'none', color: activeCat === cat ? '#15803d' : '#374151' }}
                                onClick={() => setActiveCat(cat)}>
                                <span style={{ fontSize: 18 }}>{getCatIcon(cat)}</span>
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Products */}
                    <div style={{ flex: 1 }}>
                        {/* Banner */}
                        <div style={{ background: 'linear-gradient(135deg,#15803d,#166534)', borderRadius: 12, padding: '20px 28px', marginBottom: 16, color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 700, opacity: .7, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 }}>Welcome back 👋</div>
                                <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Fresh Picks, Fast Delivery</div>
                                <div style={{ fontSize: 13, opacity: .8 }}>
                                    {customerProfile?.name ? `Hi ${customerProfile.name} !` : ` + 91 ${userPhone} `} • {products.filter(p => p.stock > 0).length} items available
                                </div>
                            </div>
                            <div style={{ fontSize: 64 }}>🛒</div>
                        </div>

                        {loadingProducts ? (
                            <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8', fontWeight: 700 }}>Loading products...</div>
                        ) : filtered.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: 60 }}>
                                <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
                                <div style={{ color: '#94a3b8', fontWeight: 700 }}>No products found</div>
                            </div>
                        ) : (
                            <>
                                <div style={{ marginBottom: 10, fontSize: 13, color: '#64748b', fontWeight: 600 }}>
                                    Showing <strong>{filtered.length}</strong> products {activeCat !== 'All' ? `in ${activeCat} ` : ''}
                                </div>
                                <div style={S.grid}>
                                    {filtered.map(p => {
                                        const qty = getQty(p.id);
                                        const disc = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
                                        return (
                                            <div key={p.id} style={{ ...S.card, boxShadow: qty > 0 ? '0 0 0 2px #15803d' : 'none' }}
                                                onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,.1)')}
                                                onMouseLeave={e => (e.currentTarget.style.boxShadow = qty > 0 ? '0 0 0 2px #15803d' : 'none')}>
                                                <div style={S.cardImg}>
                                                    {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        : <span style={{ fontSize: 56 }}>{getCatIcon(p.category)}</span>}

                                                    {/* Wishlist Toggle */}
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); onToggleWishlist(p.id); }}
                                                        style={{ position: 'absolute', top: 8, right: 8, zIndex: 10, background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.1)', transition: 'all 0.2s' }}
                                                        onMouseEnter={e => e.currentTarget.style.background = '#fff'}
                                                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.8)'}
                                                    >
                                                        <Heart size={16} fill={wishlistIds.includes(p.id) ? '#ef4444' : 'none'} color={wishlistIds.includes(p.id) ? '#ef4444' : '#64748b'} />
                                                    </button>

                                                    {disc > 0 && <span style={{ position: 'absolute', top: 8, left: 8, background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 4 }}>{disc}% OFF</span>}
                                                    {p.stock <= 0 && <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: '#fff', fontWeight: 800, fontSize: 12 }}>Out of Stock</span></div>}
                                                </div>
                                                <div style={S.cardBody}>
                                                    <span style={S.tag}>{p.category}</span>
                                                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', margin: '4px 0', lineHeight: 1.3 }}>{p.name}</div>
                                                    {p.unit && <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>{p.unit}</div>}
                                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, flexWrap: 'wrap' }}>
                                                        <span style={S.price}>₹{p.price}</span>
                                                        {p.mrp > p.price && <span style={S.mrp}>₹{p.mrp}</span>}
                                                        {disc > 0 && <span style={S.disc}>{disc}% off</span>}
                                                    </div>
                                                    <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 4 }}>{p.taxType === 'Inclusive' ? 'Incl. GST' : `+ ${p.gstRate}% GST`}</div>
                                                    {p.stock > 0 ? (
                                                        qty === 0 ? (
                                                            <button style={S.addBtn} onClick={() => addToCart(p)}>+ Add to Cart</button>
                                                        ) : (
                                                            <div style={S.qtyRow}>
                                                                <button style={S.qtyBtn} onClick={() => changeQty(p.id, -1)}>−</button>
                                                                <span style={S.qtyNum}>{qty}</span>
                                                                <button style={{ ...S.qtyBtn, color: qty >= p.stock ? '#94a3b8' : '#15803d' }} onClick={() => changeQty(p.id, 1)} disabled={qty >= p.stock}>+</button>
                                                            </div>
                                                        )
                                                    ) : (
                                                        <button style={{ ...S.addBtn, background: '#e2e8f0', color: '#94a3b8', cursor: 'default' }}
                                                            onClick={() => onPreBook(`CUST - ${Date.now()} `, customerProfile?.name || '', userPhone, p.id, p.name, 1)}>
                                                            Notify Me
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Account Tab — JioMart-style */}
            {tab === 'account' && (
                <div style={{ maxWidth: 640, margin: '24px auto', padding: '0 16px' }}>
                    {/* Profile Card */}
                    <div style={{ background: 'linear-gradient(135deg,#15803d,#166534)', borderRadius: 16, padding: '28px 24px', marginBottom: 16, color: '#fff', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,.08)' }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                            <div style={{ width: 64, height: 64, background: 'rgba(255,255,255,.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 900, border: '3px solid rgba(255,255,255,.4)', flexShrink: 0 }}>
                                {(customerProfile?.name || userPhone).charAt(0).toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 900, fontSize: 20, marginBottom: 2 }}>{customerProfile?.name || 'Customer'}</div>
                                <div style={{ fontSize: 13, opacity: .8, display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} /> +91 {userPhone}</div>
                                {customerProfile?.email && <div style={{ fontSize: 12, opacity: .7, display: 'flex', alignItems: 'center', gap: 4 }}><Mail size={12} /> {customerProfile.email}</div>}
                            </div>
                            <button style={{ background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.3)', color: '#fff', borderRadius: 8, padding: '8px 14px', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }} onClick={() => setEditProfile(!editProfile)}>
                                <Edit2 size={12} /> {editProfile ? 'Cancel' : 'Edit'}
                            </button>
                        </div>
                    </div>

                    {/* Edit Profile Form */}
                    {editProfile && (
                        <div style={{ background: '#fff', borderRadius: 12, padding: 20, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                            <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12, color: '#374151' }}>Edit Profile</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                <div><label style={S.label}>Full Name</label><input style={S.input} value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Enter your name" /></div>
                                <div><label style={S.label}>Email (optional)</label><input style={S.input} value={profileEmail} onChange={e => setProfileEmail(e.target.value)} placeholder="Enter your email" /></div>
                                <button style={{ ...S.btn, background: '#15803d', color: '#fff', justifyContent: 'center' }} onClick={() => { onUpdateProfile(profileName, profileEmail); setEditProfile(false); }}>Save Changes</button>
                            </div>
                        </div>
                    )}

                    {/* Stats Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
                        <div style={{ background: '#fff', borderRadius: 12, padding: '16px 12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d' }}>{customerProfile?.totalOrders || 0}</div>
                            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Orders</div>
                        </div>
                        <div style={{ background: '#fff', borderRadius: 12, padding: '16px 12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: 24, fontWeight: 900, color: '#15803d' }}>₹{(customerProfile?.totalSpent || 0).toLocaleString()}</div>
                            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Spent</div>
                        </div>
                        <div style={{ background: '#fff', borderRadius: 12, padding: '16px 12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: 24, fontWeight: 900, color: '#ef4444' }}>{wishlistIds.length}</div>
                            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Wishlist</div>
                        </div>
                    </div>

                    {/* Security section (Password) */}
                    <div style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: showPasswordForm ? 12 : 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 36, height: 36, background: '#f8fafc', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Lock size={18} color="#64748b" />
                                </div>
                                <div style={{ fontSize: 14, fontWeight: 700, color: '#374151' }}>Account Security</div>
                            </div>
                            <button onClick={() => setShowPasswordForm(!showPasswordForm)} style={{ background: 'none', border: 'none', color: '#15803d', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                                {showPasswordForm ? 'Close' : 'Set Password'}
                            </button>
                        </div>

                        {showPasswordForm && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
                                <p style={{ fontSize: 11, color: '#64748b', margin: 0 }}>Set a password to log in without WhatsApp OTP next time.</p>
                                <div>
                                    <label style={S.label}>New Password</label>
                                    <input type="password" style={S.input} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 6 characters" />
                                </div>
                                <div>
                                    <label style={S.label}>Confirm Password</label>
                                    <input type="password" style={S.input} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" />
                                </div>
                                {pwdError && <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>{pwdError}</div>}
                                {pwdSuccess && <div style={{ fontSize: 11, color: '#15803d', fontWeight: 600 }}>{pwdSuccess}</div>}
                                <button disabled={pwdLoading} onClick={handleSetPassword} style={{ ...S.btn, background: '#15803d', color: '#fff', justifyContent: 'center' }}>
                                    {pwdLoading ? 'Updating...' : 'Save Password'}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Quick Actions Grid */}
                    <div style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 14, color: '#0f172a' }}>Quick Actions</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                            {[
                                { icon: <Package size={22} color="#3b82f6" />, label: 'My Orders', bg: '#eff6ff', action: () => { setTab('orders'); onReloadOrders(); } },
                                { icon: <Heart size={22} color="#ef4444" />, label: 'Wishlist', bg: '#fef2f2', action: () => setTab('wishlist') },
                                { icon: <MapPin size={22} color="#8b5cf6" />, label: 'Addresses', bg: '#f5f3ff', action: () => setTab('addresses') },
                            ].map((item, i) => (
                                <button key={i} onClick={item.action} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 8px', border: 'none', background: item.bg, borderRadius: 12, cursor: 'pointer', transition: 'transform .15s' }}
                                    onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.02)')} onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}>
                                    {item.icon}
                                    <span style={{ fontSize: 11, fontWeight: 700, color: '#374151' }}>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Logout Button */}
                    <button onClick={onLogout} style={{ width: '100%', padding: '14px 0', border: '1px solid #fecaca', background: '#fef2f2', color: '#ef4444', borderRadius: 12, fontWeight: 800, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
                        <LogOut size={18} /> Logout
                    </button>
                </div>
            )}

            {/* Orders Tab */}
            {tab === 'orders' && (
                <div style={{ maxWidth: 720, margin: '24px auto', padding: '0 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setTab('account')}><ArrowLeft size={20} /></button>
                        <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>My Orders</h2>
                    </div>
                    {orders.length === 0 ? (
                        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center' }}>
                            <div style={{ fontSize: 56, marginBottom: 12 }}>📦</div>
                            <div style={{ fontWeight: 700, color: '#64748b' }}>No orders yet</div>
                            <button style={{ ...S.btn, background: '#15803d', color: '#fff', marginTop: 16 }} onClick={() => setTab('shop')}>Start Shopping</button>
                        </div>
                    ) : orders.map(order => {
                        const st = getStatusInfo(order.orderStatus || 'Pending');
                        return (
                            <div key={order.id} style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                    <div>
                                        <div style={{ fontWeight: 800, fontSize: 15 }}>Order #{order.id}</div>
                                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{new Date(order.createdAt || order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', padding: '4px 10px', borderRadius: 20, color: st.color, fontWeight: 700, fontSize: 12 }}>
                                        {st.icon} {st.label}
                                    </div>
                                </div>
                                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                                    {(order.items || []).slice(0, 3).map((item: any, i: number) => (
                                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#374151', padding: '3px 0' }}>
                                            <span>{item.name} × {item.quantity || item.qty || 1}</span>
                                            <span style={{ fontWeight: 700 }}>₹{((item.price || 0) * (item.quantity || item.qty || 1)).toLocaleString()}</span>
                                        </div>
                                    ))}
                                    {(order.items || []).length > 3 && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>+{order.items.length - 3} more items</div>}
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                                    <div style={{ fontSize: 12, color: '#64748b' }}>{order.method || 'UPI'} • {order.items?.length || 0} items</div>
                                    <div style={{ fontWeight: 900, fontSize: 16, color: '#15803d' }}>₹{(order.total || 0).toLocaleString()}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Addresses Tab */}
            {tab === 'addresses' && (
                <div style={{ maxWidth: 640, margin: '24px auto', padding: '0 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setTab('account')}><ArrowLeft size={20} /></button>
                            <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>My Addresses</h2>
                        </div>
                        <button style={{ ...S.btn, background: '#15803d', color: '#fff', fontSize: 13 }} onClick={openAddAddr}><Plus size={14} /> Add New</button>
                    </div>
                    {(!customerProfile?.addresses || customerProfile.addresses.length === 0) ? (
                        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center' }}>
                            <MapPin size={48} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                            <div style={{ fontWeight: 700, color: '#64748b', marginBottom: 16 }}>No addresses saved</div>
                            <button style={{ ...S.btn, background: '#15803d', color: '#fff' }} onClick={openAddAddr}><Plus size={14} /> Add Address</button>
                        </div>
                    ) : (
                        customerProfile.addresses.map(a => (
                            <div key={a.id} style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, border: a.isDefault ? '2px solid #15803d' : '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                        <span style={{ fontSize: 14 }}>{a.label === 'Home' ? <Home size={14} /> : a.label === 'Work' ? <Briefcase size={14} /> : <MoreHorizontal size={14} />}</span>
                                        <span style={{ fontWeight: 800, fontSize: 14 }}>{a.label}</span>
                                        {a.isDefault && <span style={{ background: '#f0fdf4', color: '#15803d', fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4 }}>Default</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => openEditAddr(a)}><Edit2 size={16} /></button>
                                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }} onClick={() => { if (confirm('Delete this address?')) onDeleteAddress(a.id); }}><Trash2 size={16} /></button>
                                    </div>
                                </div>
                                <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.5 }}>
                                    <div style={{ fontWeight: 600 }}>{a.name} • {a.phone}</div>
                                    <div>{a.line1}{a.line2 ? ', ' + a.line2 : ''}</div>
                                    <div>{a.city}, {a.state} - {a.pincode}</div>
                                </div>
                                {!a.isDefault && <button style={{ marginTop: 8, background: 'none', border: '1px solid #15803d', color: '#15803d', borderRadius: 6, padding: '4px 10px', fontWeight: 700, fontSize: 12, cursor: 'pointer' }} onClick={() => onUpdateAddress(a.id, { isDefault: true })}>Set as Default</button>}
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Wishlist Tab */}
            {tab === 'wishlist' && (
                <div style={{ maxWidth: 720, margin: '24px auto', padding: '0 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                        <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }} onClick={() => setTab('shop')}><ArrowLeft size={20} /></button>
                        <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>My Wishlist</h2>
                        <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>({wishlistIds.length} items)</span>
                    </div>
                    {wishlistIds.length === 0 ? (
                        <div style={{ background: '#fff', borderRadius: 12, padding: 48, textAlign: 'center' }}>
                            <Heart size={48} color="#e2e8f0" style={{ margin: '0 auto 12px' }} />
                            <div style={{ fontWeight: 700, color: '#64748b', marginBottom: 4 }}>Your wishlist is empty</div>
                            <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>Save items you love to buy them later</div>
                            <button style={{ ...S.btn, background: '#15803d', color: '#fff' }} onClick={() => setTab('shop')}>Start Shopping</button>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                            {wishlistIds.map(pid => {
                                const p = products.find(pp => pp.id === pid);
                                if (!p) return null;
                                const qty = getQty(p.id);
                                const disc = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
                                return (
                                    <div key={p.id} style={{ ...S.card, position: 'relative' as const }}>
                                        <button onClick={() => onToggleWishlist(p.id)} style={{ position: 'absolute', top: 8, right: 8, zIndex: 10, background: '#fff', border: 'none', borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,.1)' }}>
                                            <Heart size={16} fill="#ef4444" color="#ef4444" />
                                        </button>
                                        <div style={S.cardImg}>
                                            {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 56 }}>{getCatIcon(p.category)}</span>}
                                            {disc > 0 && <span style={{ position: 'absolute', top: 8, left: 8, background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 4 }}>{disc}% OFF</span>}
                                        </div>
                                        <div style={S.cardBody}>
                                            <span style={S.tag}>{p.category}</span>
                                            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', margin: '4px 0' }}>{p.name}</div>
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
                                                <span style={S.price}>₹{p.price}</span>
                                                {p.mrp > p.price && <span style={S.mrp}>₹{p.mrp}</span>}
                                            </div>
                                            {p.stock > 0 ? (
                                                qty === 0 ? <button style={S.addBtn} onClick={() => addToCart(p)}>+ Add to Cart</button>
                                                    : <div style={S.qtyRow}><button style={S.qtyBtn} onClick={() => changeQty(p.id, -1)}>−</button><span style={S.qtyNum}>{qty}</span><button style={S.qtyBtn} onClick={() => changeQty(p.id, 1)}>+</button></div>
                                            ) : <div style={{ fontSize: 12, color: '#ef4444', fontWeight: 700, marginTop: 6 }}>Out of Stock</div>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Cart Drawer */}
            {cartOpen && (
                <div style={S.drawer}>
                    <div style={S.drawerBg} onClick={() => setCartOpen(false)} />
                    <div style={S.drawerBox}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ fontWeight: 800, fontSize: 18 }}>My Cart {cartCount > 0 && <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>({cartCount} items)</span>}</div>
                            <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setCartOpen(false)}><X size={20} /></button>
                        </div>
                        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
                            {resolved.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: 48 }}>
                                    <ShoppingBag size={48} color="#e2e8f0" style={{ margin: '0 auto 12px' }} />
                                    <div style={{ color: '#94a3b8', fontWeight: 700 }}>Your cart is empty</div>
                                    <button style={{ ...S.btn, background: '#15803d', color: '#fff', marginTop: 16 }} onClick={() => setCartOpen(false)}>Shop Now</button>
                                </div>
                            ) : resolved.map(item => (
                                <div key={item.p.id} style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid #f1f5f9' }}>
                                    <div style={{ width: 64, height: 64, background: '#f8fafc', borderRadius: 8, overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                                        {item.p.image ? <img src={item.p.image} alt={item.p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : getCatIcon(item.p.category)}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.p.name}</div>
                                        <div style={{ fontSize: 12, color: '#94a3b8' }}>₹{item.p.price} × {item.qty}</div>
                                        <div style={S.qtyRow}>
                                            <button style={S.qtyBtn} onClick={() => changeQty(item.p.id, -1)}>−</button>
                                            <span style={S.qtyNum}>{item.qty}</span>
                                            <button style={S.qtyBtn} onClick={() => changeQty(item.p.id, 1)}>+</button>
                                        </div>
                                    </div>
                                    <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap' }}>₹{Math.round(item.total)}</div>
                                </div>
                            ))}
                        </div>
                        {resolved.length > 0 && (
                            <div style={{ padding: 16, borderTop: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: '#64748b' }}>
                                    <span>Subtotal ({cartCount} items)</span><span>₹{Math.round(cartTotal - cartTax)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13, color: '#64748b' }}>
                                    <span>GST</span><span>₹{Math.round(cartTax)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 18, marginBottom: 16, color: '#0f172a' }}>
                                    <span>Total</span><span>₹{Math.round(cartTotal)}</span>
                                </div>
                                <button style={{ ...S.addBtn, fontSize: 15, padding: '13px 0', borderRadius: 10 }} onClick={openCheckout}>
                                    Proceed to Checkout →
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Checkout Modal */}
            {showCheckout && (
                <div style={S.overlay}>
                    <div style={{ ...S.modal, maxWidth: 700 }}>
                        {checkoutDone ? (
                            <div style={{ padding: 48, textAlign: 'center' }}>
                                <div style={{ width: 80, height: 80, background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 36 }}>✅</div>
                                <h3 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 8px' }}>Order Placed!</h3>
                                <p style={{ color: '#64748b', fontWeight: 600, marginBottom: 20 }}>Thank you{customerProfile?.name ? ', ' + customerProfile.name : ''}! Your order is confirmed.</p>
                                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                                    <button style={{ ...S.btn, background: '#15803d', color: '#fff' }} onClick={() => { setShowCheckout(false); setTab('orders'); onReloadOrders(); }}>View Orders</button>
                                    <button style={{ ...S.btn, background: '#f1f5f9', color: '#374151' }} onClick={() => setShowCheckout(false)}>Continue Shopping</button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, flex: 1 }}>Checkout</h3>
                                    <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setShowCheckout(false)}><X size={20} /></button>
                                </div>
                                <div style={{ display: 'flex', gap: 0 }}>
                                    {/* Left */}
                                    <div style={{ flex: 1, padding: 20, overflowY: 'auto', maxHeight: '70vh' }}>
                                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#374151' }}>📋 Contact Details</div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                                            <div><label style={S.label}>Your Name</label><input style={S.input} value={custName} onChange={e => setCustName(e.target.value)} placeholder="Full name" /></div>
                                            <div><label style={S.label}>Phone</label><input style={S.input} value={custPhone} onChange={e => setCustPhone(e.target.value)} /></div>
                                        </div>

                                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#374151' }}>📍 Delivery Address</div>
                                        {customerProfile?.addresses && customerProfile.addresses.length > 0 ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                                                {customerProfile.addresses.map(a => (
                                                    <div key={a.id} style={{ padding: 12, borderRadius: 8, border: selectedAddr?.id === a.id ? '2px solid #15803d' : '1px solid #e2e8f0', cursor: 'pointer', background: selectedAddr?.id === a.id ? '#f0fdf4' : '#fff' }}
                                                        onClick={() => { setSelectedAddr(a); setAddrText(`${a.line1}${a.line2 ? ', ' + a.line2 : ''}, ${a.city}, ${a.state} - ${a.pincode} `); }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                                            <span style={{ fontWeight: 700, fontSize: 13 }}>{a.label}</span>
                                                            {a.isDefault && <span style={{ fontSize: 10, background: '#f0fdf4', color: '#15803d', padding: '1px 5px', borderRadius: 3, fontWeight: 700 }}>Default</span>}
                                                            {selectedAddr?.id === a.id && <Check size={14} color="#15803d" style={{ marginLeft: 'auto' }} />}
                                                        </div>
                                                        <div style={{ fontSize: 12, color: '#374151' }}>{a.name} • {a.line1}, {a.city}</div>
                                                    </div>
                                                ))}
                                                <button style={{ ...S.btn, fontSize: 12, background: '#f8fafc', color: '#374151', border: '1px dashed #e2e8f0' }} onClick={openAddAddr}><Plus size={12} /> Add New Address</button>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                                                <textarea style={{ ...S.input, minHeight: 80, resize: 'none' as const }} value={addrText} onChange={e => setAddrText(e.target.value)} placeholder="Enter delivery address..." />
                                                <button style={{ ...S.btn, fontSize: 12, background: '#f0fdf4', color: '#15803d' }} onClick={openAddAddr}><Plus size={12} /> Save Address to Profile</button>
                                            </div>
                                        )}

                                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#374151' }}>💳 Payment Method</div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                            {[{ v: 'upi', l: '📱 UPI' }, { v: 'cash', l: '💵 Cash' }, { v: 'card', l: '💳 Card' }, { v: 'bank_transfer', l: '🏦 Bank Transfer' }].map(m => (
                                                <button key={m.v} style={{ padding: '10px 12px', borderRadius: 8, border: payMethod === m.v ? '2px solid #15803d' : '1px solid #e2e8f0', background: payMethod === m.v ? '#f0fdf4' : '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: payMethod === m.v ? '#15803d' : '#374151' }}
                                                    onClick={() => setPayMethod(m.v)}>{m.l}</button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Right */}
                                    <div style={{ width: 240, background: '#f8fafc', padding: 20, borderLeft: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                                        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>Order Summary</div>
                                        <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                                            {resolved.map(item => (
                                                <div key={item.p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '4px 0', color: '#374151' }}>
                                                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>{item.p.name} ×{item.qty}</span>
                                                    <span style={{ fontWeight: 700, flexShrink: 0 }}>₹{Math.round(item.total)}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b', marginBottom: 4 }}><span>Subtotal</span><span>₹{Math.round(cartTotal - cartTax)}</span></div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748b', marginBottom: 8 }}><span>GST</span><span>₹{Math.round(cartTax)}</span></div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 18, color: '#0f172a' }}><span>Total</span><span>₹{Math.round(cartTotal)}</span></div>
                                        </div>
                                        <button style={{ ...S.addBtn, padding: '13px 0', borderRadius: 8, fontSize: 14, opacity: (!custName || (!selectedAddr && !addrText)) ? .5 : 1 }}
                                            disabled={!custName || (!selectedAddr && !addrText) || checkoutLoading}
                                            onClick={placeOrder}>
                                            {checkoutLoading ? 'Placing...' : '✓ Place Order'}
                                        </button>
                                        <button style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 12, cursor: 'pointer', fontWeight: 600 }} onClick={() => setShowCheckout(false)}>Cancel</button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Address Form Modal */}
            {showAddrForm && (
                <div style={S.overlay}>
                    <div style={{ ...S.modal, maxWidth: 480 }}>
                        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{editingAddr ? 'Edit' : 'Add'} Address</h3>
                            <button style={{ background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setShowAddrForm(false)}><X size={20} /></button>
                        </div>
                        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div>
                                <label style={S.label}>Address Label</label>
                                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                                    {['Home', 'Work', 'Other'].map(l => (
                                        <button key={l} style={{ flex: 1, padding: '8px 0', borderRadius: 6, border: addrForm.label === l ? '2px solid #15803d' : '1px solid #e2e8f0', background: addrForm.label === l ? '#f0fdf4' : '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', color: addrForm.label === l ? '#15803d' : '#374151' }}
                                            onClick={() => setAddrForm(p => ({ ...p, label: l }))}>{l}</button>
                                    ))}
                                </div>
                            </div>
                            <div><label style={S.label}>Full Name *</label><input style={S.input} value={addrForm.name} onChange={e => setAddrForm(p => ({ ...p, name: e.target.value }))} placeholder="Recipient name" /></div>
                            <div><label style={S.label}>Phone *</label><input style={S.input} value={addrForm.phone} onChange={e => setAddrForm(p => ({ ...p, phone: e.target.value }))} placeholder="Mobile number" /></div>
                            <div><label style={S.label}>Address Line 1 *</label><input style={S.input} value={addrForm.line1} onChange={e => setAddrForm(p => ({ ...p, line1: e.target.value }))} placeholder="House no, street, area" /></div>
                            <div><label style={S.label}>Address Line 2</label><input style={S.input} value={addrForm.line2} onChange={e => setAddrForm(p => ({ ...p, line2: e.target.value }))} placeholder="Landmark (optional)" /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div><label style={S.label}>City *</label><input style={S.input} value={addrForm.city} onChange={e => setAddrForm(p => ({ ...p, city: e.target.value }))} placeholder="City" /></div>
                                <div><label style={S.label}>State *</label><input style={S.input} value={addrForm.state} onChange={e => setAddrForm(p => ({ ...p, state: e.target.value }))} placeholder="State" /></div>
                            </div>
                            <div><label style={S.label}>Pincode *</label><input style={S.input} value={addrForm.pincode} onChange={e => setAddrForm(p => ({ ...p, pincode: e.target.value }))} placeholder="6-digit pincode" maxLength={6} /></div>
                            <button style={{ ...S.addBtn, padding: '13px 0', borderRadius: 8, fontSize: 14, opacity: addrLoading ? .7 : 1 }} onClick={saveAddress} disabled={addrLoading}>
                                {addrLoading ? 'Saving...' : editingAddr ? 'Update Address' : 'Save Address'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Storefront;
