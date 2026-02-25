import express from 'express';
import Product from '../models/Product.js';

const router = express.Router();

// GET all products
router.get('/', async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT bulk update products (for stock changes after sale)
// ⚠️ MUST be before /:id to avoid Express matching 'bulk' as an id
router.put('/bulk/update', async (req, res) => {
    try {
        const { products } = req.body; // Array of { id, ...fieldsToUpdate }
        const ops = products.map(p => ({
            updateOne: {
                filter: { id: p.id },
                update: { $set: p },
                upsert: false
            }
        }));
        const result = await Product.bulkWrite(ops);
        const updated = await Product.find();
        res.json(updated);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// POST seed products (for initial data migration)
// ⚠️ MUST be before /:id routes
router.post('/seed', async (req, res) => {
    try {
        const { products } = req.body;
        for (const p of products) {
            await Product.findOneAndUpdate({ id: p.id }, p, { upsert: true, new: true });
        }
        const all = await Product.find();
        res.json({ message: `Seeded ${all.length} products`, products: all });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// GET single product
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findOne({ id: req.params.id });
        if (!product) return res.status(404).json({ error: 'Product not found' });
        res.json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create product
router.post('/', async (req, res) => {
    try {
        console.log('📦 Creating product:', req.body.name, '(id:', req.body.id, ')');
        const product = new Product(req.body);
        await product.save();
        console.log('✅ Product saved successfully');
        res.status(201).json(product);
    } catch (error) {
        console.error('❌ Product creation failed:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// PUT update product
router.put('/:id', async (req, res) => {
    try {
        console.log('🔄 Updating product ID:', req.params.id);
        const product = await Product.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!product) {
            console.log('⚠️ Product not found for update:', req.params.id);
            return res.status(404).json({ error: 'Product not found' });
        }
        console.log('✅ Product updated');
        res.json(product);
    } catch (error) {
        console.error('❌ Product update failed:', error.message);
        res.status(400).json({ error: error.message });
    }
});

// DELETE product
router.delete('/:id', async (req, res) => {
    try {
        console.log('🗑️ Deleting product ID:', req.params.id);
        const product = await Product.findOneAndDelete({ id: req.params.id });
        if (!product) {
            console.log('⚠️ Product not found for deletion:', req.params.id);
            return res.status(404).json({ error: 'Product not found' });
        }
        console.log('✅ Product deleted');
        res.json({ message: 'Product deleted' });
    } catch (error) {
        console.error('❌ Product deletion failed:', error.message);
        res.status(500).json({ error: error.message });
    }
});

export default router;
