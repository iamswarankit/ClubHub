const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { getParticipation, addParticipation } = require('../controllers/participationController');

router.get('/', requireAuth, requireAdmin, getParticipation);
router.post('/', requireAuth, requireAdmin, addParticipation);

module.exports = router;
