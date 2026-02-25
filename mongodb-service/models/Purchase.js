import mongoose from 'mongoose';

const purchaseSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    vendorId: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ['Paid', 'Unpaid', 'Partial'], default: 'Unpaid' },
}, { timestamps: true });

const Purchase = mongoose.model('Purchase', purchaseSchema);
export default Purchase;
