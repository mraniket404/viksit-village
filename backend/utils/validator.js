const { body, param, query, validationResult } = require('express-validator');

// Common validation rules
const Validators = {
  // Phone number validation
  phone: body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Please enter a valid phone number'),

  // OTP validation
  otp: body('otp')
    .trim()
    .notEmpty().withMessage('OTP is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must contain only numbers'),

  // Name validation
  name: body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]*$/).withMessage('Name can only contain letters and spaces'),

  // Email validation (optional)
  email: body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  // Complaint title validation
  complaintTitle: body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),

  // Complaint description validation
  complaintDescription: body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters'),

  // Category validation
  category: body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isIn(['infrastructure', 'water', 'electricity', 'cleanliness', 'education', 'health', 'other'])
    .withMessage('Invalid category'),

  // Location validation
  location: body('location')
    .trim()
    .notEmpty().withMessage('Location is required')
    .isLength({ min: 5, max: 500 }).withMessage('Location must be between 5 and 500 characters'),

  // Priority validation
  priority: body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),

  // Latitude validation
  latitude: body('latitude')
    .optional()
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),

  // Longitude validation
  longitude: body('longitude')
    .optional()
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),

  // Cost validation
  cost: body('costIncurred')
    .optional()
    .isFloat({ min: 0 }).withMessage('Cost must be a positive number'),

  // Rating validation (1-5)
  rating: (field) => body(field)
    .optional()
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),

  // Comment validation
  comment: body('comment')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters'),

  // Status validation
  status: body('status')
    .optional()
    .isIn(['pending', 'assigned', 'in_progress', 'completed', 'rejected'])
    .withMessage('Invalid status'),

  // Vote type validation
  voteType: body('voteType')
    .trim()
    .notEmpty().withMessage('Vote type is required')
    .isIn(['approve', 'reject']).withMessage('Invalid vote type'),

  // Pagination validation
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
      .toInt()
  ],

  // Search validation
  search: query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search query cannot exceed 100 characters'),

  // ID parameter validation
  idParam: param('id')
    .trim()
    .notEmpty().withMessage('ID is required')
    .isMongoId().withMessage('Invalid ID format'),

  // Work ID validation
  workIdParam: param('workId')
    .trim()
    .notEmpty().withMessage('Work ID is required')
    .isMongoId().withMessage('Invalid Work ID format'),

  // Complaint ID validation
  complaintIdParam: param('complaintId')
    .trim()
    .notEmpty().withMessage('Complaint ID is required')
    .isMongoId().withMessage('Invalid Complaint ID format'),
};

// Validation result handler
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// Validation chains for specific routes
const ValidationChains = {
  // Auth validation
  login: [
    Validators.phone,
    validate
  ],

  verifyOTP: [
    Validators.phone,
    Validators.otp,
    validate
  ],

  updateProfile: [
    Validators.name,
    body('ward')
      .optional()
      .trim()
      .isLength({ max: 50 }).withMessage('Ward cannot exceed 50 characters'),
    body('address')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Address cannot exceed 500 characters'),
    validate
  ],

  // Complaint validation
  submitComplaint: [
    Validators.complaintTitle,
    Validators.complaintDescription,
    Validators.category,
    Validators.location,
    Validators.priority,
    Validators.latitude,
    Validators.longitude,
    body('estimatedCost')
      .optional()
      .isFloat({ min: 0 }).withMessage('Estimated cost must be a positive number'),
    body('estimatedTime')
      .optional()
      .isInt({ min: 1 }).withMessage('Estimated time must be a positive number'),
    validate
  ],

  // Voting validation
  submitVote: [
    Validators.voteType,
    body('ratings.quality')
      .optional()
      .isInt({ min: 1, max: 5 }).withMessage('Quality rating must be between 1 and 5'),
    body('ratings.completeness')
      .optional()
      .isInt({ min: 1, max: 5 }).withMessage('Completeness rating must be between 1 and 5'),
    body('ratings.durability')
      .optional()
      .isInt({ min: 1, max: 5 }).withMessage('Durability rating must be between 1 and 5'),
    body('ratings.satisfaction')
      .optional()
      .isInt({ min: 1, max: 5 }).withMessage('Satisfaction rating must be between 1 and 5'),
    Validators.comment,
    validate
  ],

  // Work submission validation (for sarpanch)
  submitWork: [
    Validators.complaintIdParam,
    body('actionTaken')
      .trim()
      .notEmpty().withMessage('Action taken is required')
      .isLength({ min: 10, max: 2000 }).withMessage('Action taken must be between 10 and 2000 characters'),
    Validators.cost,
    body('completionDate')
      .notEmpty().withMessage('Completion date is required')
      .isISO8601().withMessage('Invalid date format'),
    validate
  ],

  // Update status validation
  updateStatus: [
    Validators.status,
    body('remarks')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Remarks cannot exceed 500 characters'),
    validate
  ]
};

module.exports = {
  Validators,
  ValidationChains,
  validate
};