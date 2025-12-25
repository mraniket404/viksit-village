const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Village = require('../models/Village');
const Work = require('../models/Work');
const { uploadToCloudinary } = require('../utils/cloudinary');
const fs = require('fs');
const path = require('path');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Submit new complaint
exports.submitComplaint = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      title, 
      description, 
      category, 
      location, 
      priority, 
      latitude, 
      longitude,
      estimatedCost,
      estimatedTime
    } = req.body;
    
    // Validation
    if (!title || !description || !category || !location) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, category and location are required'
      });
    }
    
    // Get user's village
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Handle photo uploads
    let photos = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await uploadToCloudinary(file.path, 'complaints');
          photos.push({
            url: result.secure_url,
            publicId: result.public_id
          });
        } catch (uploadError) {
          console.error('Error uploading photo:', uploadError);
        }
      }
    }
    
    // Create complaint
    const complaint = new Complaint({
      user: userId,
      village: user.village,
      title,
      description,
      category,
      location,
      latitude: latitude ? parseFloat(latitude) : undefined,
      longitude: longitude ? parseFloat(longitude) : undefined,
      photos,
      priority: priority || 'medium',
      estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
      estimatedTime: estimatedTime ? parseInt(estimatedTime) : undefined,
      status: 'pending'
    });
    
    await complaint.save();
    
    // Update village stats
    await Village.findByIdAndUpdate(user.village, {
      $inc: { 'stats.totalComplaints': 1 }
    });
    
    // Populate user data for response
    await complaint.populate('user', 'name phone ward');
    
    // Broadcast to village (for real-time updates)
    if (req.io) {
      req.io.to(`village_${user.village}`).emit('new-complaint', {
        complaintId: complaint._id,
        title: complaint.title,
        category: complaint.category,
        priority: complaint.priority,
        reportedBy: complaint.user.name,
        createdAt: complaint.createdAt
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: complaint
    });
    
  } catch (error) {
    console.error('Submit complaint error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting complaint',
      error: error.message
    });
  }
};

// Get all complaints for a village
exports.getVillageComplaints = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      status, 
      category, 
      priority, 
      page = 1, 
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const user = await User.findById(userId);
    if (!user || !user.village) {
      return res.status(404).json({
        success: false,
        message: 'User or village not found'
      });
    }
    
    // Build query
    const query = { village: user.village };
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;
    
    // Pagination
    const skip = (page - 1) * limit;
    
    // Sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const complaints = await Complaint.find(query)
      .populate('user', 'name phone ward')
      .populate('assignedTo', 'name phone')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Complaint.countDocuments(query);
    
    // Get statistics
    const stats = await Complaint.aggregate([
      { $match: { village: user.village } },
      { 
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: { 
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } 
          },
          inProgress: { 
            $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } 
          },
          completed: { 
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } 
          }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      data: complaints,
      statistics: stats[0] || { total: 0, pending: 0, inProgress: 0, completed: 0 },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching complaints',
      error: error.message
    });
  }
};

// Get complaint by ID
exports.getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const complaint = await Complaint.findById(id)
      .populate('user', 'name phone ward')
      .populate('assignedTo', 'name phone')
      .populate('supporters', 'name phone')
      .populate({
        path: 'comments.user',
        select: 'name phone'
      });
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    // Check if user belongs to same village
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || user.village.toString() !== complaint.village.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint'
      });
    }
    
    // Check if work exists for this complaint
    const work = await Work.findOne({ complaint: id })
      .select('title status results voting.endDate');
    
    res.status(200).json({
      success: true,
      data: {
        complaint,
        relatedWork: work
      }
    });
    
  } catch (error) {
    console.error('Get complaint error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching complaint',
      error: error.message
    });
  }
};

// Support a complaint
exports.supportComplaint = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    const complaint = await Complaint.findById(id);
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    // Check if user belongs to same village
    const user = await User.findById(userId);
    if (!user || user.village.toString() !== complaint.village.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to support this complaint'
      });
    }
    
    // Check if already supported
    if (complaint.supporters.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Already supported this complaint'
      });
    }
    
    // Check if user is the complainant
    if (complaint.user.toString() === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot support your own complaint'
      });
    }
    
    // Add support
    complaint.supporters.push(userId);
    complaint.supportCount += 1;
    await complaint.save();
    
    // Award points to supporter
    await User.findByIdAndUpdate(userId, {
      $inc: { communityPoints: 5 }
    });
    
    res.status(200).json({
      success: true,
      message: 'Complaint supported successfully',
      data: {
        supportCount: complaint.supportCount,
        pointsEarned: 5
      }
    });
    
  } catch (error) {
    console.error('Support complaint error:', error);
    res.status(500).json({
      success: false,
      message: 'Error supporting complaint',
      error: error.message
    });
  }
};

// Add comment to complaint
exports.addComment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { text, isAnonymous = true } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment text is required'
      });
    }
    
    const complaint = await Complaint.findById(id);
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    // Check if user belongs to same village
    const user = await User.findById(userId);
    if (!user || user.village.toString() !== complaint.village.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to comment on this complaint'
      });
    }
    
    // Add comment
    complaint.comments.push({
      user: userId,
      text: text.trim(),
      isAnonymous
    });
    
    await complaint.save();
    
    // Populate the new comment
    const newComment = complaint.comments[complaint.comments.length - 1];
    await newComment.populate('user', 'name phone');
    
    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: newComment
    });
    
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding comment',
      error: error.message
    });
  }
};

// Get comments for a complaint
exports.getComments = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const skip = (page - 1) * limit;
    
    const complaint = await Complaint.findById(id)
      .select('comments')
      .populate({
        path: 'comments.user',
        select: 'name phone'
      })
      .slice('comments', [skip, parseInt(limit)]);
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    const totalComments = complaint.comments.length;
    
    res.status(200).json({
      success: true,
      data: complaint.comments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalComments,
        pages: Math.ceil(totalComments / limit)
      }
    });
    
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching comments',
      error: error.message
    });
  }
};

// Assign complaint to sarpanch (for sarpanch/admin only)
exports.assignComplaint = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    // Check if user is sarpanch or admin
    const user = await User.findById(userId);
    if (!user || (user.role !== 'sarpanch' && user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Only sarpanch or admin can assign complaints'
      });
    }
    
    const complaint = await Complaint.findById(id);
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    // Check if complaint belongs to user's village
    if (user.role === 'sarpanch' && user.village.toString() !== complaint.village.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Can only assign complaints from your own village'
      });
    }
    
    // If user is sarpanch, assign to themselves
    if (user.role === 'sarpanch') {
      complaint.assignedTo = userId;
    } else if (req.body.sarpanchId) {
      // Admin can assign to any sarpanch
      const sarpanch = await User.findById(req.body.sarpanchId);
      if (!sarpanch || sarpanch.role !== 'sarpanch') {
        return res.status(400).json({
          success: false,
          message: 'Invalid sarpanch ID'
        });
      }
      complaint.assignedTo = req.body.sarpanchId;
    } else {
      return res.status(400).json({
        success: false,
        message: 'sarpanchId is required for admin assignment'
      });
    }
    
    complaint.status = 'assigned';
    await complaint.save();
    
    await complaint.populate('assignedTo', 'name phone');
    
    res.status(200).json({
      success: true,
      message: 'Complaint assigned successfully',
      data: complaint
    });
    
  } catch (error) {
    console.error('Assign complaint error:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning complaint',
      error: error.message
    });
  }
};

// Update complaint status
exports.updateComplaintStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { status, remarks } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }
    
    // Check if user is sarpanch or admin
    const user = await User.findById(userId);
    if (!user || (user.role !== 'sarpanch' && user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Only sarpanch or admin can update complaint status'
      });
    }
    
    const complaint = await Complaint.findById(id);
    
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    // Check if complaint is assigned to user (for sarpanch)
    if (user.role === 'sarpanch' && 
        complaint.assignedTo && 
        complaint.assignedTo.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Can only update complaints assigned to you'
      });
    }
    
    // Update status
    complaint.status = status;
    if (remarks) {
      complaint.comments.push({
        user: userId,
        text: `Status updated to ${status}: ${remarks}`,
        isAnonymous: false
      });
    }
    
    await complaint.save();
    
    // If status is completed, create work entry for voting
    if (status === 'completed') {
      await this.createWorkFromComplaint(complaint, userId);
    }
    
    res.status(200).json({
      success: true,
      message: 'Complaint status updated successfully',
      data: complaint
    });
    
  } catch (error) {
    console.error('Update complaint status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating complaint status',
      error: error.message
    });
  }
};

// Helper: Create work entry from completed complaint
exports.createWorkFromComplaint = async (complaint, sarpanchId) => {
  try {
    const work = new Work({
      complaint: complaint._id,
      sarpanch: sarpanchId,
      village: complaint.village,
      title: `Work for: ${complaint.title}`,
      description: complaint.description,
      actionTaken: 'Work completed as per complaint requirements',
      beforePhotos: complaint.photos,
      afterPhotos: [], // Sarpanch will upload these
      costIncurred: complaint.estimatedCost || 0,
      completionDate: new Date(),
      status: 'pending_voting'
    });
    
    await work.save();
    
    // Update complaint with work reference
    complaint.work = work._id;
    await complaint.save();
    
    return work;
  } catch (error) {
    console.error('Create work error:', error);
    throw error;
  }
};