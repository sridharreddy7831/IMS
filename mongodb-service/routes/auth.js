import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import WhatsAppClientManager from '../whatsapp/clientManager.js';
import StoreSession from '../models/StoreSession.js';
import Customer from '../models/Customer.js';

const router = express.Router();

// ─── In-memory OTP store (short-lived, no need to persist) ───────────────────
const otpStore = new Map(); // phone -> { otp, expiresAt, attempts, createdAt }

const OTP_EXPIRY_MS = 5 * 60 * 1000;       // 5 minutes
const MAX_OTP_ATTEMPTS = 5;

function generateSessionToken() {
    return crypto.randomBytes(32).toString('hex');
}
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Clean up expired OTPs every 60s
setInterval(() => {
    const now = Date.now();
    for (const [phone, data] of otpStore) {
        if (now > data.expiresAt) otpStore.delete(phone);
    }
}, 60_000);

// ─── POST /auth/send-otp ──────────────────────────────────────────────────────
router.post('/send-otp', async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
            return res.status(400).json({ success: false, error: 'Enter a valid 10-digit Indian mobile number.' });
        }

        // Rate limit — one OTP per 30 seconds
        const existing = otpStore.get(phone);
        if (existing && (Date.now() - (existing.createdAt || 0)) < 30000) {
            const wait = Math.ceil((30000 - (Date.now() - existing.createdAt)) / 1000);
            return res.status(429).json({ success: false, error: `Please wait ${wait}s before requesting a new OTP.` });
        }

        // Check WhatsApp connection
        const wa = WhatsAppClientManager.getInstance();
        if (wa.status !== 'ready') {
            return res.status(503).json({ success: false, error: 'WhatsApp is not connected. Please contact the store admin.' });
        }

        const otp = generateOTP();
        otpStore.set(phone, { otp, expiresAt: Date.now() + OTP_EXPIRY_MS, attempts: 0, createdAt: Date.now() });

        const waNumber = `91${phone}@c.us`;
        const isRegistered = await wa.client.isRegisteredUser(waNumber);
        if (!isRegistered) {
            otpStore.delete(phone);
            return res.status(400).json({ success: false, error: 'This number is not registered on WhatsApp.' });
        }

        const storeName = process.env.STORE_NAME || 'NEXA Store';
        const message =
            `🛒 *${storeName} — Login Verification*\n\n` +
            `Your OTP is: *${otp}*\n\n` +
            `Valid for 5 minutes. Do not share this with anyone.\n\n` +
            `Happy Shopping! 🎉`;

        await wa.client.sendMessage(waNumber, message);
        console.log(`📱 OTP sent to ${phone}: ${otp}`);

        res.json({ success: true, message: `OTP sent to +91 ${phone} via WhatsApp` });
    } catch (err) {
        console.error('OTP SEND ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to send OTP. Please try again.' });
    }
});

// ─── POST /auth/verify-otp ────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
    try {
        const { phone, otp } = req.body;

        if (!phone || !otp) {
            return res.status(400).json({ success: false, error: 'Phone number and OTP are required.' });
        }

        const stored = otpStore.get(phone);
        if (!stored) {
            return res.status(400).json({ success: false, error: 'No OTP found. Please request a new one.' });
        }

        if (Date.now() > stored.expiresAt) {
            otpStore.delete(phone);
            return res.status(400).json({ success: false, error: 'OTP has expired. Please request a new one.' });
        }

        stored.attempts++;
        if (stored.attempts > MAX_OTP_ATTEMPTS) {
            otpStore.delete(phone);
            return res.status(400).json({ success: false, error: 'Too many wrong attempts. Please request a new OTP.' });
        }

        if (otp !== stored.otp) {
            return res.status(400).json({
                success: false,
                error: `Invalid OTP. ${MAX_OTP_ATTEMPTS - stored.attempts} attempts remaining.`
            });
        }

        // OTP correct — upsert unified Customer record
        otpStore.delete(phone);

        let customer = await Customer.findOne({ phone: { $regex: phone, $options: 'i' } });
        if (!customer) {
            // New online-only customer
            customer = await Customer.create({
                id: `CUST-${Date.now()}`,
                name: `Online Guest (${phone.slice(-4)})`,
                phone,
                channel: 'online',
                isActive: true,
                lastLogin: new Date(),
            });
        } else {
            // Existing POS customer — upgrade to 'both'
            if (customer.channel === 'offline') {
                customer.channel = 'both';
            }
            customer.lastLogin = new Date();
            await customer.save();
        }

        // Create persistent session
        const sessionToken = generateSessionToken();
        const deviceInfo = req.headers['user-agent']?.slice(0, 120) || '';
        await StoreSession.create({ token: sessionToken, phone, deviceInfo });

        console.log(`✅ Store login: +91 ${phone} (token: ${sessionToken.slice(0, 8)}…)`);

        res.json({
            success: true,
            message: 'Verified successfully!',
            phone,
            sessionToken,
            customer: {
                name: customer.name,
                email: customer.email,
                addresses: customer.addresses,
                totalOrders: customer.totalOrders,
                totalSpent: customer.totalSpent,
            }
        });
    } catch (err) {
        console.error('OTP VERIFY ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Verification failed. Please try again.' });
    }
});

// ─── GET /auth/session ────────────────────────────────────────────────────────
router.get('/session', async (req, res) => {
    try {
        const token = req.headers['x-session-token'] || req.query.token;
        if (!token) return res.json({ loggedIn: false });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.json({ loggedIn: false });

        // Refresh lastAccess
        session.lastAccess = new Date();
        await session.save();

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } }).lean();

        res.json({
            loggedIn: true,
            phone: session.phone,
            customer: customer ? {
                name: customer.name,
                email: customer.email,
                addresses: customer.addresses || [],
                totalOrders: customer.totalOrders,
                totalSpent: customer.totalSpent,
                channel: customer.channel,
            } : null
        });
    } catch (err) {
        console.error('SESSION CHECK ERROR:', err.message);
        res.json({ loggedIn: false });
    }
});

// ─── POST /auth/logout ────────────────────────────────────────────────────────
router.post('/logout', async (req, res) => {
    try {
        const token = req.headers['x-session-token'] || req.body.token;
        if (token) {
            const session = await StoreSession.findOneAndDelete({ token });
            if (session) console.log(`🚪 Store logout: +91 ${session.phone}`);
        }
        res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
        console.error('LOGOUT ERROR:', err.message);
        res.json({ success: true });
    }
});

// ─── GET /auth/profile ────────────────────────────────────────────────────────
router.get('/profile', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } }).lean();
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        res.json({ success: true, customer });
    } catch (err) {
        console.error('PROFILE ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to load profile' });
    }
});

// ─── PUT /auth/profile ────────────────────────────────────────────────────────
router.put('/profile', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const { name, email } = req.body;
        const customer = await Customer.findOneAndUpdate(
            { phone: { $regex: session.phone, $options: 'i' } },
            { $set: { name: name || '', email: email || '' } },
            { new: true }
        );

        res.json({ success: true, customer });
    } catch (err) {
        console.error('PROFILE UPDATE ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to update profile' });
    }
});

// ─── POST /auth/addresses ────────────────────────────────────────────────────
router.post('/addresses', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const { id, label, name, phone: addrPhone, line1, line2, city, state, pincode, isDefault } = req.body;

        if (!name || !line1 || !city || !state || !pincode) {
            return res.status(400).json({ success: false, error: 'Please fill all required address fields.' });
        }

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        const newAddr = {
            id: id || `ADDR-${Date.now()}`,
            label: label || 'Home',
            name,
            phone: addrPhone || session.phone,
            line1,
            line2: line2 || '',
            city,
            state,
            pincode,
            isDefault: isDefault || customer.addresses.length === 0,
        };

        // If this is default, unset others
        if (newAddr.isDefault) {
            customer.addresses.forEach(a => { a.isDefault = false; });
        }

        customer.addresses.push(newAddr);
        await customer.save();

        res.json({ success: true, addresses: customer.addresses });
    } catch (err) {
        console.error('ADD ADDRESS ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to add address' });
    }
});

// ─── PUT /auth/addresses/:addrId ─────────────────────────────────────────────
router.put('/addresses/:addrId', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        const addr = customer.addresses.find(a => a.id === req.params.addrId);
        if (!addr) return res.status(404).json({ success: false, error: 'Address not found' });

        const { label, name, phone: addrPhone, line1, line2, city, state, pincode, isDefault } = req.body;

        if (label !== undefined) addr.label = label;
        if (name !== undefined) addr.name = name;
        if (addrPhone !== undefined) addr.phone = addrPhone;
        if (line1 !== undefined) addr.line1 = line1;
        if (line2 !== undefined) addr.line2 = line2;
        if (city !== undefined) addr.city = city;
        if (state !== undefined) addr.state = state;
        if (pincode !== undefined) addr.pincode = pincode;
        if (isDefault) {
            customer.addresses.forEach(a => { a.isDefault = false; });
            addr.isDefault = true;
        }

        await customer.save();
        res.json({ success: true, addresses: customer.addresses });
    } catch (err) {
        console.error('UPDATE ADDRESS ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to update address' });
    }
});

// ─── DELETE /auth/addresses/:addrId ──────────────────────────────────────────
router.delete('/addresses/:addrId', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        customer.addresses = customer.addresses.filter(a => a.id !== req.params.addrId);
        await customer.save();

        res.json({ success: true, addresses: customer.addresses });
    } catch (err) {
        console.error('DELETE ADDRESS ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to delete address' });
    }
});

// ─── GET /auth/orders ─────────────────────────────────────────────────────────
// Returns the logged-in customer's online orders
router.get('/orders', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        // Import Transaction model here to avoid circular imports
        const Transaction = (await import('../models/Transaction.js')).default;

        // Find by phone stored in transaction customerPhone field, or customerId containing the phone
        const orders = await Transaction.find({
            source: 'online',
            $or: [
                { customerPhone: session.phone },
                { customerPhone: `+91${session.phone}` },
            ]
        }).sort({ createdAt: -1 }).lean();

        res.json({ success: true, orders });
    } catch (err) {
        console.error('ORDERS FETCH ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to load orders' });
    }
});

// ─── GET /auth/store-customers (Admin — list all registered online customers) ──
router.get('/store-customers', async (req, res) => {
    try {
        // Return customers who have used the online store (channel: online or both)
        const customers = await Customer.find({
            channel: { $in: ['online', 'both'] }
        }).sort({ createdAt: -1 }).lean();

        // Count active sessions per phone
        const phones = customers.map(c => c.phone);
        const sessions = await StoreSession.find({ phone: { $in: phones } }).lean();
        const sessionCountByPhone = {};
        sessions.forEach(s => {
            sessionCountByPhone[s.phone] = (sessionCountByPhone[s.phone] || 0) + 1;
        });

        const result = customers.map(c => ({
            ...c,
            activeSessions: sessionCountByPhone[c.phone] || 0,
        }));

        res.json({ success: true, customers: result, total: result.length });
    } catch (err) {
        console.error('STORE CUSTOMERS LIST ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to fetch store customers' });
    }
});

// ─── GET /auth/wishlist ───────────────────────────────────────────────────────
router.get('/wishlist', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        res.json({ success: true, wishlist: customer?.wishlist || [] });
    } catch (err) {
        console.error('WISHLIST FETCH ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to fetch wishlist' });
    }
});

// ─── POST /auth/wishlist (Add product to wishlist) ────────────────────────────
router.post('/wishlist', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const { productId } = req.body;
        if (!productId) return res.status(400).json({ success: false, error: 'productId is required' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        // Prevent duplicates
        const exists = customer.wishlist.some(w => w.productId === productId);
        if (!exists) {
            customer.wishlist.push({ productId, addedAt: new Date() });
            await customer.save();
        }

        res.json({ success: true, wishlist: customer.wishlist });
    } catch (err) {
        console.error('WISHLIST ADD ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to add to wishlist' });
    }
});

// ─── DELETE /auth/wishlist/:productId (Remove product from wishlist) ──────────
router.delete('/wishlist/:productId', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });
        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const customer = await Customer.findOne({ phone: { $regex: session.phone, $options: 'i' } });
        if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

        customer.wishlist = customer.wishlist.filter(w => w.productId !== req.params.productId);
        await customer.save();

        res.json({ success: true, wishlist: customer.wishlist });
    } catch (err) {
        console.error('WISHLIST REMOVE ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to remove from wishlist' });
    }
});

// ─── POST /auth/signup — Called AFTER OTP is verified. Sets name + password ──
// Flow: send-otp → verify-otp (get tempToken) → signup (set name+password)
router.post('/signup', async (req, res) => {
    try {
        const { phone, name, password } = req.body;

        if (!phone || !password) {
            return res.status(400).json({ success: false, error: 'Phone and password are required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        // Find or create the customer
        let customer = await Customer.findOne({ phone: { $regex: phone, $options: 'i' } });
        if (!customer) {
            customer = await Customer.create({
                id: `CUST-${Date.now()}`,
                name: name || `Customer (${phone.slice(-4)})`,
                phone,
                channel: 'online',
                isActive: true,
                passwordHash,
                lastLogin: new Date(),
            });
        } else {
            customer.name = name || customer.name;
            customer.passwordHash = passwordHash;
            if (customer.channel === 'offline') customer.channel = 'both';
            customer.lastLogin = new Date();
            await customer.save();
        }

        // Create session
        const sessionToken = generateSessionToken();
        const deviceInfo = req.headers['user-agent']?.slice(0, 120) || '';
        await StoreSession.create({ token: sessionToken, phone, deviceInfo });

        console.log(`✅ New signup: +91 ${phone} (${name})`);

        res.json({
            success: true,
            message: 'Account created successfully!',
            phone,
            sessionToken,
            customer: {
                name: customer.name,
                email: customer.email,
                addresses: customer.addresses,
                totalOrders: customer.totalOrders,
                totalSpent: customer.totalSpent,
                channel: customer.channel,
            }
        });
    } catch (err) {
        console.error('SIGNUP ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Signup failed. Please try again.' });
    }
});

// ─── POST /auth/login-password — Login with phone + password ─────────────────
router.post('/login-password', async (req, res) => {
    try {
        const { phone, password } = req.body;

        if (!phone || !password) {
            return res.status(400).json({ success: false, error: 'Phone and password are required.' });
        }

        const customer = await Customer.findOne({ phone: { $regex: phone, $options: 'i' } });

        if (!customer) {
            return res.status(404).json({ success: false, error: 'No account found. Please sign up first.' });
        }

        if (!customer.passwordHash) {
            return res.status(400).json({ success: false, error: 'No password set. Please login with OTP or sign up.' });
        }

        const isMatch = await bcrypt.compare(password, customer.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Incorrect password. Please try again.' });
        }

        // Update last login
        customer.lastLogin = new Date();
        await customer.save();

        // Create session
        const sessionToken = generateSessionToken();
        const deviceInfo = req.headers['user-agent']?.slice(0, 120) || '';
        await StoreSession.create({ token: sessionToken, phone, deviceInfo });

        console.log(`✅ Password login: +91 ${phone}`);

        res.json({
            success: true,
            message: 'Logged in successfully!',
            phone,
            sessionToken,
            customer: {
                name: customer.name,
                email: customer.email,
                addresses: customer.addresses,
                totalOrders: customer.totalOrders,
                totalSpent: customer.totalSpent,
                channel: customer.channel,
            }
        });
    } catch (err) {
        console.error('PASSWORD LOGIN ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Login failed. Please try again.' });
    }
});

// ─── POST /auth/set-password — Set/update password for an existing customer ───
router.post('/set-password', async (req, res) => {
    try {
        const token = req.headers['x-session-token'];
        if (!token) return res.status(401).json({ success: false, error: 'Unauthorized' });

        const session = await StoreSession.findOne({ token });
        if (!session) return res.status(401).json({ success: false, error: 'Session expired' });

        const { password } = req.body;
        if (!password || password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        await Customer.findOneAndUpdate(
            { phone: { $regex: session.phone, $options: 'i' } },
            { $set: { passwordHash } }
        );

        res.json({ success: true, message: 'Password updated successfully.' });
    } catch (err) {
        console.error('SET PASSWORD ERROR:', err.message);
        res.status(500).json({ success: false, error: 'Failed to set password.' });
    }
});

export default router;
