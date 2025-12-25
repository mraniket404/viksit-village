const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const complaintController = require('../controllers/complaintController');
const multer = require('multer');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// All routes require authentication
router.use(protect);

// Complaint routes
router.post('/', upload.array('photos', 3), complaintController.submitComplaint);
router.get('/', complaintController.getVillageComplaints);
router.get('/:id', complaintController.getComplaintById);
router.post('/:id/support', complaintController.supportComplaint);
router.post('/:id/comment', complaintController.addComment);
router.get('/:id/comments', complaintController.getComments);

// For sarpanch only
router.put('/:id/assign', complaintController.assignComplaint);
router.put('/:id/status', complaintController.updateComplaintStatus);

module.exports = router;