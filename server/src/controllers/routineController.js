const db = require('../models/database');

exports.getRoutines = async (req, res, next) => {
    try {
        const routines = db.prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
        
        // Populate tasks count for dashboard
        const enrichedRoutines = routines.map(routine => {
            const totalTasks = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE routine_id = ?').get(routine.id).count;
            return { ...routine, totalTasks };
        });

        res.json({ success: true, data: enrichedRoutines });
    } catch (err) {
        next(err);
    }
};

exports.getRoutine = async (req, res, next) => {
    try {
        const routine = db.prepare('SELECT * FROM routines WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
        
        if (!routine) {
            return res.status(404).json({ success: false, error: 'Routine not found' });
        }

        const tasks = db.prepare('SELECT * FROM tasks WHERE routine_id = ?').all(routine.id);
        
        // Get today's completions
        const todayArray = new Date().toISOString().split('T')[0];
        const completions = db.prepare(`
            SELECT tc.* FROM task_completions tc
            JOIN tasks t ON tc.task_id = t.id
            WHERE t.routine_id = ? AND tc.scheduled_date = ?
        `).all(routine.id, todayArray);

        // Compute streak for this routine
        const recentDates = db.prepare(`
            SELECT DISTINCT tc.scheduled_date
            FROM task_completions tc
            JOIN tasks t ON tc.task_id = t.id
            WHERE t.routine_id = ? AND tc.status = 'completed'
            ORDER BY tc.scheduled_date DESC
            LIMIT 31
        `).all(routine.id);

        const completedDates = new Set(recentDates.map(r => r.scheduled_date));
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

        const completedToday = completions.filter(c => c.status === 'completed').length;
        const todayCompletionPct = tasks.length > 0 ? Math.round((completedToday / tasks.length) * 100) : 0;

        res.json({ success: true, data: { ...routine, tasks, todayCompletions: completions, streak, todayCompletionPct } });
    } catch (err) {
        next(err);
    }
};

exports.createRoutine = async (req, res, next) => {
    try {
        const { name, category, goal, duration_weeks, notes, shopping_list, tasks } = req.body;

        const info = db.prepare(`
            INSERT INTO routines (user_id, name, category, goal, duration_weeks, notes, shopping_list)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(req.user.id, name, category, goal, duration_weeks, notes, shopping_list);
        
        const routineId = info.lastInsertRowid;

        // Insert tasks if provided
        if (tasks && Array.isArray(tasks)) {
            const insertTask = db.prepare(`
                INSERT INTO tasks (routine_id, title, description, time, recurrence, recurrence_pattern, reminder_advance_minutes, category)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);
            
            db.transaction(() => {
                for (const task of tasks) {
                    insertTask.run(
                        routineId, 
                        task.title, 
                        task.description || '', 
                        task.time, 
                        task.recurrence || 'daily', 
                        task.recurrence_pattern || '*', 
                        task.reminder_advance_minutes || 10,
                        task.category || category
                    );
                }
            })();
        }

        const newRoutine = db.prepare('SELECT * FROM routines WHERE id = ?').get(routineId);
        res.status(201).json({ success: true, data: newRoutine });
    } catch (err) {
        next(err);
    }
};

exports.updateRoutine = async (req, res, next) => {
    try {
        const { name, category, goal, duration_weeks, notes, shopping_list, is_active } = req.body;
        
        const routine = db.prepare('SELECT * FROM routines WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
        if (!routine) {
            return res.status(404).json({ success: false, error: 'Routine not found' });
        }

        db.prepare(`
            UPDATE routines SET 
                name = COALESCE(?, name),
                category = COALESCE(?, category),
                goal = COALESCE(?, goal),
                duration_weeks = COALESCE(?, duration_weeks),
                notes = COALESCE(?, notes),
                shopping_list = COALESCE(?, shopping_list),
                is_active = COALESCE(?, is_active)
            WHERE id = ? AND user_id = ?
        `).run(name, category, goal, duration_weeks, notes, shopping_list, is_active, req.params.id, req.user.id);

        const updatedRoutine = db.prepare('SELECT * FROM routines WHERE id = ?').get(req.params.id);
        res.json({ success: true, data: updatedRoutine });
    } catch (err) {
        next(err);
    }
};

exports.deleteRoutine = async (req, res, next) => {
    try {
        const routine = db.prepare('SELECT * FROM routines WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
        if (!routine) {
            return res.status(404).json({ success: false, error: 'Routine not found' });
        }

        // Delete associated tasks will map to cascading logic if configured, but let's do manually for safety
        db.transaction(() => {
            db.prepare('DELETE FROM task_completions WHERE task_id IN (SELECT id FROM tasks WHERE routine_id = ?)').run(req.params.id);
            db.prepare('DELETE FROM tasks WHERE routine_id = ?').run(req.params.id);
            db.prepare('DELETE FROM routines WHERE id = ?').run(req.params.id);
        })();

        res.json({ success: true, data: {} });
    } catch (err) {
        next(err);
    }
};

