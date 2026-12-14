import { fetchClubs, createClub, updateClub, deleteClub, requestMembership, leaveClub, approveClub, approveMember, proposeClub, changeCoordinator, updateMemberRole, fetchClubMembers, uploadClubCertificate } from './clubs.js';
import { fetchEvents, createEvent, updateEvent, deleteEvent, registerEvent, uploadEventPhoto, uploadEventCertificate, getEventPhotos, getEventChecklist, updateChecklistItem, initializeChecklist, submitEventFeedback, getEventFeedback, getAverageRating, approveEventProposal } from './events.js';

const toastContainer = document.querySelector('.toast-container');

function showToast(message, type = 'success') {
  if (!toastContainer) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

async function getCurrentUser() {
  const response = await fetch('/api/auth/me');
  const data = await response.json();
  return data.user || null;
}

async function handleLogout() {
  const response = await fetch('/api/auth/logout', { method: 'POST' });
  const data = await response.json();
  if (data.success) {
    showToast(data.message, 'success');
    setTimeout(() => window.location.href = '/login', 700);
  }
}

async function refreshClubs() {
  const clubData = await fetchClubs();
  if (!clubData.success) return [];
  return clubData.clubs;
}

async function refreshEvents() {
  const eventData = await fetchEvents();
  if (!eventData.success) return [];
  return eventData.events;
}

function renderStudentClubs(clubs, userEmail) {
  const clubsContainer = document.querySelector('#clubs-list');
  const myClubsContainer = document.querySelector('#my-clubs-list');
  if (!clubsContainer || !myClubsContainer) return;

  clubsContainer.innerHTML = '';
  myClubsContainer.innerHTML = '';

  clubs.forEach((club) => {
    const isMember = (club.members || []).some((member) => member.email.toLowerCase() === userEmail.toLowerCase());
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <h3>${club.name}</h3>
      <p>${club.description}</p>
      <p><span class="badge badge-primary">Members: ${club.members.length}</span></p>
      <div class="button-row">
        <button class="btn btn-secondary" data-action="view-members" data-id="${club.id}" data-name="${club.name}">View Members</button>
        <button class="btn btn-primary" data-action="${isMember ? 'leave' : 'join'}" data-id="${club.id}">${isMember ? 'Leave Club' : 'Join Club'}</button>
      </div>
    `;
    clubsContainer.appendChild(card);

    if (isMember) {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${club.name}</td>
        <td>${club.description}</td>
        <td>${club.members.length}</td>
        <td><button class="btn btn-secondary" data-action="leave" data-id="${club.id}">Leave</button></td>
      `;
      myClubsContainer.appendChild(row);
    }
  });
}

function renderStudentEvents(events, userId) {
  const eventsContainer = document.querySelector('#events-list');
  const myEventsContainer = document.querySelector('#my-events-list');
  if (!eventsContainer || !myEventsContainer) return;

  eventsContainer.innerHTML = '';
  myEventsContainer.innerHTML = '';

  events.forEach((event) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${event.title}</td>
      <td>
        ${event.description}
        ${event.place ? `<div><strong>Place:</strong> ${event.place}</div>` : ''}
        ${event.time ? `<div><strong>Time:</strong> ${event.time}</div>` : ''}
      </td>
      <td>${event.date}</td>
      <td><span class="badge badge-primary">${event.participants.length}</span></td>
      <td>
        <button class="btn btn-secondary" data-action="view-photos" data-id="${event.id}" data-title="${event.title}">Photos</button>
        <button class="btn btn-secondary" data-action="view-feedback" data-id="${event.id}">Feedback</button>
        <button class="btn btn-primary" data-action="register" data-id="${event.id}">Register</button>
      </td>
    `;
    if (event.participants.includes(userId)) {
      const registerButton = row.querySelector('button[data-action="register"]');
      if (registerButton) {
        registerButton.textContent = 'Registered';
        registerButton.disabled = true;
      }
    }
    eventsContainer.appendChild(row);

    if (event.participants.includes(userId)) {
      const myRow = document.createElement('tr');
      myRow.innerHTML = `
        <td>${event.title}</td>
        <td>${event.description}</td>
        <td>${event.date}</td>
        <td><span class="badge badge-success">Registered</span></td>
      `;
      myEventsContainer.appendChild(myRow);
    }
  });
}

function renderCoordinatorPanel(clubs, userEmail) {
  const panel = document.querySelector('#coordinator-panel');
  const requestsTable = document.querySelector('#coordinator-requests-list');
  const membersTable = document.querySelector('#coordinator-members-list');
  if (!panel || !requestsTable || !membersTable) return;

  const coordinatorClubs = clubs.filter((club) => club.coordinatorEmail?.toLowerCase() === userEmail.toLowerCase());
  const proposeSection = document.querySelector('#propose-event');
  if (!coordinatorClubs.length) {
    panel.style.display = 'none';
    if (proposeSection) {
      proposeSection.style.display = 'none';
    }
    return;
  }

  panel.style.display = 'block';
  if (proposeSection) {
    proposeSection.style.display = 'block';
  }
  requestsTable.innerHTML = '';
  membersTable.innerHTML = '';

  coordinatorClubs.forEach((club) => {
    const requests = club.membershipRequests || [];
    requests.forEach((request) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${club.name}</td>
        <td>${request.studentName}</td>
        <td>${request.studentEmail}</td>
        <td>
          <select class="member-role-select" data-action="request-role" data-club-id="${club.id}" data-email="${request.studentEmail}">
            <option value="member">Member</option>
            <option value="core member">Core Member</option>
            <option value="pr member">PR Member</option>
            <option value="event manager">Event Manager</option>
          </select>
        </td>
        <td><button class="btn btn-primary" data-action="approve-request" data-club-id="${club.id}" data-email="${request.studentEmail}">Approve</button></td>
      `;
      requestsTable.appendChild(row);
    });

    club.members.forEach((member) => {
      const row = document.createElement('tr');
      const isCoordinator = member.email.toLowerCase() === club.coordinatorEmail?.toLowerCase();
      row.innerHTML = `
        <td>${club.name}</td>
        <td>${member.name}</td>
        <td>${member.role || 'member'}</td>
        <td>
          ${isCoordinator ? '<span class="badge badge-secondary">Coordinator</span>' : `<button class="btn btn-secondary" data-action="promote-coordinator" data-club-id="${club.id}" data-email="${member.email}">Make Coordinator</button> <button class="btn btn-primary" data-action="change-role" data-club-id="${club.id}" data-email="${member.email}">Change Role</button>`}
        </td>
      `;
      membersTable.appendChild(row);
    });
  });
}
function renderClubMembers(members, clubName) {
  const memberTable = document.querySelector('#club-members-list');
  const memberClubName = document.querySelector('#club-members-title');
  if (!memberTable || !memberClubName) return;
  memberClubName.textContent = `Members of ${clubName}`;
  memberTable.innerHTML = '';
  members.forEach((member) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${member.name}</td>
      <td>${member.email}</td>
      <td>${member.role || 'member'}</td>
    `;
    memberTable.appendChild(row);
  });
}

function renderEventPhotos(photos, eventTitle) {
  const gallery = document.querySelector('#event-photo-gallery');
  const galleryTitle = document.querySelector('#event-photo-title');
  if (!gallery || !galleryTitle) return;
  galleryTitle.textContent = `Photos for ${eventTitle}`;
  gallery.innerHTML = photos.length
    ? photos.map((photo) => `<img class="event-photo" src="${photo.fileUrl}" alt="${photo.fileName}"/>`).join('')
    : '<p>No photos uploaded yet.</p>';
}

function renderEventChecklist(checklist, eventTitle) {
  const checklistContainer = document.querySelector('#event-checklist-items');
  const checklistTitle = document.querySelector('#event-checklist-title');
  if (!checklistContainer || !checklistTitle) return;
  checklistTitle.textContent = `Checklist for ${eventTitle}`;
  checklistContainer.innerHTML = checklist
    .map(
      (section, sectionIndex) => `
        <div class="checklist-section">
          <h4>${section.section}</h4>
          <ul>
            ${section.items
              .map(
                (item, itemIndex) => `
                  <li>
                    <label>
                      <input type="checkbox" data-section="${sectionIndex}" data-item="${itemIndex}" ${item.completed ? 'checked' : ''} />
                      ${item.task}
                    </label>
                  </li>
                `
              )
              .join('')}
          </ul>
        </div>
      `
    )
    .join('');
}

function renderFeedbackList(feedback) {
  const feedbackList = document.querySelector('#event-feedback-list');
  if (!feedbackList) return;
  feedbackList.innerHTML = feedback.length
    ? feedback
        .map(
          (item) => `
            <div class="feedback-card">
              <p><strong>${item.studentName}</strong> (${item.rating}/5)</p>
              <p>${item.feedback}</p>
              <small>${new Date(item.submittedAt).toLocaleString()}</small>
            </div>
          `
        )
        .join('')
    : '<p>No feedback submitted yet.</p>';
}

function renderUserCertificates(eventId, certificates) {
  const certificatesContainer = document.querySelector('#my-certificates-list');
  if (!certificatesContainer) return;
  certificatesContainer.innerHTML = certificates.length
    ? certificates
        .map(
          (cert) => `
            <tr>
              <td>${cert.participantName}</td>
              <td>${cert.participantEmail}</td>
              <td>${cert.fileName}</td>
              <td><a href="/api/events/certificate/${cert.id}/download" class="btn btn-secondary">Download</a></td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="4">No certificates available.</td></tr>';
}

async function bindStudentActions(user) {
  const clubsSection = document.querySelector('#clubs-list');
  const eventsSection = document.querySelector('#events-list');
  const proposeForm = document.querySelector('#propose-club-form');
  const myClubsTable = document.querySelector('#my-clubs-list');
  const coordinatorCertForm = document.querySelector('#club-certificate-form');
  const coordinatorEventForm = document.querySelector('#coordinator-event-form');
  const eventPhotoForm = document.querySelector('#event-photo-form');
  const eventCertForm = document.querySelector('#event-certificate-form');
  const clubMembersSection = document.querySelector('#club-members');
  const viewMembersSection = document.querySelector('#club-members-section');
  const eventPhotosSection = document.querySelector('#event-media');
  const eventChecklistSection = document.querySelector('#event-checklist-panel');
  const eventFeedbackSection = document.querySelector('#feedback');
  const eventSelect = document.querySelector('#event-photo-view-id');
  const checklistSelect = document.querySelector('#event-checklist-id');
  const feedbackSelect = document.querySelector('#feedback-event-id');
  const certificateSelect = document.querySelector('#event-certificate-id');
  const feedbackForm = document.querySelector('#feedback-form');

  if (clubsSection) {
    clubsSection.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const clubId = button.dataset.id;
      const action = button.dataset.action;
      if (action === 'join') {
        const result = await requestMembership(clubId, user.name, user.email);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to request membership.', 'error');
        }
      }
      if (action === 'leave') {
        const result = await leaveClub(clubId, user.email);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to leave club.', 'error');
        }
      }
      if (action === 'view-members') {
        const clubName = button.dataset.name || 'Selected Club';
        const result = await fetchClubMembers(clubId);
        if (result.success) {
          renderClubMembers(result.members, clubName);
          if (viewMembersSection) {
            viewMembersSection.scrollIntoView({ behavior: 'smooth' });
          }
        } else {
          showToast(result.message || 'Unable to load members.', 'error');
        }
      }
    });
  }

  if (proposeForm) {
    proposeForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = event.target['club-name'].value.trim();
      const description = event.target['club-description'].value.trim();
      if (!name || !description) {
        showToast('Please enter a club name and description.', 'error');
        return;
      }
      const result = await proposeClub(name, description);
      if (result.success) {
        showToast(result.message, 'success');
        event.target.reset();
      } else {
        showToast(result.message || 'Unable to submit proposal.', 'error');
      }
    });
  }

  if (myClubsTable) {
    myClubsTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const clubId = button.dataset.id;
      if (button.dataset.action === 'leave') {
        const result = await leaveClub(clubId, user.email);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to leave club.', 'error');
        }
      }
    });
  }

  if (eventsSection) {
    eventsSection.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const eventId = button.dataset.id;
      const action = button.dataset.action;
      if (action === 'register') {
        const result = await registerEvent(eventId);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to register event.', 'error');
        }
      }
      if (action === 'view-photos') {
        const result = await getEventPhotos(eventId);
        if (result.success) {
          renderEventPhotos(result.photos, button.dataset.title || 'Event');
          if (eventPhotosSection) {
            eventPhotosSection.scrollIntoView({ behavior: 'smooth' });
          }
        } else {
          showToast(result.message || 'Unable to load photos.', 'error');
        }
      }
      if (action === 'view-feedback') {
        const result = await getEventFeedback(eventId);
        if (result.success) {
          renderFeedbackList(result.feedback);
          if (eventFeedbackSection) {
            eventFeedbackSection.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
    });
  }

  if (coordinatorCertForm) {
    coordinatorCertForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const clubId = document.querySelector('#club-certificate-club')?.value;
      const memberEmail = document.querySelector('#certificate-member-email')?.value.trim();
      const role = document.querySelector('#certificate-role')?.value;
      const file = document.querySelector('#club-certificate-file')?.files[0];
      if (!clubId || !memberEmail || !role || !file) {
        showToast('Complete the certificate upload form.', 'error');
        return;
      }
      const result = await uploadClubCertificate(clubId, memberEmail, role, file);
      if (result.success) {
        showToast(result.message, 'success');
        coordinatorCertForm.reset();
      } else {
        showToast(result.message || 'Unable to upload certificate.', 'error');
      }
    });
  }

  if (eventPhotoForm) {
    eventPhotoForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const eventId = document.querySelector('#event-photo-id')?.value;
      const file = document.querySelector('#event-photo-file')?.files[0];
      if (!eventId || !file) {
        showToast('Complete the event photo upload form.', 'error');
        return;
      }
      const result = await uploadEventPhoto(eventId, file);
      if (result.success) {
        showToast(result.message, 'success');
        eventPhotoForm.reset();
      } else {
        showToast(result.message || 'Unable to upload event photo.', 'error');
      }
    });
  }

  if (coordinatorEventForm) {
    coordinatorEventForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const clubId = document.querySelector('#event-club-select')?.value;
      const title = document.querySelector('#event-title')?.value.trim();
      const description = document.querySelector('#event-description')?.value.trim();
      const place = document.querySelector('#event-place')?.value.trim();
      const date = document.querySelector('#event-date')?.value;
      const time = document.querySelector('#event-time')?.value;
      const budget = document.querySelector('#event-budget')?.value.trim();
      const requirements = document.querySelector('#event-requirements')?.value.trim();
      if (!clubId || !title || !description || !place || !date || !time || !budget) {
        showToast('Complete all event proposal fields.', 'error');
        return;
      }
      const result = await createEvent({ clubId, title, description, date, time, place, budget, requirements });
      if (result.success) {
        showToast(result.message, 'success');
        coordinatorEventForm.reset();
        await loadStudentDashboard(user);
      } else {
        showToast(result.message || 'Unable to propose event.', 'error');
      }
    });
  }

  if (eventCertForm) {
    eventCertForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const eventId = document.querySelector('#event-certificate-id')?.value;
      const participantEmail = document.querySelector('#event-certificate-participant-email')?.value.trim();
      const file = document.querySelector('#event-certificate-file')?.files[0];
      if (!eventId || !participantEmail || !file) {
        showToast('Complete the event certificate upload form.', 'error');
        return;
      }
      const result = await uploadEventCertificate(eventId, participantEmail, file);
      if (result.success) {
        showToast(result.message, 'success');
        eventCertForm.reset();
      } else {
        showToast(result.message || 'Unable to upload event certificate.', 'error');
      }
    });
  }

  if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const eventId = document.querySelector('#feedback-event-id')?.value;
      const rating = Number(document.querySelector('#feedback-rating')?.value);
      const feedbackText = document.querySelector('#feedback-text')?.value.trim();
      if (!eventId || !rating || !feedbackText) {
        showToast('Complete the feedback form.', 'error');
        return;
      }
      const result = await submitEventFeedback(eventId, rating, feedbackText);
      if (result.success) {
        showToast(result.message, 'success');
        feedbackForm.reset();
      } else {
        showToast(result.message || 'Unable to submit feedback.', 'error');
      }
    });
  }

  const coordinatorCheckboxArea = document.querySelector('#event-checklist-items');
  if (coordinatorCheckboxArea) {
    coordinatorCheckboxArea.addEventListener('change', async (event) => {
      const checkbox = event.target.closest('input[type="checkbox"]');
      if (!checkbox) return;
      const sectionIndex = Number(checkbox.dataset.section);
      const itemIndex = Number(checkbox.dataset.item);
      const completed = checkbox.checked;
      const eventId = checklistSelect?.value;
      if (!eventId) return;
      const result = await updateChecklistItem(eventId, sectionIndex, itemIndex, completed);
      if (!result.success) {
        showToast(result.message || 'Unable to update checklist item.', 'error');
      }
    });
  }

  const checklistInitButton = document.querySelector('#initialize-checklist');
  if (checklistInitButton) {
    checklistInitButton.addEventListener('click', async () => {
      const eventId = checklistSelect?.value;
      if (!eventId) {
        showToast('Select an event before initializing checklist.', 'error');
        return;
      }
      const result = await initializeChecklist(eventId);
      if (result.success) {
        renderEventChecklist(result.checklist, document.querySelector('#event-checklist-select option:checked')?.textContent || 'Event');
        showToast(result.message, 'success');
      } else {
        showToast(result.message || 'Unable to initialize checklist.', 'error');
      }
    });
  }

  const eventChecklistSelect = checklistSelect;
  if (eventChecklistSelect) {
    eventChecklistSelect.addEventListener('change', async () => {
      const eventId = eventChecklistSelect.value;
      if (!eventId) return;
      const result = await getEventChecklist(eventId);
      if (result.success) {
        renderEventChecklist(result.checklist, eventChecklistSelect.options[eventChecklistSelect.selectedIndex].text);
      }
    });
  }

  if (eventSelect) {
    eventSelect.addEventListener('change', async () => {
      const eventId = eventSelect.value;
      if (!eventId) return;
      const result = await getEventPhotos(eventId);
      if (result.success) {
        renderEventPhotos(result.photos, eventSelect.options[eventSelect.selectedIndex].text);
      }
    });
  }

  if (feedbackSelect) {
    feedbackSelect.addEventListener('change', async () => {
      const eventId = feedbackSelect.value;
      if (!eventId) return;
      const result = await getEventFeedback(eventId);
      if (result.success) {
        renderFeedbackList(result.feedback);
      }
    });
  }

  const coordinatorPanel = document.querySelector('#coordinator-panel');
  if (coordinatorPanel) {
    coordinatorPanel.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const clubId = button.dataset.clubId;
      const memberEmail = button.dataset.email;
      const action = button.dataset.action;

      if (action === 'approve-request') {
        const select = event.target.closest('tr')?.querySelector('.member-role-select');
        const role = select ? select.value : 'member';
        const result = await approveMember(clubId, memberEmail, role);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to approve member.', 'error');
        }
      }

      if (action === 'promote-coordinator') {
        const result = await changeCoordinator(clubId, memberEmail);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to change coordinator.', 'error');
        }
      }

      if (action === 'change-role') {
        const newRole = prompt('Enter new role (member, core member, pr member, event manager):', 'member');
        if (!newRole) return;
        const result = await updateMemberRole(clubId, memberEmail, newRole);
        if (result.success) {
          showToast(result.message, 'success');
          await loadStudentDashboard(user);
        } else {
          showToast(result.message || 'Unable to update member role.', 'error');
        }
      }
    });
  }
}

async function loadStudentDashboard(user) {
  const clubs = await refreshClubs();
  const events = await refreshEvents();
  renderStudentClubs(clubs, user.email);
  renderStudentEvents(events, user.id);
  renderCoordinatorPanel(clubs, user.email);
  populateClubCertificateOptions(clubs);
  populateCoordinatorClubOptions(clubs, user.email);
  populateEventUploadOptions(events);
  populateClubMembersSection(clubs);
  populateEventMediaOptions(events);
  populateFeedbackEventOptions(events, user.id);
  populateChecklistOptions(events, clubs, user);
}

function populateClubMembersSection(clubs) {
  const membersSection = document.querySelector('#club-members-section');
  if (!membersSection) return;
  membersSection.innerHTML = '<p>Select a club and click "View Members" to see member details.</p>';
}

function populateEventMediaOptions(events) {
  const photoSelect = document.querySelector('#event-photo-view-id');
  if (!photoSelect) return;
  photoSelect.innerHTML = '<option value="">Select event</option>';
  events.forEach((event) => {
    const option = document.createElement('option');
    option.value = event.id;
    option.textContent = `${event.title} (${event.date})`;
    photoSelect.appendChild(option);
  });
}

function populateFeedbackEventOptions(events, userId) {
  const feedbackSelect = document.querySelector('#feedback-event-id');
  if (!feedbackSelect) return;
  feedbackSelect.innerHTML = '<option value="">Select registered event</option>';
  events
    .filter((event) => event.participants.includes(userId))
    .forEach((event) => {
      const option = document.createElement('option');
      option.value = event.id;
      option.textContent = `${event.title} (${event.date})`;
      feedbackSelect.appendChild(option);
    });
}

function populateChecklistOptions(events, clubs, user) {
  const checklistPanel = document.querySelector('#event-checklist-panel');
  const checklistSelect = document.querySelector('#event-checklist-id');
  const checklistTitle = document.querySelector('#event-checklist-title');
  if (!checklistSelect || !checklistPanel || !checklistTitle) return;
  checklistSelect.innerHTML = '<option value="">Select event</option>';
  const allowedEvents = events.filter((event) => {
    const club = clubs.find((item) => item.id === event.clubId);
    return (
      club?.coordinatorEmail?.toLowerCase() === user.email.toLowerCase() ||
      user.role?.toLowerCase() === 'admin'
    );
  });
  if (allowedEvents.length === 0) {
    checklistPanel.style.display = 'none';
    checklistTitle.textContent = 'No checklist access available for your role.';
    return;
  }
  checklistPanel.style.display = 'block';
  allowedEvents.forEach((event) => {
    const option = document.createElement('option');
    option.value = event.id;
    option.textContent = `${event.title} (${event.date})`;
    checklistSelect.appendChild(option);
  });
  checklistTitle.textContent = 'Choose an event to load the coordinator checklist.';
}

function populateClubCertificateOptions(clubs) {
  const clubSelect = document.querySelector('#club-certificate-club');
  if (!clubSelect) return;
  clubSelect.innerHTML = '<option value="">Select club</option>';
  clubs.forEach((club) => {
    const option = document.createElement('option');
    option.value = club.id;
    option.textContent = club.name;
    clubSelect.appendChild(option);
  });
}

function populateEventUploadOptions(events) {
  const photoSelect = document.querySelector('#event-photo-id');
  const certificateSelect = document.querySelector('#event-certificate-id');
  if (photoSelect) {
    photoSelect.innerHTML = '<option value="">Select event</option>';
    events.forEach((event) => {
      const option = document.createElement('option');
      option.value = event.id;
      option.textContent = `${event.title} (${event.date})`;
      photoSelect.appendChild(option);
    });
  }
  if (certificateSelect) {
    certificateSelect.innerHTML = '<option value="">Select event</option>';
    events.forEach((event) => {
      const option = document.createElement('option');
      option.value = event.id;
      option.textContent = `${event.title} (${event.date})`;
      certificateSelect.appendChild(option);
    });
  }
}

function populateCoordinatorClubOptions(clubs, userEmail) {
  const clubSelect = document.querySelector('#event-club-select');
  if (!clubSelect) return;
  clubSelect.innerHTML = '<option value="">Select club</option>';
  const coordinatorClubs = clubs.filter((club) => club.coordinatorEmail?.toLowerCase() === userEmail.toLowerCase());
  coordinatorClubs.forEach((club) => {
    const option = document.createElement('option');
    option.value = club.id;
    option.textContent = club.name;
    clubSelect.appendChild(option);
  });
}

function renderAdminClubTable(clubs) {
  const adminClubTable = document.querySelector('#admin-clubs-list');
  if (!adminClubTable) return;
  adminClubTable.innerHTML = '';
  clubs
    .filter((club) => club.status === 'approved')
    .forEach((club) => {
      const row = document.createElement('tr');
      const adminEmail = club.adminEmail || 'Director';
      row.innerHTML = `
        <td>${club.name}</td>
        <td>${club.description}</td>
        <td>${club.members.length}</td>
        <td>${adminEmail}</td>
        <td>
          <button class="btn btn-secondary" data-action="edit" data-id="${club.id}" data-name="${club.name}" data-description="${club.description}">Edit</button>
          <button class="btn btn-primary" data-action="delete" data-id="${club.id}">Delete</button>
        </td>
      `;
      adminClubTable.appendChild(row);
    });
}

function renderClubProposals(clubs) {
  const proposalTable = document.querySelector('#club-proposals-list');
  if (!proposalTable) return;
  proposalTable.innerHTML = '';
  clubs
    .filter((club) => club.status === 'pending')
    .forEach((club) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${club.name}</td>
        <td>${club.description}</td>
        <td>${club.proposedByName || 'Unknown'}</td>
        <td>${club.proposedByEmail || 'Unknown'}</td>
        <td>
          <button class="btn btn-primary" data-action="approve-proposal" data-id="${club.id}">Approve</button>
        </td>
      `;
      proposalTable.appendChild(row);
    });
}

function renderMembershipRequests(clubs) {
  const requestTable = document.querySelector('#membership-requests-list');
  if (!requestTable) return;
  requestTable.innerHTML = '';
  clubs
    .filter((club) => club.status === 'approved')
    .forEach((club) => {
      const requests = club.membershipRequests || [];
      requests.forEach((request) => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${club.name}</td>
          <td>${request.studentName}</td>
          <td>${request.studentEmail}</td>
          <td>
            <button class="btn btn-primary" data-action="approve-member" data-id="${club.id}" data-email="${request.studentEmail}">Approve</button>
          </td>
        `;
        requestTable.appendChild(row);
      });
    });
}

function renderAdminEventTable(events) {
  const adminEventTable = document.querySelector('#admin-events-list');
  if (!adminEventTable) return;
  adminEventTable.innerHTML = '';
  events.forEach((event) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${event.title}</td>
      <td>
        ${event.description}
        ${event.requirements ? `<div><strong>Req:</strong> ${event.requirements}</div>` : ''}
      </td>
      <td>${event.date}</td>
      <td>${event.participants.length}</td>
      <td>
        <button class="btn btn-secondary" data-action="edit" data-id="${event.id}" data-title="${event.title}" data-description="${event.description}" data-date="${event.date}">Edit</button>
        <button class="btn btn-primary" data-action="delete" data-id="${event.id}">Delete</button>
      </td>
    `;
    adminEventTable.appendChild(row);
  });
}

function renderEventProposals(events) {
  const eventProposalTable = document.querySelector('#event-proposals-list');
  if (!eventProposalTable) return;
  eventProposalTable.innerHTML = '';
  events
    .filter((event) => event.status === 'pending')
    .forEach((event) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${event.title}</td>
        <td>${event.description}</td>
        <td>${event.requirements || 'None'}</td>
        <td>${event.budget || 'Not specified'}</td>
        <td>${event.clubName || event.clubId}</td>
        <td>${event.proposedByName || event.proposedBy}</td>
        <td>
          <button class="btn btn-primary" data-action="approve-event" data-id="${event.id}">Approve</button>
        </td>
      `;
      eventProposalTable.appendChild(row);
    });
}

async function populateClubSelect(clubs) {
  const clubSelect = document.querySelector('#event-club');
  if (!clubSelect) return;
  clubSelect.innerHTML = '';
  clubs.forEach((club) => {
    const option = document.createElement('option');
    option.value = club.id;
    option.textContent = club.name;
    clubSelect.appendChild(option);
  });
}

async function bindAdminActions(user) {
  const clubForm = document.querySelector('#club-form');
  const eventForm = document.querySelector('#event-form');
  const clubTable = document.querySelector('#admin-clubs-list');
  const eventTable = document.querySelector('#admin-events-list');

  if (clubForm) {
    clubForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = event.target['club-name'].value.trim();
      const description = event.target['club-description'].value.trim();
      if (!name || !description) {
        showToast('Complete club form fields.', 'error');
        return;
      }
      const result = await createClub({ name, description });
      if (result.success) {
        showToast(result.message, 'success');
        event.target.reset();
        await loadAdminDashboard(user);
      } else {
        showToast(result.message || 'Unable to create club.', 'error');
      }
    });
  }

  if (eventForm) {
    eventForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const clubId = event.target['event-club'].value;
      const title = event.target['event-title'].value.trim();
      const description = event.target['event-description'].value.trim();
      const date = event.target['event-date'].value;
      if (!clubId || !title || !description || !date) {
        showToast('Complete event form fields.', 'error');
        return;
      }
      const result = await createEvent({ clubId, title, description, date });
      if (result.success) {
        showToast(result.message, 'success');
        event.target.reset();
        await loadAdminDashboard(user);
      } else {
        showToast(result.message || 'Unable to create event.', 'error');
      }
    });
  }

  if (clubTable) {
    clubTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const clubId = button.dataset.id;
      const action = button.dataset.action;
      if (action === 'edit') {
        const name = button.dataset.name;
        const description = button.dataset.description;
        const newName = prompt('Club name:', name);
        const newDescription = prompt('Club description:', description);
        if (!newName || !newDescription) return;
        const result = await updateClub(clubId, { name: newName, description: newDescription });
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to update club.', 'error');
        }
      }
      if (action === 'delete') {
        const result = await deleteClub(clubId);
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to delete club.', 'error');
        }
      }
    });
  }

  const proposalTable = document.querySelector('#club-proposals-list');
  if (proposalTable) {
    proposalTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const clubId = button.dataset.id;
      if (button.dataset.action === 'approve-proposal') {
        const result = await approveClub(clubId);
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to approve proposal.', 'error');
        }
      }
    });
  }

  const eventProposalTable = document.querySelector('#event-proposals-list');
  if (eventProposalTable) {
    eventProposalTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.action === 'approve-event') {
        const result = await approveEventProposal(button.dataset.id);
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to approve event proposal.', 'error');
        }
      }
    });
  }

  const membershipTable = document.querySelector('#membership-requests-list');
  if (membershipTable) {
    membershipTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.action === 'approve-member') {
        const result = await approveMember(button.dataset.id, button.dataset.email);
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to approve member.', 'error');
        }
      }
    });
  }

  if (eventTable) {
    eventTable.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const eventId = button.dataset.id;
      const action = button.dataset.action;
      if (action === 'edit') {
        const title = button.dataset.title;
        const description = button.dataset.description;
        const date = button.dataset.date;
        const newTitle = prompt('Event title:', title);
        const newDescription = prompt('Event description:', description);
        const newDate = prompt('Event date:', date);
        if (!newTitle || !newDescription || !newDate) return;
        const result = await updateEvent(eventId, { title: newTitle, description: newDescription, date: newDate });
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to update event.', 'error');
        }
      }
      if (action === 'delete') {
        const result = await deleteEvent(eventId);
        if (result.success) {
          showToast(result.message, 'success');
          await loadAdminDashboard(user);
        } else {
          showToast(result.message || 'Unable to delete event.', 'error');
        }
      }
    });
  }
}

async function loadAdminDashboard(user) {
  const clubs = await refreshClubs();
  const events = await refreshEvents();
  renderClubProposals(clubs);
  renderEventProposals(events);
  renderAdminClubTable(clubs);
  renderMembershipRequests(clubs);
  renderAdminEventTable(events.filter((event) => event.status === 'approved'));
  await populateClubSelect(clubs);
}

async function initDashboard() {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = '/login';
    return;
  }

  const pageTitle = document.querySelector('#page-title');
  if (pageTitle) {
    pageTitle.textContent = `Welcome, ${user.name}`;
  }

  const roleName = document.querySelector('#role-name');
  if (roleName) {
    roleName.textContent = user.role === 'admin' ? 'Administrator' : 'Student Member';
  }

  const logoutButton = document.querySelector('#logout-button');
  if (logoutButton) {
    logoutButton.addEventListener('click', handleLogout);
  }

  if (window.location.pathname.includes('student-dashboard')) {
    await loadStudentDashboard(user);
    await bindStudentActions(user);
  }

  if (window.location.pathname.includes('admin-dashboard')) {
    await loadAdminDashboard(user);
    await bindAdminActions(user);
  }
}

initDashboard();
