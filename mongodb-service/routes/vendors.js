import express from 'express';
import Vendor from '../models/Vendor.js';

const router = express.Router();

// GET all vendors
router.get('/', async (req, res) => {
    try {
        const vendors = await Vendor.find().sort({ createdAt: -1 });
        res.json(vendors);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET single vendor
router.get('/:id', async (req, res) => {
    try {
        const vendor = await Vendor.findOne({ id: req.params.id });
        if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
        res.json(vendor);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create vendor
router.post('/', async (req, res) => {
    try {
        const vendor = new Vendor(req.body);
        await vendor.save();
        res.status(201).json(vendor);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// PUT update vendor
router.put('/:id', async (req, res) => {
    try {
        const vendor = await Vendor.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
        res.json(vendor);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE vendor
router.delete('/:id', async (req, res) => {
    try {
        const vendor = await Vendor.findOneAndDelete({ id: req.params.id });
        if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
        res.json({ message: 'Vendor deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST seed vendors
router.post('/seed', async (req, res) => {
    try {
        const { vendors } = req.body;
        for (const v of vendors) {
            await Vendor.findOneAndUpdate({ id: v.id }, v, { upsert: true, new: true });
        }
        const all = await Vendor.find();
        res.json({ message: `Seeded ${all.length} vendors`, vendors: all });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

export default router;
