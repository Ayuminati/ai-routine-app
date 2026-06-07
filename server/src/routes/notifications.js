const express = require('express');
const { subscribe, testNotification } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/subscribe', protect, subscribe);
router.post('/test', protect, testNotification);

module.exports = router;
