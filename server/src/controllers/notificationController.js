const db = require('../models/database');
const webpush = require('web-push');

exports.subscribe = async (req, res, next) => {
    try {
        const { subscription } = req.body;

        if (!subscription) {
            return res.status(400).json({ success: false, error: 'Subscription object required' });
        }

        db.prepare(`
            UPDATE users SET notification_subscription = ? WHERE id = ?
        `).run(JSON.stringify(subscription), req.user.id);

        res.status(201).json({ success: true, data: {} });
    } catch (err) {
        next(err);
    }
};

exports.testNotification = async (req, res, next) => {
    try {
        const user = db.prepare('SELECT notification_subscription FROM users WHERE id = ?').get(req.user.id);

        if (!user || !user.notification_subscription) {
            return res.status(404).json({ success: false, error: 'No subscription found for user' });
        }

        const subscription = JSON.parse(user.notification_subscription);

        const payload = JSON.stringify({
            title: 'Test Notification',
            body: 'Your push notifications are set up correctly!',
        });

        // VAPID details must be set in index.js or env
        await webpush.sendNotification(subscription, payload);

        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        console.error('Push Error:', err);
        next(err);
    }
};

