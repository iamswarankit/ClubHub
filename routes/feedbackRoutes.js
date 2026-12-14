const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { submitEventFeedback, getEventFeedback, getAverageRating } = require('../controllers/feedbackController');

router.post('/:eventId/feedback', requireAuth, submitEventFeedback);
router.get('/:eventId/feedback', getEventFeedback);
router.get('/:eventId/feedback/rating', getAverageRating);

module.exports = router;
