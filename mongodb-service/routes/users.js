import express from 'express';
import User from '../models/User.js';

const router = express.Router();

// GET all users
router.get('/', async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        // Convert Mongoose Map to plain object for permissions
        const usersPlain = users.map(u => {
            const obj = u.toObject();
            if (obj.permissions instanceof Map) {
                obj.permissions = Object.fromEntries(obj.permissions);
            }
            return obj;
        });
        res.json(usersPlain);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET single user by id field
router.get('/:id', async (req, res) => {
    try {
        const user = await User.findOne({ id: req.params.id });
        if (!user) return res.status(404).json({ error: 'User not found' });
        const obj = user.toObject();
        if (obj.permissions instanceof Map) {
            obj.permissions = Object.fromEntries(obj.permissions);
        }
        res.json(obj);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST login — authenticate user
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Plain-text password check (no hashing for now — matches existing system)
        if (user.password !== password) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        if (user.status === 'Inactive') {
            return res.status(403).json({ error: 'Your account has been deactivated. Please contact Super Admin.' });
        }

        // Update lastLogin
        user.lastLogin = new Date().toLocaleString();
        await user.save();

        const obj = user.toObject();
        if (obj.permissions instanceof Map) {
            obj.permissions = Object.fromEntries(obj.permissions);
        }

        res.json({
            success: true,
            user: {
                id: obj.id,
                name: obj.name,
                email: obj.email,
                role: obj.role,
                status: obj.status,
                permissions: obj.permissions,
                lastLogin: obj.lastLogin,
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create user
router.post('/', async (req, res) => {
    try {
        const user = new User(req.body);
        await user.save();
        res.status(201).json(user);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: 'A user with this email or ID already exists.' });
        }
        res.status(400).json({ error: err.message });
    }
});

// PUT update user
router.put('/:id', async (req, res) => {
    try {
        const user = await User.findOneAndUpdate(
            { id: req.params.id },
            req.body,
            { new: true, runValidators: true }
        );
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE user
router.delete('/:id', async (req, res) => {
    try {
        const user = await User.findOneAndDelete({ id: req.params.id });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ message: 'User deleted', user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST seed default users — only runs if collection is empty
router.post('/seed', async (req, res) => {
    try {
        const count = await User.countDocuments();
        if (count > 0) {
            return res.json({ message: 'Users already exist, skipping seed.', count });
        }

        const { users } = req.body;
        if (users && users.length > 0) {
            const created = await User.insertMany(users);
            return res.status(201).json({ message: `Seeded ${created.length} users`, users: created });
        }

        // Default seed users
        const defaultUsers = [
            {
                id: 'ADMIN-001',
                name: 'NEXA Admin',
                email: 'admin@nexarats.com',
                password: 'admin123',
                role: 'Super Admin',
                status: 'Active',
                lastLogin: 'Never',
                permissions: {},
            },
            {
                id: 'ADM-002',
                name: 'Surya Teja',
                email: 'surya@nexarats.com',
                password: 'admin123',
                role: 'Super Admin',
                status: 'Active',
                lastLogin: 'Never',
                permissions: {},
            },
            {
                id: 'ADM-003',
                name: 'Rahul Kumar',
                email: 'saisurya7989@gmail.com',
                password: 'rahulkumar7989',
                role: 'Manager',
                status: 'Active',
                lastLogin: 'Never',
                permissions: {
                    dashboard: 'manage',
                    billing: 'manage',
                    inventory: 'manage',
                    customers: 'manage',
                    vendors: 'read',
                    analytics: 'manage',
                    expenses: 'manage',
                    online_store: 'manage',
                    admin: 'none',
                    settings: 'read',
                },
            },
            {
                id: 'ADM-004',
                name: 'Nexa Staff',
                email: 'staff@nexarats.com',
                password: 'staff123',
                role: 'Staff',
                status: 'Active',
                lastLogin: 'Never',
                permissions: {
                    dashboard: 'read',
                    billing: 'manage',
                    inventory: 'read',
                    customers: 'read',
                    vendors: 'none',
                    analytics: 'none',
                    expenses: 'none',
                    online_store: 'none',
                    admin: 'none',
                    settings: 'none',
                },
            },
            {
                id: 'ADM-005',
                name: 'Accountant',
                email: 'accounts@nexarats.com',
                password: 'accounts123',
                role: 'Accountant',
                status: 'Inactive',
                lastLogin: 'Never',
                permissions: {
                    dashboard: 'read',
                    billing: 'read',
                    inventory: 'read',
                    customers: 'read',
                    vendors: 'read',
                    analytics: 'manage',
                    expenses: 'manage',
                    online_store: 'none',
                    admin: 'none',
                    settings: 'read',
                },
            },
        ];

        const created = await User.insertMany(defaultUsers);
        res.status(201).json({ message: `Seeded ${created.length} default users`, users: created });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
