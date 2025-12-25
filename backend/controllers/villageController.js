const Village = require('../models/Village');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Work = require('../models/Work');
const Vote = require('../models/Vote');

// Get village statistics
exports.getVillageStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('village');
    
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }
    
    const villageId = user.village._id;
    
    const [
      totalResidents,
      activeComplaints,
      completedWorks,
      pendingVotings,
      totalVotes
    ] = await Promise.all([
      User.countDocuments({ village: villageId, isActive: true }),
      Complaint.countDocuments({ village: villageId, status: { $in: ['pending', 'in_progress'] } }),
      Work.countDocuments({ village: villageId, status: 'community_approved' }),
      Work.countDocuments({ village: villageId, status: 'voting_in_progress' }),
      Vote.countDocuments({ village: villageId })
    ]);
    
    // Get recent activities
    const recentComplaints = await Complaint.find({ village: villageId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name')
      .select('title category status createdAt');
    
    const recentVotings = await Work.find({ village: villageId, status: 'voting_in_progress' })
      .sort({ 'voting.endDate': 1 })
      .limit(3)
      .populate('complaint', 'title')
      .select('title results.totalVotes voting.endDate');
    
    res.status(200).json({
      success: true,
      data: {
        village: {
          name: user.village.name,
          code: user.village.code,
          rating: user.village.rating,
          population: user.village.population
        },
        stats: {
          totalResidents,
          activeComplaints,
          completedWorks,
          pendingVotings,
          totalVotes,
          approvalRate: user.village.stats?.communityApprovalRate || 0,
          voterParticipation: user.village.stats?.averageVoterParticipation || 0
        },
        recentActivities: {
          complaints: recentComplaints,
          votings: recentVotings
        }
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching village stats',
      error: error.message
    });
  }
};

// Get village rating details
exports.getVillageRating = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('village');
    
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }
    
    const village = user.village;
    
    // Get rating history (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const ratingChanges = await Work.find({
      village: village._id,
      status: 'community_approved',
      'villageImpact.ratingIncrease': { $gt: 0 },
      createdAt: { $gte: thirtyDaysAgo }
    })
    .select('title villageImpact.ratingIncrease createdAt')
    .sort({ createdAt: -1 });
    
    // Calculate total rating increase in last 30 days
    const totalIncrease = ratingChanges.reduce((sum, work) => {
      return sum + (work.villageImpact?.ratingIncrease || 0);
    }, 0);
    
    res.status(200).json({
      success: true,
      data: {
        currentRating: village.rating,
        categoryRatings: village.categoryRatings || {},
        ratingHistory: ratingChanges,
        totalIncreaseLast30Days: totalIncrease,
        rank: village.leaderboard?.rank || 'N/A',
        score: village.leaderboard?.score || 0
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching village rating',
      error: error.message
    });
  }
};

// Get leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Village.find()
      .select('name code rating population stats.totalWorks stats.approvedWorks leaderboard.rank')
      .sort({ 'leaderboard.score': -1, rating: -1 })
      .limit(20);
    
    // Format leaderboard data
    const formattedLeaderboard = leaderboard.map((village, index) => ({
      rank: index + 1,
      name: village.name,
      code: village.code,
      rating: village.rating,
      population: village.population,
      completedWorks: village.stats?.approvedWorks || 0,
      totalWorks: village.stats?.totalWorks || 0,
      approvalRate: village.stats?.communityApprovalRate || 0
    }));
    
    // Get user's village position
    const userId = req.user.id;
    const user = await User.findById(userId).populate('village');
    
    let userVillagePosition = null;
    if (user && user.village) {
      const villageIndex = formattedLeaderboard.findIndex(v => v.code === user.village.code);
      userVillagePosition = villageIndex !== -1 ? villageIndex + 1 : null;
    }
    
    res.status(200).json({
      success: true,
      data: {
        leaderboard: formattedLeaderboard,
        userVillage: userVillagePosition ? formattedLeaderboard[userVillagePosition - 1] : null,
        userVillagePosition,
        totalVillages: await Village.countDocuments()
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching leaderboard',
      error: error.message
    });
  }
};

// Get village residents
exports.getVillageResidents = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }
    
    const { page = 1, limit = 20, search } = req.query;
    const skip = (page - 1) * limit;
    
    let query = { 
      village: user.village,
      isActive: true 
    };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { ward: { $regex: search, $options: 'i' } }
      ];
    }
    
    const residents = await User.find(query)
      .select('name phone role ward communityPoints totalVotes votingAccuracy badges')
      .sort({ communityPoints: -1, totalVotes: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    // Calculate statistics
    const totalResidents = await User.countDocuments({ village: user.village, isActive: true });
    const activeVoters = await User.countDocuments({ 
      village: user.village, 
      totalVotes: { $gt: 0 } 
    });
    const averagePoints = await User.aggregate([
      { $match: { village: user.village, isActive: true } },
      { $group: { _id: null, avgPoints: { $avg: '$communityPoints' } } }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        residents,
        statistics: {
          totalResidents,
          activeVoters,
          voterPercentage: totalResidents > 0 ? ((activeVoters / totalResidents) * 100).toFixed(1) : 0,
          averagePoints: averagePoints[0]?.avgPoints || 0
        },
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching village residents',
      error: error.message
    });
  }
};

// Get sarpanch performance
exports.getSarpanchPerformance = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('village');
    
    if (!user || !user.village || !user.village.sarpanch) {
      return res.status(404).json({
        success: false,
        message: 'Sarpanch not found for this village'
      });
    }
    
    const sarpanchId = user.village.sarpanch;
    
    // Get sarpanch details
    const sarpanch = await User.findById(sarpanchId)
      .select('name phone ward address communityPoints badges');
    
    if (!sarpanch) {
      return res.status(404).json({
        success: false,
        message: 'Sarpanch not found'
      });
    }
    
    // Get sarpanch's completed works
    const completedWorks = await Work.find({
      sarpanch: sarpanchId,
      status: { $in: ['community_approved', 'community_rejected'] }
    })
    .populate('complaint', 'title category')
    .select('title status results.approvalRate costIncurred completionDate')
    .sort({ completionDate: -1 })
    .limit(10);
    
    // Calculate performance metrics
    const totalWorks = await Work.countDocuments({ sarpanch: sarpanchId });
    const approvedWorks = await Work.countDocuments({ 
      sarpanch: sarpanchId, 
      status: 'community_approved' 
    });
    const rejectedWorks = await Work.countDocuments({ 
      sarpanch: sarpanchId, 
      status: 'community_rejected' 
    });
    
    const totalCost = await Work.aggregate([
      { $match: { sarpanch: sarpanchId } },
      { $group: { _id: null, total: { $sum: '$costIncurred' } } }
    ]);
    
    const averageApproval = await Work.aggregate([
      { $match: { sarpanch: sarpanchId, status: 'community_approved' } },
      { $group: { _id: null, avgApproval: { $avg: '$results.approvalRate' } } }
    ]);
    
    // Get recent feedback
    const recentFeedback = await Vote.find({ work: { $in: completedWorks.map(w => w._id) } })
      .select('voteType comment ratings.satisfaction createdAt')
      .sort({ createdAt: -1 })
      .limit(5);
    
    res.status(200).json({
      success: true,
      data: {
        sarpanch: {
          ...sarpanch.toObject(),
          tenure: '2 years', // You can calculate this based on created date
          contact: sarpanch.phone
        },
        performance: {
          totalWorks,
          approvedWorks,
          rejectedWorks,
          approvalRate: totalWorks > 0 ? ((approvedWorks / totalWorks) * 100).toFixed(1) : 0,
          totalBudgetManaged: totalCost[0]?.total || 0,
          averageApprovalRate: averageApproval[0]?.avgApproval?.toFixed(1) || 0
        },
        recentWorks: completedWorks,
        recentFeedback,
        ratingImpact: await this.calculateSarpanchRatingImpact(sarpanchId, user.village._id)
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching sarpanch performance',
      error: error.message
    });
  }
};

// Helper: Calculate sarpanch rating impact
exports.calculateSarpanchRatingImpact = async (sarpanchId, villageId) => {
  const works = await Work.find({
    sarpanch: sarpanchId,
    village: villageId,
    status: 'community_approved'
  });
  
  const totalRatingIncrease = works.reduce((sum, work) => {
    return sum + (work.villageImpact?.ratingIncrease || 0);
  }, 0);
  
  const categoryImpacts = {};
  works.forEach(work => {
    if (work.villageImpact?.categoryImpacts) {
      work.villageImpact.categoryImpacts.forEach(impact => {
        if (!categoryImpacts[impact.category]) {
          categoryImpacts[impact.category] = 0;
        }
        categoryImpacts[impact.category] += impact.increase;
      });
    }
  });
  
  return {
    totalRatingIncrease,
    categoryImpacts,
    worksCount: works.length
  };
};

// Get village analytics
exports.getVillageAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'Village not found'
      });
    }
    
    const villageId = user.village;
    
    // Get complaints by category
    const complaintsByCategory = await Complaint.aggregate([
      { $match: { village: villageId } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Get complaints by status
    const complaintsByStatus = await Complaint.aggregate([
      { $match: { village: villageId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Get voting participation trend
    const votingTrend = await Vote.aggregate([
      { 
        $match: { 
          village: villageId,
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          votes: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    // Get work completion time
    const completionTimes = await Work.aggregate([
      { 
        $match: { 
          village: villageId,
          status: 'community_approved'
        }
      },
      {
        $lookup: {
          from: 'complaints',
          localField: 'complaint',
          foreignField: '_id',
          as: 'complaintData'
        }
      },
      { $unwind: '$complaintData' },
      {
        $project: {
          title: 1,
          daysToComplete: {
            $divide: [
              { $subtract: ['$completionDate', '$complaintData.createdAt'] },
              1000 * 60 * 60 * 24
            ]
          },
          cost: '$costIncurred'
        }
      },
      { $match: { daysToComplete: { $gt: 0 } } }
    ]);
    
    // Calculate average completion time
    const avgCompletionTime = completionTimes.length > 0 
      ? completionTimes.reduce((sum, item) => sum + item.daysToComplete, 0) / completionTimes.length
      : 0;
    
    // Get top voters
    const topVoters = await Vote.aggregate([
      { $match: { village: villageId } },
      { $group: { _id: '$user', votes: { $sum: 1 } } },
      { $sort: { votes: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userData'
        }
      },
      { $unwind: '$userData' },
      {
        $project: {
          name: '$userData.name',
          phone: '$userData.phone',
          votes: 1,
          accuracy: '$userData.votingAccuracy'
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        complaintsAnalysis: {
          byCategory: complaintsByCategory,
          byStatus: complaintsByStatus,
          total: await Complaint.countDocuments({ village: villageId })
        },
        votingAnalysis: {
          trend: votingTrend,
          participationRate: await this.calculateVoterParticipation(villageId),
          topVoters
        },
        workAnalysis: {
          completionTimes,
          averageCompletionTime: avgCompletionTime.toFixed(1),
          totalCompleted: await Work.countDocuments({ village: villageId, status: 'community_approved' })
        },
        categoryPerformance: await this.getCategoryPerformance(villageId)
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

// Helper: Calculate voter participation
exports.calculateVoterParticipation = async (villageId) => {
  const totalResidents = await User.countDocuments({ 
    village: villageId, 
    isActive: true,
    role: 'villager'
  });
  
  const voters = await Vote.distinct('user', { village: villageId });
  
  return totalResidents > 0 
    ? ((voters.length / totalResidents) * 100).toFixed(1)
    : 0;
};

// Helper: Get category performance
exports.getCategoryPerformance = async (villageId) => {
  const works = await Work.find({
    village: villageId,
    status: 'community_approved'
  }).populate('complaint', 'category');
  
  const categoryPerformance = {};
  
  works.forEach(work => {
    const category = work.complaint?.category;
    if (category) {
      if (!categoryPerformance[category]) {
        categoryPerformance[category] = {
          count: 0,
          totalApproval: 0,
          totalRatingIncrease: 0
        };
      }
      
      categoryPerformance[category].count++;
      categoryPerformance[category].totalApproval += work.results?.approvalRate || 0;
      categoryPerformance[category].totalRatingIncrease += work.villageImpact?.ratingIncrease || 0;
    }
  });
  
  // Calculate averages
  Object.keys(categoryPerformance).forEach(category => {
    categoryPerformance[category].averageApproval = 
      categoryPerformance[category].totalApproval / categoryPerformance[category].count;
    categoryPerformance[category].averageRatingIncrease = 
      categoryPerformance[category].totalRatingIncrease / categoryPerformance[category].count;
  });
  
  return categoryPerformance;
};