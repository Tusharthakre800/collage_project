const express = require('express');
const adminController = require('../controllers/adminController');
const supportController = require('../controllers/supportController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorizeAdmin);

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get admin dashboard statistics
 * @access  Private (Admin only)
 */
router.get('/dashboard', catchAsync(adminController.getDashboardStats));

/**
 * @route   GET /api/admin/users
 * @desc    Get all users with pagination and filters
 * @access  Private (Admin only)
 */
router.get('/users', catchAsync(adminController.getAllUsers));

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get single user details
 * @access  Private (Admin only)
 */
router.get('/users/:id', catchAsync(adminController.getUserDetails));

/**
 * @route   PATCH /api/admin/users/:id/status
 * @desc    Update user status (block/unblock)
 * @access  Private (Admin only)
 */
router.patch('/users/:id/status', catchAsync(adminController.updateUserStatus));

/**
 * @route   PATCH /api/admin/users/:id/role
 * @desc    Update user role
 * @access  Private (Admin only)
 */
router.patch('/users/:id/role', catchAsync(adminController.updateUserRole));

/**
 * @route   PATCH /api/admin/users/:id/storage
 * @desc    Update user's additional storage allocation
 * @access  Private (Admin only)
 */
router.patch('/users/:id/storage', catchAsync(adminController.updateUserStorage));

/**
 * @route   GET /api/admin/audit-logs
 * @desc    Get storage audit logs
 * @access  Private (Admin only)
 */
router.get('/audit-logs', catchAsync(adminController.getAuditLogs));

/**
 * @route   GET /api/admin/support
 * @desc    Get all support tickets for admin review
 * @access  Private (Admin only)
 */
router.get('/support', catchAsync(supportController.getAllTickets));

/**
 * @route   GET /api/admin/support/:id
 * @desc    Get a support ticket in detail for admin review
 * @access  Private (Admin only)
 */
router.get('/support/:id', catchAsync(supportController.getTicketDetailsAdmin));

/**
 * @route   PATCH /api/admin/support/:id/reply
 * @desc    Reply to a support ticket
 * @access  Private (Admin only)
 */
router.patch('/support/:id/reply', catchAsync(supportController.replyToTicket));

/**
 * @route   PATCH /api/admin/support/:id/status
 * @desc    Update support ticket status
 * @access  Private (Admin only)
 */
router.patch('/support/:id/status', catchAsync(supportController.updateTicketStatus));

/**
 * @route   PATCH /api/admin/support/:id/storage
 * @desc    Approve or reject a storage increase request
 * @access  Private (Admin only)
 */
router.patch('/support/:id/storage', catchAsync(supportController.handleStorageDecision));

/**
 * @route   GET /api/admin/online-users
 * @desc    Get online users
 * @access  Private (Admin only)
 */
router.get('/online-users', catchAsync(adminController.getOnlineUsers));

/**
 * @route   GET /api/user/storage-info
 * @desc    Get current user's storage info (for user panel)
 * @access  Private (Authenticated user)
 */
router.get('/user/storage-info', authenticate, catchAsync(adminController.getUserStorageInfo));

module.exports = router;