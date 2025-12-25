const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    trim: true,
    match: [/^\d{10}$/, 'Please enter a valid 10-digit phone number']
  },
  name: {
    type: String,
    trim: true,
    default: ''
  },
  role: {
    type: String,
    enum: ['villager', 'sarpanch', 'admin'],
    default: 'villager'
  },
  village: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Village',
    required: true
  },
  ward: {
    type: String,
    default: ''
  },
  address: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  otp: {
    code: String,
    expiresAt: Date
  },
  communityPoints: {
    type: Number,
    default: 0
  },
  totalVotes: {
    type: Number,
    default: 0
  },
  votingAccuracy: {
    type: Number,
    default: 0
  },
  badges: [{
    name: String,
    icon: String,
    earnedAt: {
      type: Date,
      default: Date.now
    }
  }],
  fcmToken: {
    type: String
  },
  lastLogin: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted phone
userSchema.virtual('formattedPhone').get(function() {
  return `+91 ${this.phone.substring(0, 5)} ${this.phone.substring(5)}`;
});

// Indexes
userSchema.index({ phone: 1 }, { unique: true });
userSchema.index({ village: 1, role: 1 });
userSchema.index({ communityPoints: -1 });
userSchema.index({ isActive: 1 });

module.exports = mongoose.model('User', userSchema);