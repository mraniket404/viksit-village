const User = require('../models/User');
const Village = require('../models/Village');
const Complaint = require('../models/Complaint');
const Work = require('../models/Work');
const Vote = require('../models/Vote');

// Get admin dashboard stats
exports.getDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalVillages,
      totalComplaints,
      totalWorks,
      activeVotings,
      pendingComplaints,
      recentUsers,
      topVillages
    ] = await Promise.all([
      User.countDocuments(),
      Village.countDocuments(),
      Complaint.countDocuments(),
      Work.countDocuments(),
      Work.countDocuments({ status: 'voting_in_progress' }),
      Complaint.countDocuments({ status: 'pending' }),
      User.find().sort({ createdAt: -1 }).limit(5).select('name phone role village createdAt'),
      Village.find().sort({ rating: -1 }).limit(5).select('name code rating population')
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalVillages,
          totalComplaints,
          totalWorks,
          activeVotings,
          pendingComplaints,
          averageRating: await Village.aggregate([
            { $group: { _id: null, avgRating: { $avg: '$rating' } } }
          ]).then(result => result[0]?.avgRating || 0),
          totalVotes: await Vote.countDocuments()
        },
        recentUsers,
        topVillages,
        activity: await this.getRecentActivity()
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message
    });
  }
};

// Get all villages
exports.getAllVillages = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (search) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { code: { $regex: search, $options: 'i' } },
          { district: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const villages = await Village.find(query)
      .populate('sarpanch', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Village.countDocuments(query);

    res.status(200).json({
      success: true,
      data: villages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching villages',
      error: error.message
    });
  }
};

// Create new village
exports.createVillage = async (req, res) => {
  try {
    const { name, code, district, state, population } = req.body;

    // Check if village code already exists
    const existingVillage = await Village.findOne({ code });
    if (existingVillage) {
      return res.status(400).json({
        success: false,
        message: 'Village code already exists'
      });
    }

    const village = new Village({
      name,
      code,
      district,
      state,
      population,
      rating: 3.0
    });

    await village.save();

    res.status(201).json({
      success: true,
      message: 'Village created successfully',
      data: village
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating village',
      error: error.message
    });
  }
};

// Update village
exports.updateVillage = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, population, settings } = req.body;

    const village = await Village.findById(id);
    if (!village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }

    if (name) village.name = name;
    if (population) village.population = population;
    if (settings) {
      village.settings = { ...village.settings, ...settings };
    }

    await village.save();

    res.status(200).json({
      success: true,
      message: 'Village updated successfully',
      data: village
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating village',
      error: error.message
    });
  }
};

// Delete village
exports.deleteVillage = async (req, res) => {
  try {
    const { id } = req.params;

    const village = await Village.findById(id);
    if (!village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }

    // Check if village has users
    const userCount = await User.countDocuments({ village: id });
    if (userCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete village with ${userCount} users. Remove users first.`
      });
    }

    await Village.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Village deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting village',
      error: error.message
    });
  }
};

// Get all users
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, village, search } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (role) query.role = role;
    if (village) query.village = village;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-otp -__v')
      .populate('village', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

// Get user by ID
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-otp -__v')
      .populate('village', 'name code rating');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's votes
    const votes = await Vote.find({ user: user._id })
      .populate('work', 'title status')
      .select('voteType createdAt')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        votes
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message
    });
  }
};

// Update user
exports.updateUser = async (req, res) => {
  try {
    const { name, ward, address, isActive } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (name) user.name = name;
    if (ward) user.ward = ward;
    if (address) user.address = address;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message
    });
  }
};

// Delete user
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user has votes
    const voteCount = await Vote.countDocuments({ user: id });
    if (voteCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete user with ${voteCount} votes. Delete votes first.`
      });
    }

    await User.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
};

// Change user role
exports.changeUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['villager', 'sarpanch', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.role = role;
    await user.save();

    // If making someone sarpanch, update village
    if (role === 'sarpanch') {
      await Village.findByIdAndUpdate(user.village, {
        sarpanch: user._id
      });
    }

    res.status(200).json({
      success: true,
      message: `User role changed to ${role}`,
      data: user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error changing user role',
      error: error.message
    });
  }
};

// Get all complaints
exports.getAllComplaints = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category, village } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (village) query.village = village;

    const complaints = await Complaint.find(query)
      .populate('user', 'name phone ward')
      .populate('village', 'name code')
      .populate('assignedTo', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Complaint.countDocuments(query);

    res.status(200).json({
      success: true,
      data: complaints,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching complaints',
      error: error.message
    });
  }
};

// Get complaint by ID
exports.getComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('user', 'name phone ward')
      .populate('village', 'name code')
      .populate('assignedTo', 'name phone');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    res.status(200).json({
      success: true,
      data: complaint
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching complaint',
      error: error.message
    });
  }
};

// Update complaint status
exports.updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    complaint.status = status;
    await complaint.save();

    res.status(200).json({
      success: true,
      message: 'Complaint status updated',
      data: complaint
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating complaint status',
      error: error.message
    });
  }
};

// Get all votings
exports.getAllVotings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, village } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (status) query.status = status;
    if (village) query.village = village;

    const votings = await Work.find(query)
      .populate('complaint', 'title category')
      .populate('sarpanch', 'name phone')
      .populate('village', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Work.countDocuments(query);

    res.status(200).json({
      success: true,
      data: votings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching votings',
      error: error.message
    });
  }
};

// Get voting by ID
exports.getVoting = async (req, res) => {
  try {
    const voting = await Work.findById(req.params.id)
      .populate('complaint', 'title category')
      .populate('sarpanch', 'name phone')
      .populate('village', 'name code');

    if (!voting) {
      return res.status(404).json({
        success: false,
        message: 'Voting not found'
      });
    }

    res.status(200).json({
      success: true,
      data: voting
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching voting',
      error: error.message
    });
  }
};

// Finalize voting manually
exports.finalizeVoting = async (req, res) => {
  try {
    const { id } = req.params;
    const { result } = req.body;

    if (!result || !['approved', 'rejected'].includes(result)) {
      return res.status(400).json({
        success: false,
        message: 'Valid result (approved/rejected) is required'
      });
    }

    const votingController = require('./votingController');
    await votingController.finalizeVoting(id, result);

    res.status(200).json({
      success: true,
      message: `Voting ${result} successfully`
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error finalizing voting',
      error: error.message
    });
  }
};

// Get system settings
exports.getSettings = async (req, res) => {
  try {
    const settings = {
      voting: {
        duration: 7, // days
        minApprovalRate: 70, // percentage
        minVotesRequired: 50
      },
      notifications: {
        enablePush: true,
        enableEmail: false,
        enableSMS: true
      },
      points: {
        votePoints: 10,
        complaintPoints: 5,
        approvalPoints: 50,
        badgePoints: 100
      },
      limits: {
        maxPhotosPerComplaint: 3,
        maxPhotosPerVote: 3,
        complaintsPerDay: 5
      }
    };

    res.status(200).json({
      success: true,
      data: settings
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching settings',
      error: error.message
    });
  }
};

// Update settings
exports.updateSettings = async (req, res) => {
  try {
    const { voting, notifications, points, limits } = req.body;

    const settings = {
      voting: voting || {
        duration: 7,
        minApprovalRate: 70,
        minVotesRequired: 50
      },
      notifications: notifications || {
        enablePush: true,
        enableEmail: false,
        enableSMS: true
      },
      points: points || {
        votePoints: 10,
        complaintPoints: 5,
        approvalPoints: 50,
        badgePoints: 100
      },
      limits: limits || {
        maxPhotosPerComplaint: 3,
        maxPhotosPerVote: 3,
        complaintsPerDay: 5
      }
    };

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating settings',
      error: error.message
    });
  }
};

// Get daily analytics
exports.getDailyAnalytics = async (req, res) => {
  try {
    const today = new Date();
    const last7Days = new Date(today);
    last7Days.setDate(last7Days.getDate() - 7);

    const analytics = await Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: last7Days }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          complaints: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $in: ["$status", ["completed", "community_approved"]] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: analytics
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics',
      error: error.message
    });
  }
};

// Get monthly analytics
exports.getMonthlyAnalytics = async (req, res) => {
  try {
    const today = new Date();
    const last6Months = new Date(today);
    last6Months.setMonth(last6Months.getMonth() - 6);

    const analytics = await Complaint.aggregate([
      {
        $match: {
          createdAt: { $gte: last6Months }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          complaints: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $in: ["$status", ["completed", "community_approved"]] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          month: "$_id",
          complaints: 1,
          resolved: 1,
          resolutionRate: {
            $cond: [
              { $eq: ["$complaints", 0] },
              0,
              { $multiply: [{ $divide: ["$resolved", "$complaints"] }, 100] }
            ]
          }
        }
      },
      { $sort: { month: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: analytics
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching monthly analytics',
      error: error.message
    });
  }
};

// Get village analytics
exports.getVillageAnalytics = async (req, res) => {
  try {
    const { villageId } = req.params;

    const village = await Village.findById(villageId);
    if (!village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }

    const [
      userStats,
      complaintStats,
      votingStats,
      recentActivity
    ] = await Promise.all([
      // User statistics
      User.aggregate([
        { $match: { village: villageId } },
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
            avgPoints: { $avg: '$communityPoints' },
            avgVotes: { $avg: '$totalVotes' }
          }
        }
      ]),

      // Complaint statistics
      Complaint.aggregate([
        { $match: { village: villageId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            byStatus: {
              $push: {
                k: '$status',
                v: 1
              }
            }
          }
        }
      ]),

      // Voting statistics
      Work.aggregate([
        { $match: { village: villageId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'community_approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'community_rejected'] }, 1, 0] }
            },
            avgApproval: { $avg: '$results.approvalRate' },
            totalCost: { $sum: '$costIncurred' }
          }
        }
      ]),

      // Recent activity
      this.getRecentActivityForVillage(villageId)
    ]);

    res.status(200).json({
      success: true,
      data: {
        village: {
          name: village.name,
          code: village.code,
          rating: village.rating,
          population: village.population,
          leaderboard: village.leaderboard
        },
        userStats,
        complaintStats: complaintStats[0] || {},
        votingStats: votingStats[0] || {},
        recentActivity
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching village analytics',
      error: error.message
    });
  }
};

// Export complaints data
exports.exportComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('user', 'name phone')
      .populate('village', 'name code')
      .select('title description category status priority supportCount createdAt');

    res.status(200).json({
      success: true,
      data: complaints,
      format: 'json',
      count: complaints.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error exporting complaints',
      error: error.message
    });
  }
};

// Export votes data
exports.exportVotes = async (req, res) => {
  try {
    const votes = await Vote.find()
      .populate('user', 'name phone')
      .populate('work', 'title')
      .populate('village', 'name code')
      .select('voteType ratings comment isAnonymous createdAt');

    res.status(200).json({
      success: true,
      data: votes,
      format: 'json',
      count: votes.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error exporting votes',
      error: error.message
    });
  }
};

// Export users data
exports.exportUsers = async (req, res) => {
  try {
    const users = await User.find()
      .populate('village', 'name code')
      .select('name phone role ward communityPoints totalVotes votingAccuracy createdAt');

    res.status(200).json({
      success: true,
      data: users,
      format: 'json',
      count: users.length,
      exportedAt: new Date()
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error exporting users',
      error: error.message
    });
  }
};

// Helper: Get recent activity
exports.getRecentActivity = async () => {
  const [recentComplaints, recentVotes, recentWorks] = await Promise.all([
    Complaint.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .select('title status createdAt'),
    
    Vote.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .populate('work', 'title')
      .select('voteType createdAt'),
    
    Work.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('sarpanch', 'name')
      .select('title status results.approvalRate createdAt')
  ]);

  return {
    complaints: recentComplaints,
    votes: recentVotes,
    works: recentWorks
  };
};

// Helper: Get recent activity for village
exports.getRecentActivityForVillage = async (villageId) => {
  const [recentComplaints, recentVotes, recentWorks] = await Promise.all([
    Complaint.find({ village: villageId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .select('title status createdAt'),
    
    Vote.find({ village: villageId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .populate('work', 'title')
      .select('voteType createdAt'),
    
    Work.find({ village: villageId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('sarpanch', 'name')
      .select('title status results.approvalRate createdAt')
  ]);

  return {
    complaints: recentComplaints,
    votes: recentVotes,
    works: recentWorks
  };
};