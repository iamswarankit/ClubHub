const path = require('path');
const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

function isCollegeEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@iiitr\.ac\.in$/.test(String(email).toLowerCase().trim());
}

function normalizeClubData(club) {
  club.members = club.members || [];
  club.membershipRequests = club.membershipRequests || [];
  club.coordinatorEmail = club.coordinatorEmail || null;
  club.coordinatorName = club.coordinatorName || null;
  club.status = club.status || 'approved';
  return club;
}

async function getClubs(req, res, next) {
  try {
    const clubs = (await readJSON('clubs.json')).map(normalizeClubData);
    if (req.session && req.session.user && req.session.user.role === 'admin') {
      return res.json({ success: true, clubs });
    }
    const approvedClubs = clubs.filter((club) => club.status === 'approved');
    res.json({ success: true, clubs: approvedClubs });
  } catch (error) {
    next(error);
  }
}

async function proposeClub(req, res, next) {
  try {
    // Allow both authenticated students and external proposals
    let proposerName, proposerEmail;
    
    if (req.session && req.session.user) {
      // Authenticated student
      proposerName = req.session.user.name;
      proposerEmail = req.session.user.email;
    } else {
      // External proposal
      const { proposerName: name, proposerEmail: email } = req.body;
      if (!name || !email) {
        return res.status(400).json({ success: false, message: 'Proposer name and email are required.' });
      }
      proposerName = name;
      proposerEmail = email;
    }

    const { name, description } = req.body;
    if (!name || !description) {
      return res.status(400).json({ success: false, message: 'Club name and description are required.' });
    }

    if (!isCollegeEmail(proposerEmail)) {
      return res.status(400).json({ success: false, message: 'Email must be a college address (@iiitr.ac.in).' });
    }

    const clubs = await readJSON('clubs.json');
    const existing = clubs.find(
      (club) => club.name.toLowerCase() === name.toLowerCase() && club.status === 'pending'
    );
    if (existing) {
      return res.status(409).json({ success: false, message: 'A similar club proposal already exists.' });
    }

    const club = {
      id: generateId(),
      name: name.trim(),
      description: description.trim(),
      status: 'pending',
      proposedByName: proposerName.trim(),
      proposedByEmail: proposerEmail.toLowerCase().trim(),
      coordinatorEmail: null,
      coordinatorName: null,
      members: [],
      membershipRequests: [],
    };
    clubs.push(club);
    await writeJSON('clubs.json', clubs);

    res.status(201).json({ success: true, message: 'Club proposal submitted successfully.', club });
  } catch (error) {
    next(error);
  }
}

async function approveClub(req, res, next) {
  try {
    const { id } = req.params;
    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }
    if (club.status === 'approved') {
      return res.status(400).json({ success: false, message: 'Club is already approved.' });
    }

    club.status = 'approved';
    club.coordinatorEmail = club.proposedByEmail;
    club.coordinatorName = club.proposedByName;
    
    // Add proposer as a core member of the club
    club.members.push({
      id: generateId(),
      email: club.proposedByEmail,
      name: club.proposedByName,
      role: 'core member',
      joinedAt: new Date().toISOString(),
    });

    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Club approved successfully.', club });
  } catch (error) {
    next(error);
  }
}

async function getClubProposals(req, res, next) {
  try {
    const clubs = (await readJSON('clubs.json')).map(normalizeClubData);
    const proposals = clubs.filter((club) => club.status === 'pending');
    res.json({ success: true, proposals });
  } catch (error) {
    next(error);
  }
}

async function requestMembership(req, res, next) {
  try {
    const { id } = req.params;
    const { studentName, studentEmail } = req.body;
    if (!studentName || !studentEmail) {
      return res.status(400).json({ success: false, message: 'Student name and email are required.' });
    }
    if (!isCollegeEmail(studentEmail)) {
      return res.status(400).json({ success: false, message: 'Student email must be a college address.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club || club.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Approved club not found.' });
    }

    club.membershipRequests = club.membershipRequests || [];
    const alreadyRequested = club.membershipRequests.some(
      (request) => request.studentEmail.toLowerCase() === studentEmail.toLowerCase()
    );
    const alreadyMember = club.members.some((member) => {
      if (typeof member === 'string') {
        return member.toLowerCase() === studentEmail.toLowerCase();
      }
      return member.email.toLowerCase() === studentEmail.toLowerCase();
    });

    if (alreadyRequested || alreadyMember) {
      return res.status(409).json({ success: false, message: 'Membership request already exists or student is already a member.' });
    }

    club.membershipRequests.push({
      id: generateId(),
      studentName: studentName.trim(),
      studentEmail: studentEmail.toLowerCase().trim(),
      status: 'pending',
    });
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Membership request submitted.', club });
  } catch (error) {
    next(error);
  }
}

async function getClubRequests(req, res, next) {
  try {
    const { id } = req.params;
    const currentUser = req.session?.user;
    const clubs = (await readJSON('clubs.json')).map(normalizeClubData);
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }
    if (club.coordinatorEmail !== currentUser?.email) {
      return res.status(403).json({ success: false, message: 'Only the coordinator can view membership requests.' });
    }
    res.json({ success: true, requests: club.membershipRequests });
  } catch (error) {
    next(error);
  }
}

async function approveMembership(req, res, next) {
  try {
    const { id } = req.params;
    const { studentEmail, role } = req.body;
    const currentUser = req.session?.user;
    if (!studentEmail) {
      return res.status(400).json({ success: false, message: 'Student email is required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club || club.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }
    if (club.coordinatorEmail !== currentUser?.email) {
      return res.status(403).json({ success: false, message: 'Only the coordinator can approve membership requests.' });
    }

    club.membershipRequests = club.membershipRequests || [];
    const requestIndex = club.membershipRequests.findIndex(
      (request) => request.studentEmail.toLowerCase() === studentEmail.toLowerCase()
    );
    if (requestIndex === -1) {
      return res.status(404).json({ success: false, message: 'Membership request not found.' });
    }

    const request = club.membershipRequests.splice(requestIndex, 1)[0];
    club.members = club.members || [];
    club.members.push({
      id: generateId(),
      name: request.studentName,
      email: request.studentEmail,
      role: role || 'member',
      joinedAt: new Date().toISOString(),
    });
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Membership approved.', member: club.members[club.members.length - 1] });
  } catch (error) {
    next(error);
  }
}

async function updateClub(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name || !description) {
      return res.status(400).json({ success: false, message: 'Club name and description are required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    club.name = name.trim();
    club.description = description.trim();
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Club updated successfully.', club });
  } catch (error) {
    next(error);
  }
}

async function deleteClub(req, res, next) {
  try {
    const { id } = req.params;
    const clubs = await readJSON('clubs.json');
    const index = clubs.findIndex((item) => item.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }
    clubs.splice(index, 1);
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Club deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

async function leaveClub(req, res, next) {
  try {
    const { id } = req.params;
    const { studentEmail } = req.body;
    if (!studentEmail) {
      return res.status(400).json({ success: false, message: 'Student email is required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    club.members = club.members.filter((member) => {
      if (typeof member === 'string') {
        return member.toLowerCase() !== studentEmail.toLowerCase();
      }
      return member.email.toLowerCase() !== studentEmail.toLowerCase();
    });
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Left the club successfully.', club });
  } catch (error) {
    next(error);
  }
}

async function changeCoordinator(req, res, next) {
  try {
    const { id } = req.params;
    const { newCoordinatorEmail } = req.body;
    const currentUser = req.session?.user;

    if (!newCoordinatorEmail) {
      return res.status(400).json({ success: false, message: 'New coordinator email is required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    // Only current coordinator can change the coordinator
    if (club.coordinatorEmail !== currentUser?.email) {
      return res.status(403).json({ success: false, message: 'Only the current coordinator can change the coordinator.' });
    }

    // Find the new coordinator in club members
    const newCoordinator = club.members?.find(
      (member) => member.email.toLowerCase() === newCoordinatorEmail.toLowerCase()
    );
    if (!newCoordinator) {
      return res.status(400).json({ success: false, message: 'New coordinator must be a club member.' });
    }

    club.coordinatorEmail = newCoordinator.email;
    club.coordinatorName = newCoordinator.name;
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Coordinator changed successfully.', club });
  } catch (error) {
    next(error);
  }
}

async function updateMemberRole(req, res, next) {
  try {
    const { id } = req.params;
    const { memberEmail, role } = req.body;
    const currentUser = req.session?.user;

    if (!memberEmail || !role) {
      return res.status(400).json({ success: false, message: 'Member email and role are required.' });
    }

    const validRoles = ['member', 'core member', 'pr member', 'event manager'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
      });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    // Only coordinator can update member roles
    if (club.coordinatorEmail !== currentUser?.email) {
      return res.status(403).json({ success: false, message: 'Only the coordinator can update member roles.' });
    }

    const member = club.members?.find(
      (m) => m.email.toLowerCase() === memberEmail.toLowerCase()
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    member.role = role;
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Member role updated successfully.', member });
  } catch (error) {
    next(error);
  }
}

async function uploadClubCertificate(req, res, next) {
  try {
    const { id } = req.params;
    const { memberEmail, role } = req.body;
    const currentUser = req.session?.user;

    if (!memberEmail || !role) {
      return res.status(400).json({ success: false, message: 'Member email and role are required.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Certificate file is required.' });
    }

    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club || club.status !== 'approved') {
      return res.status(404).json({ success: false, message: 'Club not found or not approved.' });
    }
    if (club.coordinatorEmail !== currentUser?.email && currentUser?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the club coordinator or admin can upload certificates.' });
    }

    const member = (club.members || []).find(
      (m) => m.email.toLowerCase() === memberEmail.toLowerCase()
    );
    if (!member) {
      return res.status(404).json({ success: false, message: 'Club member not found.' });
    }

    club.certificates = club.certificates || [];
    const certificate = {
      id: generateId(),
      memberEmail: member.email,
      memberName: member.name,
      role,
      fileName: req.file.filename,
      filePath: req.file.path,
      downloadUrl: `/api/clubs/certificate/${this.id || ''}/download`,
      uploadedBy: currentUser.email,
      uploadedAt: new Date().toISOString(),
    };
    certificate.downloadUrl = `/api/clubs/certificate/${certificate.id}/download`;
    club.certificates.push(certificate);
    await writeJSON('clubs.json', clubs);

    res.json({ success: true, message: 'Club certificate uploaded successfully.', certificate });
  } catch (error) {
    next(error);
  }
}

async function getClubMembers(req, res, next) {
  try {
    const { id } = req.params;
    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    res.json({ success: true, members: club.members || [], coordinator: club.coordinatorEmail });
  } catch (error) {
    next(error);
  }
}

async function getClubCertificates(req, res, next) {
  try {
    const { id } = req.params;
    const currentUser = req.session?.user;
    const clubs = await readJSON('clubs.json');
    const club = clubs.find((item) => item.id === id);
    if (!club) {
      return res.status(404).json({ success: false, message: 'Club not found.' });
    }

    // Return certificates visible to current user
    const certificates = (club.certificates || []).filter((cert) => {
      if (currentUser?.role === 'admin') return true;
      if (cert.memberEmail.toLowerCase() === currentUser?.email.toLowerCase()) return true;
      if (club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase()) return true;
      return false;
    });

    res.json({ success: true, certificates });
  } catch (error) {
    next(error);
  }
}

async function downloadClubCertificate(req, res, next) {
  try {
    const { certificateId } = req.params;
    const currentUser = req.session?.user;
    const clubs = await readJSON('clubs.json');

    let certificate = null;
    let club = null;

    // Find certificate and club
    for (const c of clubs) {
      const cert = (c.certificates || []).find((item) => item.id === certificateId);
      if (cert) {
        certificate = cert;
        club = c;
        break;
      }
    }

    if (!certificate || !club) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }

    // Check access: only the member, coordinator, or admin can download
    const canAccess =
      currentUser?.role === 'admin' ||
      certificate.memberEmail.toLowerCase() === currentUser?.email.toLowerCase() ||
      club.coordinatorEmail?.toLowerCase() === currentUser?.email.toLowerCase();

    if (!canAccess) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.download(certificate.filePath);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getClubs,
  proposeClub,
  getClubProposals,
  approveClub,
  requestMembership,
  getClubRequests,
  approveMembership,
  uploadClubCertificate,
  getClubCertificates,
  downloadClubCertificate,
  changeCoordinator,
  updateMemberRole,
  getClubMembers,
  updateClub,
  deleteClub,
  leaveClub,
};
