const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { 
  registerRateLimiter, 
  loginRateLimiter, 
  forgotPasswordRateLimiter, 
  resetPasswordRateLimiter 
} = require('../middleware/rateLimiter');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', registerRateLimiter, catchAsync(authController.register));

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', loginRateLimiter, catchAsync(authController.login));

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', authenticate, catchAsync(authController.getMe));

/**
 * @route   PATCH /api/auth/me
 * @desc    Update user profile
 * @access  Private
 */
router.patch('/me', authenticate, catchAsync(authController.updateMe));

/**
 * @route   PATCH /api/auth/change-password
 * @desc    Change password
 * @access  Private
 */
router.patch('/change-password', authenticate, catchAsync(authController.changePassword));

/**
 * @route   POST /api/auth/first-time-password-change
 * @desc    First-time password change for admin-created accounts
 * @access  Private
 */
router.post('/first-time-password-change', authenticate, catchAsync(authController.firstTimePasswordChange));

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal, optional server-side blacklist)
 * @access  Private
 */
router.post('/logout', authenticate, catchAsync(authController.logout));

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset link
 * @access  Public
 */
router.post('/forgot-password', forgotPasswordRateLimiter, catchAsync(authController.forgotPassword));

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Reset password with token
 * @access  Public
 */
router.post('/reset-password/:token', resetPasswordRateLimiter, catchAsync(authController.resetPassword));

module.exports = router;