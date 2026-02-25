import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
    id: { type: String, required: true },
    label: { type: String, default: 'Home' }, // Home, Work, Other
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    isDefault: { type: Boolean, default: false },
}, { _id: false });

const wishlistItemSchema = new mongoose.Schema({
    productId: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
}, { _id: false });

const customerSchema = new mongoose.Schema({
    // Core identity
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },

    // Channel: 'offline' = POS only, 'online' = store only, 'both' = both
    channel: { type: String, enum: ['offline', 'online', 'both'], default: 'offline' },

    // POS / billing data
    totalPaid: { type: Number, default: 0 },
    pending: { type: Number, default: 0 },
    status: { type: String, enum: ['Paid', 'Unpaid', 'Partial'], default: 'Paid' },
    lastTransaction: { type: String, default: '' },
    totalInvoices: { type: Number, default: 0 },
    address: { type: String, default: '' }, // simple POS address string

    // Online store data
    addresses: [addressSchema],              // structured delivery addresses
    wishlist: [wishlistItemSchema],           // product wishlist
    totalOrders: { type: Number, default: 0 }, // online orders count
    totalSpent: { type: Number, default: 0 },  // online spend
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date, default: null },  // last online store login

    // Auth — bcrypt hash of the customer's password (null if not set yet)
    passwordHash: { type: String, default: null },
}, { timestamps: true });

// Index for fast phone lookups
customerSchema.index({ phone: 1 });

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
