const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

// All routes require admin role
router.use(protect);
router.use(authorize('admin'));

// Dashboard stats
router.get('/dashboard', adminController.getDashboard);

// Village management
router.get('/villages', adminController.getAllVillages);
router.post('/villages', adminController.createVillage);
router.put('/villages/:id', adminController.updateVillage);
router.delete('/villages/:id', adminController.deleteVillage);

// User management
router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUser);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.post('/users/:id/change-role', adminController.changeUserRole);

// Complaint management
router.get('/complaints', adminController.getAllComplaints);
router.get('/complaints/:id', adminController.getComplaint);
router.put('/complaints/:id/status', adminController.updateComplaintStatus);

// Voting management
router.get('/votings', adminController.getAllVotings);
router.get('/votings/:id', adminController.getVoting);
router.post('/votings/:id/finalize', adminController.finalizeVoting);

// System settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

// Analytics
router.get('/analytics/daily', adminController.getDailyAnalytics);
router.get('/analytics/monthly', adminController.getMonthlyAnalytics);
router.get('/analytics/village/:villageId', adminController.getVillageAnalytics);

// Export data
router.get('/export/complaints', adminController.exportComplaints);
router.get('/export/votes', adminController.exportVotes);
router.get('/export/users', adminController.exportUsers);

module.exports = router;