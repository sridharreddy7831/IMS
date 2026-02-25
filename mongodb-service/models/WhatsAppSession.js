import mongoose from 'mongoose';

// ─── WhatsApp Session Metadata ───────────────────────────────────────────────
const whatsAppSessionSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        default: 'default',
        unique: true,
        index: true,
    },
    status: {
        type: String,
        enum: ['disconnected', 'connecting', 'qr_ready', 'authenticated', 'ready', 'failed'],
        default: 'disconnected',
    },
    phoneNumber: { type: String, default: null },
    pushName: { type: String, default: null },        // Display name on WhatsApp
    platform: { type: String, default: null },        // Android / iOS / Web
    lastConnectedAt: { type: Date, default: null },
    lastDisconnectedAt: { type: Date, default: null },
    totalMessagesSent: { type: Number, default: 0 },
    totalMessagesFailed: { type: Number, default: 0 },
}, { timestamps: true });

// ─── Message Log ─────────────────────────────────────────────────────────────
const messageLogSchema = new mongoose.Schema({
    messageId: { type: String, index: true },
    to: { type: String, required: true, index: true },
    type: {
        type: String,
        enum: ['text', 'image', 'document', 'receipt'],
        default: 'text',
    },
    content: { type: String },                       // Text body or caption
    mediaUrl: { type: String, default: null },       // Path or URL to media
    mediaFilename: { type: String, default: null },
    status: {
        type: String,
        enum: ['queued', 'sending', 'sent', 'delivered', 'read', 'failed'],
        default: 'queued',
    },
    error: { type: String, default: null },
    retryCount: { type: Number, default: 0 },
    sentAt: { type: Date, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed },  // Extra data (orderId, invoiceNo, etc.)
}, { timestamps: true });

messageLogSchema.index({ createdAt: -1 });
messageLogSchema.index({ status: 1, createdAt: 1 });

const WhatsAppSession = mongoose.model('WhatsAppSession', whatsAppSessionSchema);
const MessageLog = mongoose.model('MessageLog', messageLogSchema);

export { WhatsAppSession, MessageLog };
