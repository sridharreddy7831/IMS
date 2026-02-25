import express from 'express';
import Transaction from '../models/Transaction.js';

const router = express.Router();

// GET all transactions
router.get('/', async (req, res) => {
    try {
        const transactions = await Transaction.find().sort({ createdAt: -1 });
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET transactions by source (online/offline)
router.get('/source/:source', async (req, res) => {
    try {
        const transactions = await Transaction.find({ source: req.params.source }).sort({ createdAt: -1 });
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET single transaction
router.get('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOne({ id: req.params.id });
        if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
        res.json(transaction);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create transaction
router.post('/', async (req, res) => {
    try {
        const transaction = new Transaction(req.body);
        await transaction.save();

        // If it's an online order, update unified Customer stats
        if (req.body.source === 'online' && req.body.customerPhone) {
            try {
                const Customer = (await import('../models/Customer.js')).default;
                const phone = req.body.customerPhone.replace('+91', '');
                const existing = await Customer.findOne({ phone: { $regex: phone, $options: 'i' } });
                if (existing) {
                    existing.totalOrders = (existing.totalOrders || 0) + 1;
                    existing.totalSpent = (existing.totalSpent || 0) + (req.body.total || 0);
                    existing.lastLogin = new Date();
                    if (existing.channel === 'offline') existing.channel = 'both';
                    await existing.save();
                }
            } catch (err) {
                console.error('Error updating Customer stats:', err.message);
            }
        }

        res.status(201).json(transaction);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// PUT update transaction (e.g., order status)
router.put('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
        res.json(transaction);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE transaction
router.delete('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOneAndDelete({ id: req.params.id });
        if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
        res.json({ message: 'Transaction deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
