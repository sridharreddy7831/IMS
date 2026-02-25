import express from 'express';
import Customer from '../models/Customer.js';

const router = express.Router();

// GET all customers
router.get('/', async (req, res) => {
    try {
        const customers = await Customer.find().sort({ createdAt: -1 });
        res.json(customers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET single customer
router.get('/:id', async (req, res) => {
    try {
        const customer = await Customer.findOne({ id: req.params.id });
        if (!customer) return res.status(404).json({ error: 'Customer not found' });
        res.json(customer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create customer
router.post('/', async (req, res) => {
    try {
        console.log('👤 Creating customer:', req.body.name, '(id:', req.body.id, ')');
        const customer = new Customer(req.body);
        await customer.save();
        console.log('✅ Customer saved successfully');
        res.status(201).json(customer);
    } catch (error) {
        console.error('❌ Customer creation failed:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// PUT update customer
router.put('/:id', async (req, res) => {
    try {
        console.log('🔄 Updating customer ID:', req.params.id);
        const customer = await Customer.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!customer) {
            console.log('⚠️ Customer not found for update:', req.params.id);
            return res.status(404).json({ error: 'Customer not found' });
        }
        console.log('✅ Customer updated');
        res.json(customer);
    } catch (error) {
        console.error('❌ Customer update failed:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// DELETE customer
router.delete('/:id', async (req, res) => {
    try {
        console.log('🗑️ Deleting customer ID:', req.params.id);
        const customer = await Customer.findOneAndDelete({ id: req.params.id });
        if (!customer) {
            console.log('⚠️ Customer not found for deletion:', req.params.id);
            return res.status(404).json({ error: 'Customer not found' });
        }
        console.log('✅ Customer deleted');
        res.json({ message: 'Customer deleted' });
    } catch (error) {
        console.error('❌ Customer deletion failed:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// POST seed customers
router.post('/seed', async (req, res) => {
    try {
        const { customers } = req.body;
        for (const c of customers) {
            await Customer.findOneAndUpdate({ id: c.id }, c, { upsert: true, new: true });
        }
        const all = await Customer.find();
        res.json({ message: `Seeded ${all.length} customers`, customers: all });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

export default router;
