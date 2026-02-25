import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';

// Route imports
import productRoutes from './routes/products.js';
import customerRoutes from './routes/customers.js';
import vendorRoutes from './routes/vendors.js';
import transactionRoutes from './routes/transactions.js';
import purchaseRoutes from './routes/purchases.js';
import expenseRoutes from './routes/expenses.js';
import preBookingRoutes from './routes/prebookings.js';
import userRoutes from './routes/users.js';
import { whatsappRoutes, initWhatsApp } from './whatsapp/index.js';
import authRoutes from './routes/auth.js';
import invoiceRoutes from './routes/invoices.js';

dotenv.config();

// ─── Global crash guards ─────────────────────────────────────────────────────
// whatsapp-web.js / Puppeteer can throw unhandled rejections internally
// (e.g. requestPairingCode, browser crashes). Catch them so the server stays up.
process.on('unhandledRejection', (reason, promise) => {
    console.error('\x1b[33m%s\x1b[0m', '⚠️  Unhandled Rejection (server kept alive):', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
    console.error('\x1b[31m%s\x1b[0m', '🔥 Uncaught Exception (server kept alive):', err.message);
    // Only exit on truly fatal errors (out of memory, etc.)
    if (err.message?.includes('out of memory') || err.message?.includes('ENOMEM')) {
        process.exit(1);
    }
});

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// MongoDB Connection
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`\x1b[36m%s\x1b[0m`, `-----------------------------------------`);
        console.log(`\x1b[32m%s\x1b[0m`, `🚀 MongoDB Connected: ${conn.connection.host}`);
        console.log(`\x1b[32m%s\x1b[0m`, `🗄️  Database: ${conn.connection.name}`);
        console.log(`\x1b[36m%s\x1b[0m`, `-----------------------------------------`);

        // Boot WhatsApp after DB is ready
        initWhatsApp().catch(err => console.error('WhatsApp init error:', err.message));
    } catch (error) {
        console.error(`\x1b[31m%s\x1b[0m`, `❌ Error: ${error.message}`);
        process.exit(1);
    }
};

// connectDB(); // Moved to startServer

// Health Check
app.get('/', (req, res) => {
    res.json({
        status: 'MongoDB Service is running',
        endpoints: [
            '/api/products',
            '/api/customers',
            '/api/vendors',
            '/api/transactions',
            '/api/purchases',
            '/api/expenses',
            '/api/prebookings',
            '/api/users',
            '/api/whatsapp/*',
            '/api/invoices (generate|generate-direct|send-whatsapp|send-bulk-message)',
            '/api/auth/send-otp | verify-otp | session | logout',
            '/api/auth/profile (GET/PUT)',
            '/api/auth/addresses (POST/PUT/:id/DELETE/:id)',
            '/api/auth/orders (GET)',
        ]
    });
});

// API Routes
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/prebookings', preBookingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/auth', authRoutes);

const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`\x1b[35m%s\x1b[0m`, `📡 Server running on http://localhost:${PORT}`);
            console.log(`\x1b[33m%s\x1b[0m`, `📋 API Endpoints:`);
            console.log(`   GET/POST   /api/products`);
            console.log(`   GET/POST   /api/customers`);
            console.log(`   GET/POST   /api/vendors`);
            console.log(`   GET/POST   /api/transactions`);
            console.log(`   GET/POST   /api/purchases`);
            console.log(`   GET/POST   /api/expenses`);
            console.log(`   GET/POST   /api/prebookings`);
            console.log(`   GET/POST   /api/users`);
            console.log(`   POST       /api/users/login`);
            console.log(`   GET/POST   /api/whatsapp  (status|qr|send|logout|restart)`);
            console.log(`   POST       /api/invoices  (generate|send-whatsapp|send-bulk-message)`);
            console.log(`   POST       /api/auth      (send-otp|verify-otp|session|logout)`);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err.message);
        process.exit(1);
    }
};

// Export app for Vercel
export default app;

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    startServer();
}
