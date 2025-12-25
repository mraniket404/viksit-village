const User = require('../models/User');
const Village = require('../models/Village');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Hash OTP for storage
const hashOTP = (otp) => {
  return crypto.createHash('sha256').update(otp).digest('hex');
};

// Compare OTP
const compareOTP = (storedHash, inputOTP) => {
  const inputHash = crypto.createHash('sha256').update(inputOTP).digest('hex');
  return storedHash === inputHash;
};

// Login/Send OTP
exports.login = async (req, res) => {
  try {
    const { phone } = req.body;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }
    
    // Format phone number (remove +91 if present)
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
      formattedPhone = formattedPhone.substring(2);
    }
    
    // Find or create user
    let user = await User.findOne({ phone: formattedPhone });
    
    if (!user) {
      // For first-time users, assign to default village
      const defaultVillage = await Village.findOne({ code: 'AMP001' });
      if (!defaultVillage) {
        // Create default village if not exists
        const newVillage = new Village({
          name: 'Amarapur',
          code: 'AMP001',
          district: 'Sample District',
          state: 'Sample State',
          population: 1000
        });
        await newVillage.save();
        
        user = new User({
          phone: formattedPhone,
          village: newVillage._id,
          isVerified: false,
          role: 'villager'
        });
      } else {
        user = new User({
          phone: formattedPhone,
          village: defaultVillage._id,
          isVerified: false,
          role: 'villager'
        });
      }
    }
    
    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    // Hash and store OTP
    user.otp = {
      code: hashOTP(otp),
      expiresAt
    };
    
    await user.save();
    
    // Log OTP to console (for development)
    console.log(`📱 OTP for ${formattedPhone}: ${otp}`);
    console.log(`⏰ OTP expires at: ${expiresAt}`);
    
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      phone: user.phone,
      expiresIn: '10 minutes'
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending OTP',
      error: error.message
    });
  }
};

// Verify OTP
exports.verifyOTP = async (req, res) => {
  try {
    let { phone, otp } = req.body;
    
    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Phone and OTP are required'
      });
    }
    
    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
      formattedPhone = formattedPhone.substring(2);
    }
    
    // Find user
    const user = await User.findOne({ phone: formattedPhone });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Check if OTP exists and is not expired
    if (!user.otp || !user.otp.code) {
      return res.status(400).json({
        success: false,
        message: 'OTP not requested or expired'
      });
    }
    
    // Check if OTP is expired
    if (new Date() > new Date(user.otp.expiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired'
      });
    }
    
    // Verify OTP
    const isMatch = compareOTP(user.otp.code, otp);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }
    
    // OTP verified successfully
    user.isVerified = true;
    user.otp = undefined;
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token
    const token = generateToken(user._id);
    
    // Get village info
    const village = await Village.findById(user.village)
      .select('name code rating population');
    
    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      token,
      user: {
        id: user._id,
        phone: user.phone,
        name: user.name,
        role: user.role,
        village: user.village,
        communityPoints: user.communityPoints,
        ward: user.ward,
        address: user.address
      },
      village: village || null
    });
    
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying OTP',
      error: error.message
    });
  }
};

// Get current user profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-otp -__v')
      .populate('village', 'name code rating');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.status(200).json({
      success: true,
      user
    });
    
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching profile',
      error: error.message
    });
  }
};

// Update profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, ward, address } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (name) user.name = name;
    if (ward) user.ward = ward;
    if (address) user.address = address;
    
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        ward: user.ward,
        address: user.address
      }
    });
    
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: error.message
    });
  }
};

// Logout
exports.logout = async (req, res) => {
  try {
    // In a stateless JWT system, we just clear the token on client side
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Error logging out',
      error: error.message
    });
  }
};