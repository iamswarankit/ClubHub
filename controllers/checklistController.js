const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

const checklistTemplate = [
  {
    section: 'Event Planning',
    items: [
      { task: 'Define event purpose and goals', completed: false },
      { task: 'Decide event name and theme', completed: false },
      { task: 'Fix date and time', completed: false },
      { task: 'Select venue/location', completed: false },
      { task: 'Estimate budget', completed: false },
      { task: 'Create event timeline', completed: false },
    ],
  },
  {
    section: 'Team & Roles',
    items: [
      { task: 'Event coordinator', completed: false },
      { task: 'Finance team', completed: false },
      { task: 'Promotion/marketing team', completed: false },
      { task: 'Technical team', completed: false },
      { task: 'Registration/help desk team', completed: false },
      { task: 'Photography/media team', completed: false },
      { task: 'Volunteers', completed: false },
    ],
  },
  {
    section: 'Permissions & Approvals',
    items: [
      { task: 'College/admin permission', completed: false },
      { task: 'Venue booking confirmation', completed: false },
      { task: 'Sponsor approvals (if needed)', completed: false },
      { task: 'Guest permissions', completed: false },
    ],
  },
  {
    section: 'Budget & Finance',
    items: [
      { task: 'Expected expenses list', completed: false },
      { task: 'Sponsorship plan', completed: false },
      { task: 'Registration fee setup (if applicable)', completed: false },
      { task: 'Payment tracking', completed: false },
    ],
  },
  {
    section: 'Promotion',
    items: [
      { task: 'Posters and banners', completed: false },
      { task: 'Social media posts', completed: false },
      { task: 'WhatsApp/Email announcements', completed: false },
      { task: 'Registration form', completed: false },
      { task: 'Reminder posts', completed: false },
    ],
  },
  {
    section: 'Registration',
    items: [
      { task: 'Create registration form', completed: false },
      { task: 'Participant database', completed: false },
      { task: 'Confirmation messages', completed: false },
      { task: 'Attendance tracking', completed: false },
      { task: 'Certificates list', completed: false },
    ],
  },
  {
    section: 'Logistics',
    items: [
      { task: 'Seating arrangement', completed: false },
      { task: 'Stage setup', completed: false },
      { task: 'Sound system/mic', completed: false },
      { task: 'Projector/display', completed: false },
      { task: 'Internet/Wi-Fi', completed: false },
      { task: 'Power backup', completed: false },
      { task: 'Water and refreshments', completed: false },
    ],
  },
  {
    section: 'Guests & Speakers',
    items: [
      { task: 'Invitation emails/messages', completed: false },
      { task: 'Travel/accommodation (if needed)', completed: false },
      { task: 'Welcome kit', completed: false },
      { task: 'Introduction notes', completed: false },
    ],
  },
  {
    section: 'Event Day Checklist',
    items: [
      { task: 'Registration desk ready', completed: false },
      { task: 'Volunteers on time', completed: false },
      { task: 'Technical check', completed: false },
      { task: 'Backup cables/devices', completed: false },
      { task: 'Event schedule printout', completed: false },
      { task: 'Photography/video coverage', completed: false },
      { task: 'Emergency contacts', completed: false },
    ],
  },
  {
    section: 'Post Event',
    items: [
      { task: 'Feedback form', completed: false },
      { task: 'Thank-you messages', completed: false },
      { task: 'Social media highlights', completed: false },
      { task: 'Expense settlement', completed: false },
      { task: 'Report/documentation', completed: false },
      { task: 'Certificate distribution', completed: false },
    ],
  },
];

async function getEventChecklist(req, res, next) {
  try {
    const { eventId } = req.params;
    const currentUser = req.session?.user;
    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    const isCoordinator = club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();
    const isAdmin = currentUser?.role === 'admin';

    if (!isCoordinator && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only coordinator or admin can view event checklist.' });
    }

    const checklist = event.checklist || checklistTemplate;
    res.json({ success: true, checklist });
  } catch (error) {
    next(error);
  }
}

async function updateChecklistItem(req, res, next) {
  try {
    const { eventId } = req.params;
    const { sectionIndex, itemIndex, completed } = req.body;
    const currentUser = req.session?.user;

    if (sectionIndex === undefined || itemIndex === undefined || completed === undefined) {
      return res.status(400).json({ success: false, message: 'Section index, item index, and completed status are required.' });
    }

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    const isCoordinator = club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();
    const isAdmin = currentUser?.role === 'admin';

    if (!isCoordinator && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only coordinator or admin can update checklist.' });
    }

    if (!event.checklist) {
      event.checklist = JSON.parse(JSON.stringify(checklistTemplate));
    }

    if (sectionIndex >= 0 && sectionIndex < event.checklist.length) {
      if (itemIndex >= 0 && itemIndex < event.checklist[sectionIndex].items.length) {
        event.checklist[sectionIndex].items[itemIndex].completed = completed;
        await writeJSON('events.json', events);

        res.json({ success: true, message: 'Checklist item updated.', checklist: event.checklist });
      } else {
        return res.status(400).json({ success: false, message: 'Invalid item index.' });
      }
    } else {
      return res.status(400).json({ success: false, message: 'Invalid section index.' });
    }
  } catch (error) {
    next(error);
  }
}

async function initializeChecklist(req, res, next) {
  try {
    const { eventId } = req.params;
    const currentUser = req.session?.user;

    const events = await readJSON('events.json');
    const event = events.find((item) => item.id === eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === event.clubId);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    const isCoordinator = club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();
    const isAdmin = currentUser?.role === 'admin';

    if (!isCoordinator && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only coordinator or admin can initialize checklist.' });
    }

    if (!event.checklist) {
      event.checklist = JSON.parse(JSON.stringify(checklistTemplate));
      await writeJSON('events.json', events);
    }

    res.json({ success: true, message: 'Checklist initialized.', checklist: event.checklist });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEventChecklist,
  updateChecklistItem,
  initializeChecklist,
};
