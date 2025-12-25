const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const villageController = require('../controllers/villageController');

// All routes require authentication
router.use(protect);

// Village routes
router.get('/stats', villageController.getVillageStats);
router.get('/rating', villageController.getVillageRating);
router.get('/leaderboard', villageController.getLeaderboard);
router.get('/residents', villageController.getVillageResidents);
router.get('/performance', villageController.getSarpanchPerformance);
router.get('/analytics', villageController.getVillageAnalytics);

module.exports = router;