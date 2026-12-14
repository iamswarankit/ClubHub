const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

async function getParticipation(req, res, next) {
  try {
    const participation = await readJSON('participation.json');
    res.json({ success: true, participation });
  } catch (error) {
    next(error);
  }
}

async function addParticipation(req, res, next) {
  try {
    const { studentId, eventId, status } = req.body;
    if (!studentId || !eventId || !status) {
      return res.status(400).json({ success: false, message: 'studentId, eventId, and status are required.' });
    }

    const participation = await readJSON('participation.json');
    const existing = participation.find((entry) => entry.studentId === studentId && entry.eventId === eventId);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Participation entry already exists.' });
    }

    const record = {
      id: generateId(),
      studentId,
      eventId,
      status: status.trim(),
    };
    participation.push(record);
    await writeJSON('participation.json', participation);
    res.status(201).json({ success: true, message: 'Participation recorded.', participation: record });
  } catch (error) {
    next(error);
  }
}

module.exports = { getParticipation, addParticipation };
