const mongoose = require('mongoose');

const workSchema = new mongoose.Schema({
  complaint: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint',
    required: true
  },
  sarpanch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  village: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Village',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  actionTaken: {
    type: String,
    required: true
  },
  beforePhotos: [{
    url: String,
    publicId: String
  }],
  afterPhotos: [{
    url: String,
    publicId: String
  }],
  costIncurred: {
    type: Number,
    required: true
  },
  completionDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending_voting', 'voting_in_progress', 'community_approved', 'community_rejected', 'work_redone'],
    default: 'pending_voting'
  },
  voting: {
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: {
      type: Date,
      default: () => new Date(+new Date() + 7*24*60*60*1000) // 7 days
    },
    requiredVotes: {
      type: Number,
      default: 50
    },
    requiredApprovalRate: {
      type: Number,
      default: 70
    }
  },
  results: {
    totalVotes: {
      type: Number,
      default: 0
    },
    approveVotes: {
      type: Number,
      default: 0
    },
    rejectVotes: {
      type: Number,
      default: 0
    },
    approvalRate: {
      type: Number,
      default: 0
    },
    averageRatings: {
      quality: Number,
      completeness: Number,
      durability: Number,
      satisfaction: Number
    },
    finalizedAt: Date
  },
  villageImpact: {
    ratingIncrease: Number,
    categoryImpacts: [{
      category: String,
      increase: Number
    }]
  },
  redoInfo: {
    required: {
      type: Boolean,
      default: false
    },
    reason: String,
    deadline: Date,
    completed: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Indexes
workSchema.index({ village: 1, status: 1 });
workSchema.index({ sarpanch: 1 });
workSchema.index({ 'voting.endDate': 1 });
workSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Work', workSchema);