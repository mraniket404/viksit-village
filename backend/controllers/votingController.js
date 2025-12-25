const Work = require('../models/Work');
const Vote = require('../models/Vote');
const User = require('../models/User');
const Village = require('../models/Village');
const Complaint = require('../models/Complaint');
const { uploadToCloudinary } = require('../utils/cloudinary');
const NotificationService = require('../utils/notification');
const Helpers = require('../utils/helpers');

// Submit completed work (for sarpanch)
exports.submitCompletedWork = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      complaintId, 
      actionTaken, 
      costIncurred, 
      completionDate,
      description
    } = req.body;

    // Check if user is sarpanch
    const user = await User.findById(userId);
    if (!user || user.role !== 'sarpanch') {
      return res.status(403).json({
        success: false,
        message: 'Only sarpanch can submit completed work'
      });
    }

    // Find complaint
    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    // Check if complaint is assigned to this sarpanch
    if (complaint.assignedTo?.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'This complaint is not assigned to you'
      });
    }

    // Handle photo uploads
    let beforePhotos = complaint.photos || [];
    let afterPhotos = [];

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await uploadToCloudinary(file.path, 'works');
          afterPhotos.push({
            url: result.secure_url,
            publicId: result.public_id
          });
        } catch (uploadError) {
          console.error('Error uploading work photo:', uploadError);
        }
      }
    }

    // Get village settings
    const village = await Village.findById(user.village);
    const votingDuration = village?.settings?.votingDuration || 7;

    // Create work entry
    const work = new Work({
      complaint: complaintId,
      sarpanch: userId,
      village: user.village,
      title: `Work for: ${complaint.title}`,
      description: description || actionTaken,
      actionTaken,
      beforePhotos,
      afterPhotos,
      costIncurred: parseFloat(costIncurred) || 0,
      completionDate: new Date(completionDate),
      status: 'voting_in_progress',
      voting: {
        startDate: new Date(),
        endDate: new Date(Date.now() + votingDuration * 24 * 60 * 60 * 1000),
        requiredVotes: village?.settings?.minVotesRequired || 50,
        requiredApprovalRate: village?.settings?.minApprovalRate || 70
      },
      results: {
        totalVotes: 0,
        approveVotes: 0,
        rejectVotes: 0,
        approvalRate: 0
      }
    });

    await work.save();

    // Update complaint status
    complaint.status = 'completed';
    complaint.work = work._id;
    await complaint.save();

    // Update village stats
    await Village.findByIdAndUpdate(user.village, {
      $inc: { 'stats.totalWorks': 1 }
    });

    // Notify villagers about new voting
    await NotificationService.notifyNewVoting(work);

    // Broadcast via socket
    if (req.io) {
      req.io.to(`village_${user.village}`).emit('new-voting', {
        workId: work._id,
        title: work.title,
        deadline: work.voting.endDate,
        category: complaint.category
      });
    }

    res.status(201).json({
      success: true,
      message: 'Work submitted for community voting',
      data: work
    });

  } catch (error) {
    console.error('Submit work error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting work',
      error: error.message
    });
  }
};

// Submit vote on work
exports.submitVote = async (req, res) => {
  try {
    const userId = req.user.id;
    const { workId } = req.params;
    const { voteType, ratings, comment } = req.body;

    // Validation
    if (!voteType || !['approve', 'reject'].includes(voteType)) {
      return res.status(400).json({
        success: false,
        message: 'Valid vote type (approve/reject) is required'
      });
    }

    // Check if user has already voted
    const existingVote = await Vote.findOne({ user: userId, work: workId });
    if (existingVote) {
      return res.status(400).json({
        success: false,
        message: 'You have already voted on this work'
      });
    }

    // Get work and user
    const work = await Work.findById(workId);
    const user = await User.findById(userId);

    if (!work) {
      return res.status(404).json({
        success: false,
        message: 'Work not found'
      });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if voting is still active
    if (work.status !== 'voting_in_progress') {
      return res.status(400).json({
        success: false,
        message: 'Voting is not active for this work'
      });
    }

    if (new Date() > work.voting.endDate) {
      return res.status(400).json({
        success: false,
        message: 'Voting period has ended'
      });
    }

    // Handle photo uploads if any
    let photos = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await uploadToCloudinary(file.path, 'votes');
          photos.push({
            url: result.secure_url,
            publicId: result.public_id
          });
        } catch (uploadError) {
          console.error('Error uploading vote photo:', uploadError);
        }
      }
    }

    // Calculate points earned
    let pointsEarned = 10; // Base points for voting
    if (comment && comment.trim().length > 20) pointsEarned += 5;
    if (photos.length > 0) pointsEarned += 5;
    if (ratings && Object.keys(ratings).length > 0) pointsEarned += 5;

    // Create vote
    const vote = new Vote({
      user: userId,
      work: workId,
      village: work.village,
      voteType,
      ratings: ratings || {},
      comment: comment?.trim() || '',
      photos,
      isAnonymous: true,
      pointsEarned
    });

    await vote.save();

    // Update work stats
    const updateField = voteType === 'approve' 
      ? 'results.approveVotes' 
      : 'results.rejectVotes';

    await Work.findByIdAndUpdate(workId, {
      $inc: {
        'results.totalVotes': 1,
        [updateField]: 1
      }
    });

    // Update user stats and award points
    await User.findByIdAndUpdate(userId, {
      $inc: { 
        totalVotes: 1,
        communityPoints: pointsEarned
      }
    });

    // Calculate current approval rate
    const updatedWork = await Work.findById(workId);
    const approvalRate = (updatedWork.results.approveVotes / updatedWork.results.totalVotes) * 100;
    
    // Update approval rate
    updatedWork.results.approvalRate = approvalRate;
    await updatedWork.save();

    // Check if voting should be finalized
    const village = await Village.findById(work.village);
    const minVotes = village?.settings?.minVotesRequired || 50;
    const minApproval = village?.settings?.minApprovalRate || 70;

    let shouldFinalize = false;
    if (updatedWork.results.totalVotes >= minVotes) {
      if (approvalRate >= minApproval) {
        // Community approved
        shouldFinalize = true;
        await this.finalizeVoting(workId, 'approved');
      } else if (updatedWork.results.totalVotes >= minVotes * 1.5) {
        // If we have 1.5x required votes and still below threshold, reject
        shouldFinalize = true;
        await this.finalizeVoting(workId, 'rejected');
      }
    }

    // Emit real-time update
    if (req.io) {
      req.io.to(`work_${workId}`).emit('vote-updated', {
        workId,
        totalVotes: updatedWork.results.totalVotes,
        approveVotes: updatedWork.results.approveVotes,
        rejectVotes: updatedWork.results.rejectVotes,
        approvalRate: approvalRate.toFixed(1),
        votesNeeded: Math.max(0, minVotes - updatedWork.results.totalVotes)
      });

      // Also notify village
      req.io.to(`village_${work.village}`).emit('voting-activity', {
        workId,
        newVote: true,
        currentApproval: approvalRate.toFixed(1)
      });
    }

    res.status(200).json({
      success: true,
      message: 'Vote submitted successfully',
      data: {
        voteId: vote._id,
        voteType,
        pointsEarned,
        approvalRate: approvalRate.toFixed(1),
        shouldFinalize,
        nextStep: shouldFinalize ? 'Voting will be finalized' : 'Waiting for more votes'
      }
    });

  } catch (error) {
    console.error('Submit vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting vote',
      error: error.message
    });
  }
};

// Finalize voting and update village rating
exports.finalizeVoting = async (workId, result) => {
  try {
    const work = await Work.findById(workId)
      .populate('village')
      .populate('complaint', 'category');

    if (!work) {
      console.error(`Work ${workId} not found for finalization`);
      return;
    }

    const villageId = work.village._id;
    const village = work.village;

    if (result === 'approved') {
      // Calculate rating increase based on approval rate
      const approvalRate = work.results.approvalRate;
      let ratingIncrease = 0;
      
      if (approvalRate >= 90) ratingIncrease = 0.25;
      else if (approvalRate >= 80) ratingIncrease = 0.15;
      else if (approvalRate >= 70) ratingIncrease = 0.10;

      // Bonus for high quality ratings
      const votes = await Vote.find({ work: workId, 'ratings.quality': { $exists: true } });
      if (votes.length > 0) {
        const avgQuality = votes.reduce((sum, v) => sum + (v.ratings.quality || 0), 0) / votes.length;
        if (avgQuality >= 4.5) ratingIncrease += 0.05;
      }

      // Update village rating
      const newRating = parseFloat((village.rating + ratingIncrease).toFixed(2));
      await Village.findByIdAndUpdate(villageId, {
        $set: { rating: newRating },
        $inc: { 
          'stats.approvedWorks': 1,
          'stats.resolvedComplaints': 1 
        }
      });

      // Update category rating
      if (work.complaint?.category) {
        const categoryField = `categoryRatings.${work.complaint.category}`;
        await Village.findByIdAndUpdate(villageId, {
          $inc: { [categoryField]: ratingIncrease * 1.5 }
        });
      }

      // Update work status
      work.status = 'community_approved';
      work.villageImpact = {
        ratingIncrease,
        categoryImpacts: work.complaint?.category ? [{
          category: work.complaint.category,
          increase: ratingIncrease * 1.5
        }] : []
      };

      // Update sarpanch performance (award points)
      await User.findByIdAndUpdate(work.sarpanch, {
        $inc: { communityPoints: 50 }
      });

      // Award bonus to voters who voted with majority
      const majorityVotes = await Vote.find({ 
        work: workId, 
        voteType: 'approve' 
      });
      
      for (const vote of majorityVotes) {
        await User.findByIdAndUpdate(vote.user, {
          $inc: { communityPoints: 10 }
        });
      }

    } else {
      // Work rejected
      work.status = 'community_rejected';
      work.redoInfo = {
        required: true,
        reason: `Less than ${village.settings?.minApprovalRate || 70}% approval (got ${work.results.approvalRate.toFixed(1)}%)`,
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days to redo
      };

      // Notify sarpanch
      await NotificationService.sendPushNotification(
        work.sarpanch,
        '⚠️ Work Rejected',
        `Your work "${work.title}" was rejected by community. Please redo as per feedback.`,
        {
          type: 'work_rejected',
          workId: work._id,
          approvalRate: work.results.approvalRate
        }
      );
    }

    work.results.finalizedAt = new Date();
    await work.save();

    // Update complaint status
    await Complaint.findByIdAndUpdate(work.complaint, {
      status: result === 'approved' ? 'completed' : 'pending'
    });

    // Recalculate village approval rate
    await this.recalculateVillageApprovalRate(villageId);

    // Update leaderboard
    await this.updateLeaderboard(villageId);

    // Broadcast result
    if (global.io) {
      global.io.to(`village_${villageId}`).emit('voting-result', {
        workId,
        result,
        approvalRate: work.results.approvalRate,
        ratingIncrease: work.villageImpact?.ratingIncrease || 0,
        finalizedAt: work.results.finalizedAt
      });

      // If approved, broadcast rating update
      if (result === 'approved' && work.villageImpact?.ratingIncrease) {
        global.io.to(`village_${villageId}`).emit('rating-updated', {
          oldRating: village.rating,
          newRating: village.rating + work.villageImpact.ratingIncrease,
          change: work.villageImpact.ratingIncrease,
          reason: 'Community approved work'
        });
      }
    }

    // Send notifications
    await NotificationService.notifyVotingResult(work, result);

    console.log(`✅ Voting finalized for work ${workId}: ${result}`);

  } catch (error) {
    console.error('Error finalizing voting:', error);
  }
};

// Get active votings for a village
exports.getActiveVotings = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'User or village not found'
      });
    }

    const votings = await Work.find({
      village: user.village,
      status: 'voting_in_progress',
      'voting.endDate': { $gt: new Date() }
    })
    .populate('complaint', 'title category')
    .populate('sarpanch', 'name')
    .select('title description actionTaken beforePhotos afterPhotos costIncurred completionDate voting results')
    .sort({ 'voting.endDate': 1 });

    // Check if user has voted on each work
    const votingsWithUserStatus = await Promise.all(
      votings.map(async (work) => {
        const userVote = await Vote.findOne({
          work: work._id,
          user: userId
        }).select('voteType');

        const workObj = work.toObject();
        workObj.userVote = userVote?.voteType || null;
        workObj.hasVoted = !!userVote;
        workObj.timeLeft = this.calculateTimeLeft(work.voting.endDate);
        
        return workObj;
      })
    );

    res.status(200).json({
      success: true,
      data: votingsWithUserStatus,
      count: votingsWithUserStatus.length
    });

  } catch (error) {
    console.error('Get active votings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching active votings',
      error: error.message
    });
  }
};

// Get voting details
exports.getVotingDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const work = await Work.findById(id)
      .populate('complaint', 'title description category location user')
      .populate('sarpanch', 'name phone')
      .populate('village', 'name code rating');

    if (!work) {
      return res.status(404).json({
        success: false,
        message: 'Voting not found'
      });
    }

    // Check user's vote
    const userVote = await Vote.findOne({
      work: id,
      user: userId
    }).select('voteType ratings comment photos createdAt');

    // Get voting statistics
    const voteStats = await Vote.aggregate([
      { $match: { work: work._id } },
      {
        $group: {
          _id: '$voteType',
          count: { $sum: 1 },
          avgQuality: { $avg: '$ratings.quality' },
          avgCompleteness: { $avg: '$ratings.completeness' },
          avgDurability: { $avg: '$ratings.durability' },
          avgSatisfaction: { $avg: '$ratings.satisfaction' }
        }
      }
    ]);

    // Get recent comments
    const recentComments = await Vote.find({
      work: work._id,
      comment: { $exists: true, $ne: '' }
    })
    .select('voteType comment createdAt')
    .sort({ createdAt: -1 })
    .limit(10);

    // Calculate time left
    const timeLeft = this.calculateTimeLeft(work.voting.endDate);
    const isVotingActive = work.status === 'voting_in_progress' && new Date() < work.voting.endDate;

    res.status(200).json({
      success: true,
      data: {
        work,
        userVote,
        statistics: {
          totalVotes: work.results.totalVotes,
          approveVotes: work.results.approveVotes,
          rejectVotes: work.results.rejectVotes,
          approvalRate: work.results.approvalRate,
          voteStats,
          requiredApproval: work.voting.requiredApprovalRate,
          requiredVotes: work.voting.requiredVotes
        },
        recentComments,
        timeLeft,
        isVotingActive,
        canVote: isVotingActive && !userVote
      }
    });

  } catch (error) {
    console.error('Get voting details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching voting details',
      error: error.message
    });
  }
};

// Get completed votings
exports.getCompletedVotings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, result } = req.query;
    const skip = (page - 1) * limit;

    const user = await User.findById(userId);
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'User or village not found'
      });
    }

    let query = {
      village: user.village,
      status: { $in: ['community_approved', 'community_rejected'] }
    };

    if (result === 'approved') {
      query.status = 'community_approved';
    } else if (result === 'rejected') {
      query.status = 'community_rejected';
    }

    const votings = await Work.find(query)
      .populate('complaint', 'title category')
      .populate('sarpanch', 'name')
      .select('title status results approvalRate villageImpact costIncurred completionDate')
      .sort({ 'results.finalizedAt': -1 })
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
    console.error('Get completed votings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching completed votings',
      error: error.message
    });
  }
};

// Get voting results
exports.getVotingResults = async (req, res) => {
  try {
    const { id } = req.params;

    const work = await Work.findById(id)
      .populate('complaint', 'title category')
      .populate('sarpanch', 'name phone')
      .populate('village', 'name rating');

    if (!work) {
      return res.status(404).json({
        success: false,
        message: 'Work not found'
      });
    }

    // Get all votes with details
    const votes = await Vote.find({ work: id })
      .populate('user', 'name')
      .select('voteType ratings comment photos createdAt')
      .sort({ createdAt: -1 });

    // Calculate rating averages
    const ratingAverages = {
      quality: 0,
      completeness: 0,
      durability: 0,
      satisfaction: 0
    };

    const votesWithRatings = votes.filter(v => v.ratings && Object.keys(v.ratings).length > 0);
    if (votesWithRatings.length > 0) {
      Object.keys(ratingAverages).forEach(key => {
        const sum = votesWithRatings.reduce((total, vote) => total + (vote.ratings[key] || 0), 0);
        ratingAverages[key] = sum / votesWithRatings.length;
      });
    }

    // Group comments by sentiment
    const positiveComments = votes.filter(v => 
      v.voteType === 'approve' && v.comment
    ).map(v => v.comment);

    const negativeComments = votes.filter(v => 
      v.voteType === 'reject' && v.comment
    ).map(v => v.comment);

    res.status(200).json({
      success: true,
      data: {
        work,
        summary: {
          totalVotes: work.results.totalVotes,
          approvalRate: work.results.approvalRate,
          ratingAverages,
          positiveComments: positiveComments.slice(0, 5),
          negativeComments: negativeComments.slice(0, 5),
          result: work.status === 'community_approved' ? 'Approved' : 'Rejected',
          impact: work.villageImpact
        },
        votes: votes.slice(0, 50) // Limit to 50 most recent votes
      }
    });

  } catch (error) {
    console.error('Get voting results error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching voting results',
      error: error.message
    });
  }
};

// Get votes list
exports.getVotesList = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20, voteType } = req.query;
    const skip = (page - 1) * limit;

    let query = { work: id };
    if (voteType) query.voteType = voteType;

    const votes = await Vote.find(query)
      .populate('user', 'name')
      .select('voteType ratings comment photos pointsEarned createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Vote.countDocuments(query);

    res.status(200).json({
      success: true,
      data: votes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get votes list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching votes list',
      error: error.message
    });
  }
};

// Helper: Calculate time left
exports.calculateTimeLeft = (endDate) => {
  const now = new Date();
  const end = new Date(endDate);
  const diff = end - now;

  if (diff <= 0) return 'Ended';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
};

// Helper: Recalculate village approval rate
exports.recalculateVillageApprovalRate = async (villageId) => {
  try {
    const approvedWorks = await Work.countDocuments({
      village: villageId,
      status: 'community_approved'
    });

    const totalWorks = await Work.countDocuments({
      village: villageId,
      status: { $in: ['community_approved', 'community_rejected'] }
    });

    const approvalRate = totalWorks > 0 ? (approvedWorks / totalWorks) * 100 : 0;

    await Village.findByIdAndUpdate(villageId, {
      $set: { 'stats.communityApprovalRate': approvalRate }
    });

    return approvalRate;
  } catch (error) {
    console.error('Recalculate approval rate error:', error);
    return 0;
  }
};

// Helper: Update leaderboard
exports.updateLeaderboard = async (villageId) => {
  try {
    const village = await Village.findById(villageId);
    if (!village) return;

    // Calculate score based on multiple factors
    const score = (
      village.rating * 40 + // Rating: 40%
      (village.stats?.communityApprovalRate || 0) * 30 + // Approval rate: 30%
      (village.stats?.averageVoterParticipation || 0) * 15 + // Participation: 15%
      (village.stats?.resolvedComplaints / Math.max(village.stats?.totalComplaints, 1)) * 100 * 15 // Resolution rate: 15%
    );

    village.leaderboard = {
      score,
      lastUpdated: new Date()
    };

    await village.save();

    // Update rank among all villages
    await this.updateAllVillageRanks();

  } catch (error) {
    console.error('Update leaderboard error:', error);
  }
};

// Helper: Update all village ranks
exports.updateAllVillageRanks = async () => {
  try {
    const villages = await Village.find()
      .sort({ 'leaderboard.score': -1 })
      .select('_id leaderboard.score');

    const updatePromises = villages.map((village, index) => {
      village.leaderboard.rank = index + 1;
      return village.save();
    });

    await Promise.all(updatePromises);
  } catch (error) {
    console.error('Update all village ranks error:', error);
  }
};