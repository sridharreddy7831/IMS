import express from 'express';
import Purchase from '../models/Purchase.js';

const router = express.Router();

// GET all purchases
router.get('/', async (req, res) => {
    try {
        const purchases = await Purchase.find().sort({ createdAt: -1 });
        res.json(purchases);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create purchase
router.post('/', async (req, res) => {
    try {
        const purchase = new Purchase(req.body);
        await purchase.save();
        res.status(201).json(purchase);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// PUT update purchase
router.put('/:id', async (req, res) => {
    try {
        const purchase = await Purchase.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!purchase) return res.status(404).json({ error: 'Purchase not found' });
        res.json(purchase);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE purchase
router.delete('/:id', async (req, res) => {
    try {
        const purchase = await Purchase.findOneAndDelete({ id: req.params.id });
        if (!purchase) return res.status(404).json({ error: 'Purchase not found' });
        res.json({ message: 'Purchase deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
