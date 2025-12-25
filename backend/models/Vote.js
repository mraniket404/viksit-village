const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  work: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Work',
    required: true
  },
  village: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Village',
    required: true
  },
  voteType: {
    type: String,
    enum: ['approve', 'reject'],
    required: true
  },
  ratings: {
    quality: {
      type: Number,
      min: 1,
      max: 5
    },
    completeness: {
      type: Number,
      min: 1,
      max: 5
    },
    durability: {
      type: Number,
      min: 1,
      max: 5
    },
    satisfaction: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  comment: {
    type: String,
    trim: true
  },
  photos: [{
    url: String,
    publicId: String
  }],
  isAnonymous: {
    type: Boolean,
    default: true
  },
  matchWithMajority: {
    type: Boolean
  },
  pointsEarned: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound unique index - One user can vote only once per work
voteSchema.index({ user: 1, work: 1 }, { unique: true });

// Indexes for queries
voteSchema.index({ work: 1, voteType: 1 });
voteSchema.index({ village: 1, createdAt: -1 });

module.exports = mongoose.model('Vote', voteSchema);