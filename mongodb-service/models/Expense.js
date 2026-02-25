import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    category: { type: String, default: 'General' },
    date: { type: String, required: true },
    notes: { type: String, default: '' },
    paymentMethod: { type: String, default: 'cash' },
}, { timestamps: true });

const Expense = mongoose.model('Expense', expenseSchema);
export default Expense;
