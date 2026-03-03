import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import supabase from '../db.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Middleware: All routes require admin access
router.use(authenticateToken, requireAdmin);

/**
 * Create a new user
 * POST /api/users
 */
router.post('/', async (req: Request, res: Response) => {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
        return res.status(400).json({ error: 'Username, password, and role are required' });
    }

    if (!['admin', 'user'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    try {
        const password_hash = await bcrypt.hash(password, 10);
        
        const { data, error } = await supabase
            .from('users')
            .insert([
                { username, password_hash, role }
            ])
            .select()
            .single();

        if (error) {
            if (error.code === '23505') { // Unique violation
                return res.status(409).json({ error: 'Username already exists' });
            }
            return res.status(500).json({ error: 'Database error' });
        }

        res.status(201).json({ id: data.id, username, role });
    } catch (err) {
        console.error('Create user error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

/**
 * Get all users
 * GET /api/users
 */
router.get('/', async (req: Request, res: Response) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, username, role, created_at');

        if (error) {
            return res.status(500).json({ error: 'Database error' });
        }

        res.json(data);
    } catch (err) {
        console.error('Get users error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

export default router;
