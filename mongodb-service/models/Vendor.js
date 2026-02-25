import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    businessName: { type: String, default: '' },
    gstNumber: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    totalPaid: { type: Number, default: 0 },
    pendingAmount: { type: Number, default: 0 },
    lastTransaction: { type: String, default: '' },
    totalInvoices: { type: Number, default: 0 },
    image: { type: String, default: '' },
}, { timestamps: true });

const Vendor = mongoose.model('Vendor', vendorSchema);
export default Vendor;
