const express = require('express');
const multer = require('multer');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { createUserRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed. Allowed: JPG, JPEG, PNG, WebP'), false);
    }
  },
});

// Apply user-specific rate limiting
const uploadRateLimiter = createUserRateLimiter('profile-picture-upload', {
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 uploads per hour
  message: 'Too many profile picture uploads. Please try again later.',
});

const deleteRateLimiter = createUserRateLimiter('profile-picture-delete', {
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 deletes per hour
  message: 'Too many profile picture deletions. Please try again later.',
});

const profileRateLimiter = createUserRateLimiter('profile', {
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 requests per hour
  message: 'Too many profile requests. Please try again later.',
});

const profilePictureRateLimiter = createUserRateLimiter('profile-picture-get', {
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 200, // 200 requests per hour
  message: 'Too many profile picture requests. Please try again later.',
});

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/users/profile
 * @desc    Get user profile
 * @access  Private
 */
router.get('/profile', profileRateLimiter, catchAsync(userController.getProfile));

/**
 * @route   GET /api/users/profile-picture
 * @desc    Get profile picture image
 * @access  Private
 */
router.get('/profile-picture', profilePictureRateLimiter, catchAsync(userController.getProfilePicture));

/**
 * @route   POST /api/users/profile-picture
 * @desc    Upload or update profile picture
 * @access  Private
 */
router.post('/profile-picture', uploadRateLimiter, upload.single('profilePicture'), catchAsync(userController.uploadProfilePicture));

/**
 * @route   DELETE /api/users/profile-picture
 * @desc    Remove profile picture
 * @access  Private
 */
router.delete('/profile-picture', deleteRateLimiter, catchAsync(userController.removeProfilePicture));

module.exports = router;