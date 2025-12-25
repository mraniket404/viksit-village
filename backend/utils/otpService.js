const crypto = require('crypto');

class OTPService {
  // Generate random OTP
  static generateOTP(length = 6) {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * 10)];
    }
    return otp;
  }

  // Generate OTP hash for storage
  static generateOTPHash(otp) {
    return crypto.createHash('sha256').update(otp).digest('hex');
  }

  // Verify OTP
  static verifyOTP(storedHash, inputOTP) {
    const inputHash = crypto.createHash('sha256').update(inputOTP).digest('hex');
    return storedHash === inputHash;
  }

  // Generate OTP expiration time (default 10 minutes)
  static generateExpiryTime(minutes = 10) {
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + minutes);
    return expiry;
  }

  // Check if OTP is expired
  static isOTPExpired(expiryTime) {
    return new Date() > new Date(expiryTime);
  }

  // Format phone number for OTP
  static formatPhoneNumber(phone) {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '');
    
    // Add country code if missing
    if (cleaned.length === 10) {
      return `+91${cleaned}`;
    }
    
    return `+${cleaned}`;
  }

  // Generate OTP message
  static generateOTPMessage(otp, appName = 'Gram Samadhan') {
    return `Your ${appName} verification code is: ${otp}. This code expires in 10 minutes.`;
  }

  // Generate resend OTP cooldown (2 minutes)
  static getResendCooldown() {
    return 2 * 60 * 1000; // 2 minutes in milliseconds
  }

  // Generate OTP for testing
  static generateTestOTP() {
    if (process.env.NODE_ENV === 'development') {
      return '123456';
    }
    return this.generateOTP();
  }
}

module.exports = OTPService;