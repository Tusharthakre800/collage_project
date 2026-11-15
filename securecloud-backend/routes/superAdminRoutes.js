const express = require('express');
const superAdminController = require('../controllers/superAdminController');
const { authenticate } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

// All superadmin routes require authentication and superadmin role
router.use(authenticate);
router.use((req, res, next) => {
  if (!req.user || req.user.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Super Admin privileges required.',
    });
  }
  next();
});

/**
 * @route   GET /api/superadmin/profile
 * @desc    Get Super Admin profile
 * @access  Private (Super Admin only)
 */
router.get('/profile', catchAsync(superAdminController.getSuperAdminProfile));

/**
 * @route   POST /api/superadmin/admins
 * @desc    Create new administrator
 * @access  Private (Super Admin only)
 */
router.post('/admins', catchAsync(superAdminController.createAdmin));

/**
 * @route   GET /api/superadmin/admins
 * @desc    List all administrators
 * @access  Private (Super Admin only)
 */
router.get('/admins', catchAsync(superAdminController.listAdmins));

/**
 * @route   GET /api/superadmin/admins/:id
 * @desc    Get administrator details
 * @access  Private (Super Admin only)
 */
router.get('/admins/:id', catchAsync(superAdminController.getAdminDetails));

/**
 * @route   PATCH /api/superadmin/admins/:id/status
 * @desc    Update administrator status (block/unblock/activate/deactivate)
 * @access  Private (Super Admin only)
 */
router.patch('/admins/:id/status', catchAsync(superAdminController.updateAdminStatus));

/**
 * @route   DELETE /api/superadmin/admins/:id
 * @desc    Delete administrator
 * @access  Private (Super Admin only)
 */
router.delete('/admins/:id', catchAsync(superAdminController.deleteAdmin));

/**
 * @route   POST /api/superadmin/admins/:id/reset-password
 * @desc    Reset administrator password
 * @access  Private (Super Admin only)
 */
router.post('/admins/:id/reset-password', catchAsync(superAdminController.resetAdminPassword));

module.exports = router;