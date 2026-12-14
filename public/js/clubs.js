async function fetchClubs() {
  const response = await fetch('/api/clubs');
  return response.json();
}

async function createClub(data) {
  const response = await fetch('/api/clubs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

async function updateClub(id, data) {
  const response = await fetch(`/api/clubs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

async function deleteClub(id) {
  const response = await fetch(`/api/clubs/${id}`, { method: 'DELETE' });
  return response.json();
}

async function requestMembership(id, studentName, studentEmail) {
  const response = await fetch(`/api/clubs/request/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentName, studentEmail }),
  });
  return response.json();
}

async function approveClub(id) {
  const response = await fetch(`/api/clubs/approve/${id}`, { method: 'POST' });
  return response.json();
}

async function fetchClubProposals() {
  const response = await fetch('/api/clubs/proposals');
  return response.json();
}

async function fetchClubRequests(id) {
  const response = await fetch(`/api/clubs/${id}/requests`);
  return response.json();
}

async function approveMember(clubId, studentEmail, role = 'member') {
  const response = await fetch(`/api/clubs/${clubId}/approve-member`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentEmail, role }),
  });
  return response.json();
}

async function leaveClub(id, studentEmail) {
  const response = await fetch(`/api/clubs/leave/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentEmail }),
  });
  return response.json();
}

async function proposeClub(name, description) {
  const response = await fetch('/api/clubs/propose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });
  return response.json();
}

async function changeCoordinator(clubId, newCoordinatorEmail) {
  const response = await fetch(`/api/clubs/${clubId}/change-coordinator`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newCoordinatorEmail }),
  });
  return response.json();
}

async function updateMemberRole(clubId, memberEmail, role) {
  const response = await fetch(`/api/clubs/${clubId}/update-member-role`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberEmail, role }),
  });
  return response.json();
}

async function uploadClubCertificate(clubId, memberEmail, role, file) {
  const formData = new FormData();
  formData.append('memberEmail', memberEmail);
  formData.append('role', role);
  formData.append('certificate', file);

  const response = await fetch(`/api/clubs/${clubId}/upload-certificate`, {
    method: 'POST',
    body: formData,
  });
  return response.json();
}

async function fetchClubMembers(clubId) {
  const response = await fetch(`/api/clubs/${clubId}/members`);
  return response.json();
}

export {
  fetchClubs,
  createClub,
  updateClub,
  deleteClub,
  requestMembership,
  approveClub,
  fetchClubProposals,
  fetchClubRequests,
  approveMember,
  leaveClub,
  proposeClub,
  changeCoordinator,
  updateMemberRole,
  fetchClubMembers,
  uploadClubCertificate,
};
