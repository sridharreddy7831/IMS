import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
    id: { type: String, required: true },
    label: { type: String, default: 'Home' }, // Home, Work, Other
    name: { type: String, required: true },
    phone: { type: String, required: true },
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

const storeCustomerSchema = new mongoose.Schema({
    phone: { type: String, required: true, unique: true },  // 10-digit Indian mobile
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    addresses: [addressSchema],
    wishlist: [wishlistItemSchema],
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date, default: null },
}, { timestamps: true });

const StoreCustomer = mongoose.model('StoreCustomer', storeCustomerSchema);
export default StoreCustomer;
