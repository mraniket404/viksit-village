const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const votingController = require('../controllers/votingController');
const multer = require('multer');

// Configure multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'vote-' + uniqueSuffix + '.' + file.originalname.split('.').pop());
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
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

// Voting routes
router.get('/active', votingController.getActiveVotings);
router.get('/completed', votingController.getCompletedVotings);
router.get('/:id', votingController.getVotingDetails);
router.post('/:id/vote', upload.array('photos', 3), votingController.submitVote);
router.get('/:id/results', votingController.getVotingResults);
router.get('/:id/votes', votingController.getVotesList);

// For sarpanch only
router.post('/submit-work', votingController.submitCompletedWork);

module.exports = router;