import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema({
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String },
    price: { type: Number, required: true },
    purchasePrice: { type: Number },
    stock: { type: Number },
    status: { type: String },
    sku: { type: String },
    gstRate: { type: Number },
    unit: { type: String },
    mrp: { type: Number },
    discountPercentage: { type: Number },
    taxType: { type: String },
    quantity: { type: Number, required: true },
}, { _id: false });

const transactionSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    customerId: { type: String, required: true },
    items: [cartItemSchema],
    total: { type: Number, required: true },
    gstAmount: { type: Number, default: 0 },
    date: { type: String, required: true },
    method: { type: String, enum: ['cash', 'upi', 'card', 'split', 'bank_transfer'], default: 'cash' },
    status: { type: String, enum: ['Paid', 'Unpaid', 'Partial'], default: 'Paid' },
    source: { type: String, enum: ['online', 'offline'], default: 'offline' },
    orderStatus: { type: String, enum: ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'], default: null },
    paidAmount: { type: Number, default: 0 },
    assignedStaff: { type: String, default: '' },
    deliveryStatus: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    customerName: { type: String, default: '' },
    deliveryAddress: { type: String, default: '' },
    paymentMethod: { type: String, default: 'cash' },
}, { timestamps: true });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
