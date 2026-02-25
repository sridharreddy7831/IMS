import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
        type: String,
        enum: ['Super Admin', 'Manager', 'Staff', 'Accountant', 'Viewer'],
        default: 'Staff',
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active',
    },
    lastLogin: { type: String, default: 'Never' },
    permissions: {
        type: Map,
        of: String,
        default: {},
    },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
export default User;
