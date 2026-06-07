const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const errorHandler = require('./middleware/errorHandler');

// Load env vars
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Load routes 
app.use('/api/auth', require('./routes/auth'));
app.use('/api/routines', require('./routes/routines'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/notifications', require('./routes/notifications'));

// Initialize Services
require('./services/reminderService');
const webpush = require('web-push');

// Generate VAPID keys if not in env
const vapidKeys = webpush.generateVAPIDKeys();
webpush.setVapidDetails(
    'mailto:test@example.com',
    process.env.VAPID_PUBLIC_KEY || vapidKeys.publicKey,
    process.env.VAPID_PRIVATE_KEY || vapidKeys.privateKey
);
console.log('VAPID Public Key:', process.env.VAPID_PUBLIC_KEY || vapidKeys.publicKey);

// Basic health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
});

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
