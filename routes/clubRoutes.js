const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const {
  getClubs,
  updateClub,
  deleteClub,
  proposeClub,
  getClubProposals,
  approveClub,
  requestMembership,
  getClubRequests,
  approveMembership,
  changeCoordinator,
  updateMemberRole,
  getClubMembers,
  uploadClubCertificate,
  getClubCertificates,
  downloadClubCertificate,
  leaveClub,
} = require('../controllers/clubController');

function createUpload(folder, allowedMimeTypes) {
  return multer({
    storage: multer.diskStorage({
      destination(req, file, cb) {
        const uploadPath = path.join(__dirname, '..', 'uploads', 'private', folder);
        fs.mkdirSync(uploadPath, { recursive: true });
        cb(null, uploadPath);
      },
      filename(req, file, cb) {
        const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        cb(null, safeName);
      },
    }),
    fileFilter(req, file, cb) {
      if (allowedMimeTypes && !allowedMimeTypes.includes(file.mimetype)) {
        return cb(new Error('Invalid file type.'));
      }
      cb(null, true);
    },
  });
}

const clubCertificateUpload = createUpload('club/certificates', ['application/pdf']);

router.get('/', getClubs);
router.post('/propose', requireAuth, proposeClub);
router.get('/proposals', requireAuth, requireAdmin, getClubProposals);
router.post('/approve/:id', requireAuth, requireAdmin, approveClub);
router.post('/request/:id', requireAuth, requestMembership);
router.get('/:id/requests', requireAuth, getClubRequests);
router.post('/:id/approve-member', requireAuth, approveMembership);
router.post('/:id/upload-certificate', requireAuth, clubCertificateUpload.single('certificate'), uploadClubCertificate);
router.get('/:id/certificates', requireAuth, getClubCertificates);
router.get('/certificate/:certificateId/download', requireAuth, downloadClubCertificate);
router.post('/:id/change-coordinator', requireAuth, changeCoordinator);
router.post('/:id/update-member-role', requireAuth, updateMemberRole);
router.get('/:id/members', requireAuth, getClubMembers);
router.put('/:id', requireAuth, requireAdmin, updateClub);
router.delete('/:id', requireAuth, requireAdmin, deleteClub);
router.post('/leave/:id', requireAuth, leaveClub);

module.exports = router;
