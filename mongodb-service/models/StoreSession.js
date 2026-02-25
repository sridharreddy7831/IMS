import mongoose from 'mongoose';

const storeSessionSchema = new mongoose.Schema({
    token: { type: String, required: true, unique: true, index: true },
    phone: { type: String, required: true },
    deviceInfo: { type: String, default: '' },  // user-agent snippet
    createdAt: { type: Date, default: Date.now, expires: 86400 }, // TTL 24h auto-delete
    lastAccess: { type: Date, default: Date.now },
}, { timestamps: false });

const StoreSession = mongoose.model('StoreSession', storeSessionSchema);
export default StoreSession;
