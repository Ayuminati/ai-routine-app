const cron = require('node-cron');
const db = require('../models/database');
const webpush = require('web-push');

// Runs every minute
cron.schedule('* * * * *', async () => {
    // console.log('Checking for reminders...');
    try {
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Basic check for tasks that are currently "due" based on reminder advance time
        // In SQLite, we can manipulate time. For simplicity, we compare current HH:MM 
        // with task.time - reminder_advance_minutes.
        
        const now = new Date();
        const currentMs = now.getTime();

        const activeUsersTasksQuery = `
            SELECT t.*, u.id as user_id, u.notification_subscription, r.name as routine_name
            FROM tasks t
            JOIN routines r ON t.routine_id = r.id
            JOIN users u ON r.user_id = u.id
            WHERE r.is_active = 1
            AND u.notification_subscription IS NOT NULL
            AND t.id NOT IN (
                SELECT task_id FROM task_completions WHERE scheduled_date = ?
            )
        `;

        const dueTasks = db.prepare(activeUsersTasksQuery).all(todayStr);

        for (const task of dueTasks) {
            // parse task time "HH:MM"
            const [hours, minutes] = task.time.split(':').map(Number);
            const taskDate = new Date(now);
            taskDate.setHours(hours, minutes, 0, 0);

            // Time difference in minutes
            const diffMins = (taskDate.getTime() - currentMs) / 1000 / 60;

            // If it's exactly time to remind (within 1 min tolerance)
            if (diffMins > 0 && diffMins <= task.reminder_advance_minutes && diffMins > (task.reminder_advance_minutes - 1)) {
                sendPush(task);
            }
        }
    } catch (err) {
        console.error('Reminder service error:', err);
    }
});

// Run at 11:59 PM to mark uncompleted as missed, send daily summary
cron.schedule('59 23 * * *', async () => {
    try {
        const todayStr = new Date().toISOString().split('T')[0];
        console.log(`Running end of day job for ${todayStr}`);
        
        // Find tasks scheduled today but not completed
        const uncompletedQuery = `
            SELECT t.id, r.user_id 
            FROM tasks t
            JOIN routines r ON t.routine_id = r.id
            WHERE r.is_active = 1
            AND t.id NOT IN (
                SELECT task_id FROM task_completions WHERE scheduled_date = ?
            )
        `;
        
        const uncompleted = db.prepare(uncompletedQuery).all(todayStr);
        
        const markMissed = db.prepare(`
            INSERT INTO task_completions (task_id, scheduled_date, status, skip_reason)
            VALUES (?, ?, 'missed', 'auto-missed at end of day')
            ON CONFLICT(task_id, scheduled_date) DO UPDATE SET 
            status = 'missed'
        `);
        
        db.transaction(() => {
            for (const t of uncompleted) {
                markMissed.run(t.id, todayStr);
            }
        })();

        // Send daily summary push to users with subscriptions
        const usersWithSubs = db.prepare(`
            SELECT DISTINCT u.id, u.notification_subscription
            FROM users u
            JOIN routines r ON r.user_id = u.id
            WHERE r.is_active = 1 AND u.notification_subscription IS NOT NULL
        `).all();

        for (const user of usersWithSubs) {
            try {
                const dayStats = db.prepare(`
                    SELECT
                        COUNT(*) as total,
                        SUM(CASE WHEN tc.status = 'completed' THEN 1 ELSE 0 END) as completed
                    FROM task_completions tc
                    JOIN tasks t ON tc.task_id = t.id
                    JOIN routines r ON t.routine_id = r.id
                    WHERE r.user_id = ? AND tc.scheduled_date = ?
                `).get(user.id, todayStr);

                if (!dayStats || dayStats.total === 0) continue;

                const pct = Math.round((dayStats.completed / dayStats.total) * 100);
                const emoji = pct >= 80 ? '🎉' : pct >= 50 ? '💪' : '🌅';
                const msg = pct >= 80 ? 'Amazing work today!' : pct >= 50 ? 'Good effort — keep it up!' : 'Tomorrow is a fresh start!';

                const sub = JSON.parse(user.notification_subscription);
                await webpush.sendNotification(sub, JSON.stringify({
                    title: `Daily Summary: ${pct}% complete ${emoji}`,
                    body: `${dayStats.completed}/${dayStats.total} tasks done. ${msg}`,
                }));
            } catch (err) {
                if (err.statusCode === 410 || err.statusCode === 404) {
                    db.prepare('UPDATE users SET notification_subscription = NULL WHERE id = ?').run(user.id);
                }
            }
        }

    } catch (err) {
        console.error('End of day job error:', err);
    }
});

const sendPush = async (task) => {
    try {
        const sub = JSON.parse(task.notification_subscription);
        const payload = JSON.stringify({
            title: `⏰ ${task.title}`,
            body: `Due at ${task.time} · ${task.routine_name}`,
            tag: `task-${task.id}`,
            taskId: task.id,
            url: `/routine/${task.routine_id}`,
        });
        await webpush.sendNotification(sub, payload);
    } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
            db.prepare('UPDATE users SET notification_subscription = NULL WHERE id = ?').run(task.user_id);
        } else {
            console.error('Push notification error:', err);
        }
    }
};

console.log('Cron reminder service initialized.');

