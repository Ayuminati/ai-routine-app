const db = require('../models/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
        expiresIn: '30d',
    });
};

exports.register = async (req, res, next) => {
    try {
        const { email, password, name } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide email and password' });
        }

        const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (existingUser) {
            return res.status(400).json({ success: false, error: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
            .run(email, hashedPassword, name || '');

        const token = generateToken(info.lastInsertRowid);

        res.status(201).json({
            success: true,
            token,
            user: { id: info.lastInsertRowid, email, name: name || '' }
        });
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide email and password' });
        }

        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!user) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const token = generateToken(user.id);
        
        // Remove password before sending
        delete user.password_hash;

        res.json({
            success: true,
            token,
            user
        });
    } catch (err) {
        next(err);
    }
};

exports.getProfile = async (req, res, next) => {
    try {
        const user = db.prepare('SELECT id, email, name, age, gender, height, weight, health_conditions, dietary_preferences, wake_time, sleep_time, fitness_level, notification_subscription, created_at FROM users WHERE id = ?').get(req.user.id);
        
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        res.json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
};

exports.updateProfile = async (req, res, next) => {
    try {
        const { name, age, gender, height, weight, health_conditions, dietary_preferences, wake_time, sleep_time, fitness_level } = req.body;
        
        db.prepare(`
            UPDATE users SET 
                name = COALESCE(?, name),
                age = COALESCE(?, age),
                gender = COALESCE(?, gender),
                height = COALESCE(?, height),
                weight = COALESCE(?, weight),
                health_conditions = COALESCE(?, health_conditions),
                dietary_preferences = COALESCE(?, dietary_preferences),
                wake_time = COALESCE(?, wake_time),
                sleep_time = COALESCE(?, sleep_time),
                fitness_level = COALESCE(?, fitness_level)
            WHERE id = ?
        `).run(name, age, gender, height, weight, 
               health_conditions ? JSON.stringify(health_conditions) : null, 
               dietary_preferences ? JSON.stringify(dietary_preferences) : null, 
               wake_time, sleep_time, fitness_level, req.user.id);

        const updatedUser = db.prepare('SELECT id, email, name, age, gender, height, weight, health_conditions, dietary_preferences, wake_time, sleep_time, fitness_level FROM users WHERE id = ?').get(req.user.id);
        
        res.json({ success: true, data: updatedUser });
    } catch (err) {
        next(err);
    }
};

