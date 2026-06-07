const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'routine_app.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize schema
const initSchema = () => {
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            email TEXT UNIQUE NOT NULL, 
            password_hash TEXT NOT NULL, 
            name TEXT, 
            age INTEGER, 
            gender TEXT, 
            height REAL, 
            weight REAL, 
            health_conditions TEXT, 
            dietary_preferences TEXT, 
            wake_time TEXT, 
            sleep_time TEXT, 
            fitness_level TEXT, 
            notification_subscription TEXT, 
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS routines (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            user_id INTEGER NOT NULL, 
            name TEXT NOT NULL, 
            category TEXT NOT NULL, 
            goal TEXT, 
            duration_weeks INTEGER, 
            notes TEXT, 
            shopping_list TEXT, 
            is_active BOOLEAN DEFAULT 1, 
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            routine_id INTEGER NOT NULL, 
            title TEXT NOT NULL, 
            description TEXT, 
            time TEXT NOT NULL, 
            recurrence TEXT NOT NULL, 
            recurrence_pattern TEXT, 
            reminder_advance_minutes INTEGER DEFAULT 10, 
            category TEXT, 
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
            FOREIGN KEY (routine_id) REFERENCES routines(id)
        );

        CREATE TABLE IF NOT EXISTS task_completions (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            task_id INTEGER NOT NULL, 
            scheduled_date DATE NOT NULL, 
            completed_at DATETIME, 
            status TEXT, 
            skip_reason TEXT, 
            FOREIGN KEY (task_id) REFERENCES tasks(id), 
            UNIQUE(task_id, scheduled_date)
        );

        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT, 
            user_id INTEGER NOT NULL, 
            routine_id INTEGER, 
            messages TEXT NOT NULL, 
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
    `);
    console.log('Database initialized successfully.');
};

initSchema();

module.exports = db;

