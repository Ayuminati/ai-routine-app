const db = require('../models/database');

exports.getTodayTasks = async (req, res, next) => {
    try {
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Get all active routines for user
        const routines = db.prepare('SELECT id FROM routines WHERE user_id = ? AND is_active = 1').all(req.user.id);
        const routineIds = routines.map(r => r.id);
        
        if (routineIds.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const placeholders = routineIds.map(() => '?').join(',');
        
        // Here we'd ideally implement cron-like parser for recurrence_pattern,
        // but for simplicity we fetch all tasks for these routines and filter out skipped/completed
        
        const query = `
            SELECT t.*, tc.status, tc.completed_at, tc.skip_reason, r.name as routine_name
            FROM tasks t
            JOIN routines r ON t.routine_id = r.id
            LEFT JOIN task_completions tc ON t.id = tc.task_id AND tc.scheduled_date = ?
            WHERE t.routine_id IN (${placeholders})
            ORDER BY t.time ASC
        `;

        const tasks = db.prepare(query).all(todayStr, ...routineIds);
        
        res.json({ success: true, data: tasks });
    } catch (err) {
        next(err);
    }
};

exports.getUpcomingTasks = async (req, res, next) => {
    try {
        // Similar to today, but ignoring completions for future dates
        const routines = db.prepare('SELECT id FROM routines WHERE user_id = ? AND is_active = 1').all(req.user.id);
        if (routines.length === 0) {
            return res.json({ success: true, data: [] });
        }
        
        const routineIds = routines.map(r => r.id);
        const placeholders = routineIds.map(() => '?').join(',');
        
        const tasks = db.prepare(`
            SELECT t.*, r.name as routine_name
            FROM tasks t
            JOIN routines r ON t.routine_id = r.id
            WHERE t.routine_id IN (${placeholders})
            ORDER BY t.time ASC
        `).all(...routineIds);
        
        res.json({ success: true, data: tasks });
    } catch (err) {
        next(err);
    }
};

exports.completeTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Verify task belongs to user
        const task = db.prepare(`
            SELECT t.* FROM tasks t 
            JOIN routines r ON t.routine_id = r.id 
            WHERE t.id = ? AND r.user_id = ?
        `).get(id, req.user.id);

        if (!task) {
            return res.status(404).json({ success: false, error: 'Task not found' });
        }

        db.prepare(`
            INSERT INTO task_completions (task_id, scheduled_date, completed_at, status)
            VALUES (?, ?, CURRENT_TIMESTAMP, 'completed')
            ON CONFLICT(task_id, scheduled_date) DO UPDATE SET 
            completed_at = CURRENT_TIMESTAMP, status = 'completed'
        `).run(id, todayStr);

        res.json({ success: true, data: { status: 'completed' } });
    } catch (err) {
        next(err);
    }
};

exports.getStats = async (req, res, next) => {
    try {
        const routines = db.prepare('SELECT id FROM routines WHERE user_id = ? AND is_active = 1').all(req.user.id);
        if (routines.length === 0) {
            return res.json({ success: true, data: { streak: 0, completionRate: 0 } });
        }

        const routineIds = routines.map(r => r.id);
        const placeholders = routineIds.map(() => '?').join(',');

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const fromDate = thirtyDaysAgo.toISOString().split('T')[0];

        const completions = db.prepare(`
            SELECT tc.scheduled_date, tc.status
            FROM task_completions tc
            JOIN tasks t ON tc.task_id = t.id
            WHERE t.routine_id IN (${placeholders})
            AND tc.scheduled_date >= ?
        `).all(...routineIds, fromDate);

        const total = completions.length;
        const completed = completions.filter(c => c.status === 'completed').length;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        const completedDates = new Set(
            completions.filter(c => c.status === 'completed').map(c => c.scheduled_date)
        );
        let streak = 0;
        const checkDate = new Date();
        for (let i = 0; i < 31; i++) {
            const dateStr = checkDate.toISOString().split('T')[0];
            if (completedDates.has(dateStr)) {
                streak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }

        res.json({ success: true, data: { streak, completionRate } });
    } catch (err) {
        next(err);
    }
};

exports.skipTask = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Verify task belongs to user
        const task = db.prepare(`
            SELECT t.* FROM tasks t 
            JOIN routines r ON t.routine_id = r.id 
            WHERE t.id = ? AND r.user_id = ?
        `).get(id, req.user.id);

        if (!task) {
            return res.status(404).json({ success: false, error: 'Task not found' });
        }

        db.prepare(`
            INSERT INTO task_completions (task_id, scheduled_date, status, skip_reason)
            VALUES (?, ?, 'skipped', ?)
            ON CONFLICT(task_id, scheduled_date) DO UPDATE SET 
            status = 'skipped', skip_reason = excluded.skip_reason
        `).run(id, todayStr, reason || null);

        res.json({ success: true, data: { status: 'skipped' } });
    } catch (err) {
        next(err);
    }
};

