const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

async function submitEventFeedback(req, res, next) {
  try {
    const { eventId } = req.params;
    const { rating, feedback } = req.body;
    const currentUser = req.session?.user;

    if (!rating || !feedback) {
      return res.status(400).json({ success: false, message: 'Rating and feedback are required.' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const participation = await readJSON('participation.json');
    const isParticipant = participation.some(
      (record) => record.eventId === eventId && record.studentId === currentUser.id
    );
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Only registered participants can submit feedback.' });
    }

    const users = await readJSON('users.json');
    const user = users.find((u) => u.id === currentUser.id);

    event.feedback = event.feedback || [];
    const existingFeedback = event.feedback.findIndex((f) => f.studentId === currentUser.id);

    const newFeedback = {
      id: generateId(),
      studentId: currentUser.id,
      studentEmail: currentUser.email,
      studentName: user?.name || 'Unknown',
      rating,
      feedback: feedback.trim(),
      submittedAt: new Date().toISOString(),
    };

    if (existingFeedback !== -1) {
      event.feedback[existingFeedback] = newFeedback;
    } else {
      event.feedback.push(newFeedback);
    }

    await writeJSON('events.json', events);

    res.json({ success: true, message: 'Feedback submitted successfully.', feedback: newFeedback });
  } catch (error) {
    next(error);
  }
}

async function getEventFeedback(req, res, next) {
  try {
    const { eventId } = req.params;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const feedback = event.feedback || [];
    res.json({ success: true, feedback });
  } catch (error) {
    next(error);
  }
}

async function getAverageRating(req, res, next) {
  try {
    const { eventId } = req.params;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const feedback = event.feedback || [];
    if (feedback.length === 0) {
      return res.json({ success: true, averageRating: 0, totalFeedback: 0 });
    }

    const sum = feedback.reduce((acc, f) => acc + f.rating, 0);
    const averageRating = (sum / feedback.length).toFixed(2);

    res.json({ success: true, averageRating, totalFeedback: feedback.length });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitEventFeedback,
  getEventFeedback,
  getAverageRating,
};
