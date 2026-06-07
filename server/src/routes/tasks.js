const express = require('express');
const { getTodayTasks, getUpcomingTasks, completeTask, skipTask, getStats } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', protect, getStats);
router.get('/today', protect, getTodayTasks);
router.get('/upcoming', protect, getUpcomingTasks);
router.post('/:id/complete', protect, completeTask);
router.post('/:id/skip', protect, skipTask);

module.exports = router;
