const mongoose = require('mongoose');

const villageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  district: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  population: {
    type: Number,
    required: true
  },
  sarpanch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rating: {
    type: Number,
    default: 3.0,
    min: 1,
    max: 5
  },
  categoryRatings: {
    infrastructure: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    },
    water: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    },
    cleanliness: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    },
    electricity: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    },
    education: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    },
    health: {
      type: Number,
      default: 3.0,
      min: 1,
      max: 5
    }
  },
  stats: {
    totalComplaints: {
      type: Number,
      default: 0
    },
    resolvedComplaints: {
      type: Number,
      default: 0
    },
    totalWorks: {
      type: Number,
      default: 0
    },
    approvedWorks: {
      type: Number,
      default: 0
    },
    communityApprovalRate: {
      type: Number,
      default: 0
    },
    averageVoterParticipation: {
      type: Number,
      default: 0
    }
  },
  leaderboard: {
    rank: {
      type: Number,
      default: 0
    },
    score: {
      type: Number,
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  settings: {
    votingDuration: {
      type: Number,
      default: 7 // days
    },
    minApprovalRate: {
      type: Number,
      default: 70 // percentage
    },
    minVotesRequired: {
      type: Number,
      default: 50
    }
  }
}, {
  timestamps: true
});

// Indexes
villageSchema.index({ code: 1 }, { unique: true });
villageSchema.index({ rating: -1 });
villageSchema.index({ 'leaderboard.rank': 1 });

module.exports = mongoose.model('Village', villageSchema);