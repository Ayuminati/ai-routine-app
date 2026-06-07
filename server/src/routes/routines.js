const express = require('express');
const { getRoutines, getRoutine, createRoutine, updateRoutine, deleteRoutine } = require('../controllers/routineController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.route('/')
    .get(protect, getRoutines)
    .post(protect, createRoutine);

router.route('/:id')
    .get(protect, getRoutine)
    .put(protect, updateRoutine)
    .delete(protect, deleteRoutine);

module.exports = router;
