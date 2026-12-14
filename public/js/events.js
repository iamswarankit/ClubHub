async function fetchEvents() {
  const response = await fetch('/api/events');
  return response.json();
}

async function createEvent(data) {
  const response = await fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

async function updateEvent(id, data) {
  const response = await fetch(`/api/events/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

async function deleteEvent(id) {
  const response = await fetch(`/api/events/${id}`, { method: 'DELETE' });
  return response.json();
}

async function registerEvent(id) {
  const response = await fetch(`/api/events/register/${id}`, { method: 'POST' });
  return response.json();
}

async function uploadEventPhoto(id, file) {
  const formData = new FormData();
  formData.append('photo', file);

  const response = await fetch(`/api/events/${id}/upload-photo`, {
    method: 'POST',
    body: formData,
  });
  return response.json();
}

async function uploadEventCertificate(id, participantEmail, file) {
  const formData = new FormData();
  formData.append('participantEmail', participantEmail);
  formData.append('certificate', file);

  const response = await fetch(`/api/events/${id}/upload-certificate`, {
    method: 'POST',
    body: formData,
  });
  return response.json();
}

async function getEventPhotos(id) {
  const response = await fetch(`/api/events/${id}/photos`);
  return response.json();
}

async function getEventChecklist(id) {
  const response = await fetch(`/api/checklist/${id}/checklist`);
  return response.json();
}

async function updateChecklistItem(id, sectionIndex, itemIndex, completed) {
  const response = await fetch(`/api/checklist/${id}/checklist`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sectionIndex, itemIndex, completed }),
  });
  return response.json();
}

async function initializeChecklist(id) {
  const response = await fetch(`/api/checklist/${id}/checklist/initialize`, { method: 'POST' });
  return response.json();
}

async function submitEventFeedback(eventId, rating, feedback) {
  const response = await fetch(`/api/feedback/${eventId}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating, feedback }),
  });
  return response.json();
}

async function getEventFeedback(eventId) {
  const response = await fetch(`/api/feedback/${eventId}/feedback`);
  return response.json();
}

async function approveEventProposal(id) {
  const response = await fetch(`/api/events/approve/${id}`, {
    method: 'POST',
  });
  return response.json();
}

async function getAverageRating(eventId) {
  const response = await fetch(`/api/feedback/${eventId}/feedback/rating`);
  return response.json();
}

export {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  registerEvent,
  uploadEventPhoto,
  uploadEventCertificate,
  getEventPhotos,
  getEventChecklist,
  updateChecklistItem,
  initializeChecklist,
  submitEventFeedback,
  getEventFeedback,
  approveEventProposal,
  getAverageRating,
};
