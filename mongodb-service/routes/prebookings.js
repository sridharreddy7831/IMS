import express from 'express';
import PreBooking from '../models/PreBooking.js';

const router = express.Router();

// GET all pre-bookings
router.get('/', async (req, res) => {
    try {
        const preBookings = await PreBooking.find().sort({ createdAt: -1 });
        res.json(preBookings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create pre-booking
router.post('/', async (req, res) => {
    try {
        const preBooking = new PreBooking(req.body);
        await preBooking.save();
        res.status(201).json(preBooking);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// PUT update pre-booking status
router.put('/:id', async (req, res) => {
    try {
        const preBooking = await PreBooking.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!preBooking) return res.status(404).json({ error: 'PreBooking not found' });
        res.json(preBooking);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE pre-booking
router.delete('/:id', async (req, res) => {
    try {
        const preBooking = await PreBooking.findOneAndDelete({ id: req.params.id });
        if (!preBooking) return res.status(404).json({ error: 'PreBooking not found' });
        res.json({ message: 'PreBooking deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
