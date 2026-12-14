const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { getEventChecklist, updateChecklistItem, initializeChecklist } = require('../controllers/checklistController');

router.get('/:eventId/checklist', requireAuth, getEventChecklist);
router.put('/:eventId/checklist', requireAuth, updateChecklistItem);
router.post('/:eventId/checklist/initialize', requireAuth, initializeChecklist);

module.exports = router;
