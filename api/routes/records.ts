import { Router, Response } from 'express';
import multer from 'multer';
import fs from 'fs';
import supabase from '../db.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Configure Multer (memory storage for easier upload to Supabase)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.use(authenticateToken);

/**
 * Create a new record
 * POST /api/records
 */
router.post('/', upload.single('screenshot'), async (req: AuthRequest, res: Response) => {
    const { project_name, ai_tool_type, description } = req.body;
    const userId = req.user?.id;

    if (!project_name || !ai_tool_type) {
        return res.status(400).json({ error: 'Project name and AI tool type are required' });
    }

    let screenshotPath = null;

    if (req.file) {
        try {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            const filename = `screenshots/${userId}/${uniqueSuffix}-${req.file.originalname}`;
            
            const { data, error } = await supabase.storage
                .from('screenshots')
                .upload(filename, req.file.buffer, {
                    contentType: req.file.mimetype,
                    upsert: false
                });

            if (error) {
                console.error('Upload error:', error);
                return res.status(500).json({ error: 'Failed to upload screenshot' });
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('screenshots')
                .getPublicUrl(filename);
            
            screenshotPath = publicUrl;
        } catch (err) {
            console.error('File upload exception:', err);
            return res.status(500).json({ error: 'Failed to process file upload' });
        }
    }

    try {
        const { data, error } = await supabase
            .from('records')
            .insert([
                {
                    user_id: userId,
                    project_name,
                    ai_tool_type,
                    screenshot_path: screenshotPath,
                    description
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Database insert error:', error);
            return res.status(500).json({ error: 'Database error' });
        }

        res.status(201).json(data);
    } catch (err) {
        console.error('Create record error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

/**
 * Get records
 * GET /api/records
 */
router.get('/', async (req: AuthRequest, res: Response) => {
    const { page = 1, limit = 20, user_id, start_date, end_date } = req.query;
    const from = (Number(page) - 1) * Number(limit);
    const to = from + Number(limit) - 1;

    try {
        let query = supabase
            .from('records')
            .select('*, users(username)', { count: 'exact' });

        // Filter logic
        if (req.user?.role !== 'admin') {
            query = query.eq('user_id', req.user?.id);
        } else if (user_id) {
            query = query.eq('user_id', user_id);
        }

        if (start_date) {
            query = query.gte('used_at', start_date);
        }
        if (end_date) {
            query = query.lte('used_at', end_date);
        }

        const { data, count, error } = await query
            .order('used_at', { ascending: false })
            .range(from, to);

        if (error) {
            console.error('Fetch records error:', error);
            return res.status(500).json({ error: 'Database error' });
        }

        // Flatten the response to match frontend expectations (username is nested in users object)
        const formattedData = data?.map((record: any) => ({
            ...record,
            username: record.users?.username
        }));

        res.json(formattedData);
    } catch (err) {
        console.error('Get records error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

/**
 * Get dashboard stats
 * GET /api/records/stats
 */
router.get('/stats', async (req: AuthRequest, res: Response) => {
    try {
        let baseQuery = supabase.from('records').select('*', { count: 'exact', head: true });
        
        // Scope filter
        if (req.user?.role !== 'admin') {
            baseQuery = baseQuery.eq('user_id', req.user?.id);
        }

        // Total usage
        const { count: totalUsage, error: countError } = await baseQuery;
        if (countError) throw countError;

        // Note: Supabase JS client doesn't support complex aggregations (GROUP BY) directly like SQL.
        // We can either use .rpc() to call a stored procedure, or fetch data and aggregate in Node.js (if data volume is small).
        // Or write raw SQL if we used a library that supports it, but here we use supabase-js.
        // For simplicity and quick migration, let's fetch necessary data and aggregate in memory.
        // Warning: This is not scalable for large datasets. For production, create Postgres Views or RPC functions.

        // Fetch all records for aggregation (limit to recent 1000 for performance safety in this demo)
        let dataQuery = supabase.from('records').select('project_name, ai_tool_type, used_at');
        if (req.user?.role !== 'admin') {
            dataQuery = dataQuery.eq('user_id', req.user?.id);
        }
        
        const { data: records, error: dataError } = await dataQuery.limit(1000);
        
        if (dataError) throw dataError;

        if (!records) return res.json({ totalUsage: 0, topTools: [], recentActivity: [], projectStats: [] });

        // Aggregate Top Tools
        const toolsMap: Record<string, number> = {};
        records.forEach(r => {
            toolsMap[r.ai_tool_type] = (toolsMap[r.ai_tool_type] || 0) + 1;
        });
        const topTools = Object.entries(toolsMap)
            .map(([ai_tool_type, count]) => ({ ai_tool_type, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        // Aggregate Project Stats
        const projectsMap: Record<string, number> = {};
        records.forEach(r => {
            projectsMap[r.project_name] = (projectsMap[r.project_name] || 0) + 1;
        });
        const projectStats = Object.entries(projectsMap)
            .map(([project_name, count]) => ({ project_name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        // Aggregate Recent Activity (Last 7 days)
        const activityMap: Record<string, number> = {};
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        records.forEach(r => {
            const date = new Date(r.used_at).toISOString().split('T')[0];
            if (new Date(r.used_at) >= sevenDaysAgo) {
                activityMap[date] = (activityMap[date] || 0) + 1;
            }
        });
        
        const recentActivity = Object.entries(activityMap)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => b.date.localeCompare(a.date)) // Sort by date desc
            .slice(0, 7);

        res.json({
            totalUsage,
            topTools,
            recentActivity,
            projectStats
        });

    } catch (err) {
        console.error('Get stats error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

export default router;
