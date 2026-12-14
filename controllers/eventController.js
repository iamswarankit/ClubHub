const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

async function getEvents(req, res, next) {
  try {
    const events = await readJSON('events.json');
    const currentUser = req.session?.user;
    if (currentUser?.role === 'admin') {
      return res.json({ success: true, events });
    }
    const approvedEvents = events.filter((event) => event.status === 'approved');
    res.json({ success: true, events: approvedEvents });
  } catch (error) {
    next(error);
  }
}

async function createEvent(req, res, next) {
  try {
    const { clubId, title, description, date, time, place, budget, requirements } = req.body;
    if (!clubId || !title || !description || !date || !time || !place || !budget) {
      return res.status(400).json({ success: false, message: 'All event fields are required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    const currentUser = req.session?.user;
    const isCoordinator = club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();
    const isAdmin = currentUser?.role === 'admin';

    if (!isCoordinator && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only the club coordinator or admin can propose an event.' });
    }

    const events = await readJSON('events.json');
    const event = {
      id: generateId(),
      clubId,
      clubName: club.name,
      title: title.trim(),
      description: description.trim(),
      date: date.trim(),
      time: time.trim(),
      place: place.trim(),
      budget: budget.trim(),
      requirements: requirements?.trim() || '',
      status: isAdmin ? 'approved' : 'pending',
      participants: [],
      proposedBy: currentUser?.email,
      proposedByName: currentUser?.name,
      proposedAt: new Date().toISOString(),
    };
    events.push(event);
    await writeJSON('events.json', events);

    const message = isAdmin
      ? 'Event created successfully.'
      : 'Event proposal submitted successfully and awaits admin approval.';

    res.status(201).json({ success: true, message, event });
  } catch (error) {
    next(error);
  }
}

async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, date } = req.body;
    if (!title || !description || !date) {
      return res.status(400).json({ success: false, message: 'Title, description, and date are required.' });
    }

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    event.title = title.trim();
    event.description = description.trim();
    event.date = date.trim();
    await writeJSON('events.json', events);

    res.json({ success: true, message: 'Event updated successfully.', event });
  } catch (error) {
    next(error);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    const events = await readJSON('events.json');
    const index = events.findIndex((item) => item.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    events.splice(index, 1);
    await writeJSON('events.json', events);

    res.json({ success: true, message: 'Event deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

async function registerEvent(req, res, next) {
  try {
    const { id } = req.params;
    const studentId = req.session.user.id;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (event.participants.includes(studentId)) {
      return res.status(409).json({ success: false, message: 'Already registered for this event.' });
    }

    event.participants.push(studentId);
    await writeJSON('events.json', events);

    const participation = await readJSON('participation.json');
    participation.push({
      id: generateId(),
      studentId,
      eventId: id,
      status: 'registered',
    });
    await writeJSON('participation.json', participation);

    res.json({ success: true, message: 'Event registration complete.', event });
  } catch (error) {
    next(error);
  }
}

async function uploadEventPhoto(req, res, next) {
  try {
    const { id } = req.params;
    const currentUser = req.session?.user;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Photo file is required.' });
    }

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found for this event.' });
    }
    const isMember = (club.members || []).some((member) => member.email.toLowerCase() === currentUser?.email.toLowerCase());
    if (!isMember && currentUser?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only club members or admin can upload event photos.' });
    }

    event.photos = event.photos || [];
    const photo = {
      id: generateId(),
      fileName: req.file.filename,
      fileUrl: `/uploads/event/photos/${req.file.filename}`,
      uploadedBy: currentUser.email,
      uploadedAt: new Date().toISOString(),
    };
    event.photos.push(photo);
    await writeJSON('events.json', events);

    res.json({ success: true, message: 'Event photo uploaded successfully.', photo });
  } catch (error) {
    next(error);
  }
}

async function uploadEventCertificate(req, res, next) {
  try {
    const { id } = req.params;
    const { participantEmail } = req.body;
    const currentUser = req.session?.user;

    if (!participantEmail) {
      return res.status(400).json({ success: false, message: 'Participant email is required.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Certificate file is required.' });
    }

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found for this event.' });
    }
    if (club.coordinatorEmail !== currentUser?.email && currentUser?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the club coordinator or admin can upload event certificates.' });
    }

    const users = await readJSON('users.json');
    const participant = users.find((user) => user.email.toLowerCase() === participantEmail.toLowerCase());
    if (!participant) {
      return res.status(404).json({ success: false, message: 'Participant not found.' });
    }

    const participation = await readJSON('participation.json');
    const registered = participation.some(
      (record) => record.eventId === id && record.studentId === participant.id
    );
    if (!registered) {
      return res.status(400).json({ success: false, message: 'Participant is not registered for this event.' });
    }

    event.certificates = event.certificates || [];
    const certificate = {
      id: generateId(),
      participantEmail: participant.email,
      participantName: participant.name,
      fileName: req.file.filename,
      filePath: req.file.path,
      fileUrl: `/uploads/event/certificates/${req.file.filename}`,
      uploadedBy: currentUser.email,
      uploadedAt: new Date().toISOString(),
    };
    event.certificates.push(certificate);
    await writeJSON('events.json', events);

    res.json({ success: true, message: 'Event certificate uploaded successfully.', certificate });
  } catch (error) {
    next(error);
  }
}

async function getEventPhotos(req, res, next) {
  try {
    const { id } = req.params;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    res.json({ success: true, photos: event.photos || [] });
  } catch (error) {
    next(error);
  }
}

async function getEventCertificates(req, res, next) {
  try {
    const { id } = req.params;
    const currentUser = req.session?.user;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const certificates = (event.certificates || []).filter((cert) => {
      if (currentUser?.role === 'admin') return true;
      return cert.participantEmail.toLowerCase() === currentUser?.email.toLowerCase();
    });

    res.json({ success: true, certificates });
  } catch (error) {
    next(error);
  }
}

async function approveEventProposal(req, res, next) {
  try {
    const { id } = req.params;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event proposal not found.' });
    }
    if (event.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Event is not pending approval.' });
    }
    event.status = 'approved';
    event.approvedAt = new Date().toISOString();
    await writeJSON('events.json', events);
    res.json({ success: true, message: 'Event proposal approved successfully.', event });
  } catch (error) {
    next(error);
  }
}

async function downloadEventCertificate(req, res, next) {
  try {
    const { certificateId } = req.params;
    const currentUser = req.session?.user;
    const events = await readJSON('events.json');

    let certificate = null;
    let event = null;

    for (const e of events) {
      const cert = (e.certificates || []).find((item) => item.id === certificateId);
      if (cert) {
        certificate = cert;
        event = e;
        break;
      }
    }

    if (!certificate || !event) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);

    const canAccess =
      currentUser?.role === 'admin' ||
      certificate.participantEmail.toLowerCase() === currentUser?.email.toLowerCase() ||
      club?.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();

    if (!canAccess) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.download(certificate.filePath);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerEvent,
  uploadEventPhoto,
  uploadEventCertificate,
  getEventPhotos,
  getEventCertificates,
  downloadEventCertificate,
  approveEventProposal,
};
