import mongoose from 'mongoose';

const preBookingSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    customerId: { type: String, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, default: '' },
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, default: 1 },
    status: { type: String, enum: ['Pending', 'Confirmed', 'Fulfilled', 'Cancelled'], default: 'Pending' },
    timestamp: { type: String, required: true },
}, { timestamps: true });

const PreBooking = mongoose.model('PreBooking', preBookingSchema);
export default PreBooking;
