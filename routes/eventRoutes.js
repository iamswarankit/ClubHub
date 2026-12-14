const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { getEvents, createEvent, updateEvent, deleteEvent, registerEvent, uploadEventPhoto, uploadEventCertificate, getEventPhotos, getEventCertificates, downloadEventCertificate, approveEventProposal } = require('../controllers/eventController');

function createUpload(folder, allowedMimeTypes) {
  return multer({
    storage: multer.diskStorage({
      destination(req, file, cb) {
        const uploadPath = path.join(__dirname, '..', 'public', 'uploads', folder);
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

const eventPhotoUpload = createUpload('event/photos', ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']);
const eventCertificateUpload = createUpload('event/certificates', ['application/pdf']);

router.get('/', requireAuth, getEvents);
router.post('/', requireAuth, createEvent);
router.post('/approve/:id', requireAuth, requireAdmin, approveEventProposal);
router.put('/:id', requireAuth, requireAdmin, updateEvent);
router.delete('/:id', requireAuth, requireAdmin, deleteEvent);
router.post('/register/:id', requireAuth, registerEvent);
router.post('/:id/upload-photo', requireAuth, eventPhotoUpload.single('photo'), uploadEventPhoto);
router.post('/:id/upload-certificate', requireAuth, eventCertificateUpload.single('certificate'), uploadEventCertificate);
router.get('/:id/photos', requireAuth, getEventPhotos);
router.get('/:id/certificates', requireAuth, getEventCertificates);
router.get('/certificate/:certificateId/download', requireAuth, downloadEventCertificate);

module.exports = router;
