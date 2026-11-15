const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const crypto = require('crypto');
const { AppError } = require('../middleware/errorHandler');
const { catchAsync } = require('../middleware/errorHandler');
const { sendAdminCredentialsEmail } = require('../services/emailService');

/**
 * Generate secure temporary password
 * @returns {string} Temporary password (16 chars with all requirements)
 */
const generateTempPassword = () => {
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowercase = 'abcdefghijkmnpqrstuvwxyz';
  const numbers = '23456789';
  const special = '!@#$%^&*';
  
  let password = '';
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];
  
  const allChars = uppercase + lowercase + numbers + special;
  for (let i = 4; i < 16; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }
  
  // Shuffle
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

/**
 * Validate email format
 * @param {string} email 
 * @returns {boolean}
 */
const isValidEmail = (email) => {
  return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
};

/**
 * Create new administrator (Super Admin only)
 * @route POST /api/superadmin/admins
 * @access Private (Super Admin only)
 */
exports.createAdmin = catchAsync(async (req, res, next) => {
  const { email, name, sendEmail = true } = req.body;
  
  // Validation
  if (!email || !name) {
    return next(new AppError('Email and name are required', 400));
  }
  
  if (!isValidEmail(email)) {
    return next(new AppError('Please provide a valid email address', 400));
  }
  
  if (name.length > 50) {
    return next(new AppError('Name cannot exceed 50 characters', 400));
  }
  
  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('User with this email already exists', 400));
  }
  
  // Generate temporary password
  const tempPassword = generateTempPassword();
  
  // Create admin user
  const admin = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    password: tempPassword,
    role: 'admin',
    isActive: true,
    isBlocked: false,
    createdBy: req.userId, // Super Admin's ID
    mustChangePassword: true, // Force password change on first login
    storageLimit: 300 * 1024 * 1024,
    storageUsed: 0,
    additionalStorage: 0,
  });
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: admin._id,
    action: 'admin_create',
    reason: `Created new administrator: ${admin.name} (${admin.email})`,
    metadata: {
      adminName: admin.name,
      adminEmail: admin.email,
      tempPasswordGenerated: true,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  // Send credentials email if requested
  let emailSent = false;
  if (sendEmail) {
    try {
      await sendAdminCredentialsEmail(admin.email, admin.name, tempPassword);
      emailSent = true;
    } catch (emailError) {
      console.error('Failed to send admin credentials email:', emailError);
      // Don't fail the request, just log it
    }
  }
  
  // Remove password from response
  admin.password = undefined;
  
  res.status(201).json({
    success: true,
    message: 'Administrator created successfully',
    data: {
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive,
        isBlocked: admin.isBlocked,
        createdBy: admin.createdBy,
        mustChangePassword: admin.mustChangePassword,
        createdAt: admin.createdAt,
      },
      tempPassword: tempPassword, // Only returned once - Super Admin must save it
      emailSent,
      warning: 'Save the temporary password now. It will not be shown again.',
    },
  });
});

/**
 * List all administrators (Super Admin only)
 * @route GET /api/superadmin/admins
 * @access Private (Super Admin only)
 */
exports.listAdmins = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  
  const filter = { role: 'admin' };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'inactive') filter.isActive = false;
  if (req.query.status === 'blocked') filter.isBlocked = true;
  
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  
  const [admins, total] = await Promise.all([
    User.find(filter)
      .select('-password -passwordHistory -resetToken -resetTokenExpiry -activeSessions')
      .populate('createdBy', 'name email')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  
  // Add computed fields
  const adminsWithExtras = admins.map(admin => ({
    ...admin,
    createdByName: admin.createdBy?.name || 'Unknown',
    createdByEmail: admin.createdBy?.email || 'Unknown',
    mustChangePassword: admin.mustChangePassword,
  }));
  
  res.status(200).json({
    success: true,
    data: {
      admins: adminsWithExtras,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * Get administrator details (Super Admin only)
 * @route GET /api/superadmin/admins/:id
 * @access Private (Super Admin only)
 */
exports.getAdminDetails = catchAsync(async (req, res, next) => {
  const admin = await User.findOne({ _id: req.params.id, role: 'admin' })
    .select('-password -passwordHistory -resetToken -resetTokenExpiry -activeSessions')
    .populate('createdBy', 'name email')
    .lean();
  
  if (!admin) {
    return next(new AppError('Administrator not found', 404));
  }
  
  // Get audit logs for this admin
  const auditLogs = await AuditLog.find({ userId: admin._id })
    .populate('adminId', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  
  res.status(200).json({
    success: true,
    data: {
      admin: {
        ...admin,
        createdByName: admin.createdBy?.name || 'Unknown',
        createdByEmail: admin.createdBy?.email || 'Unknown',
      },
      auditLogs,
    },
  });
});

/**
 * Update administrator status (block/unblock/activate/deactivate) - Super Admin only
 * @route PATCH /api/superadmin/admins/:id/status
 * @access Private (Super Admin only)
 */
exports.updateAdminStatus = catchAsync(async (req, res, next) => {
  const { isActive, isBlocked, blockReason } = req.body;
  
  const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
  
  if (!admin) {
    return next(new AppError('Administrator not found', 404));
  }
  
  // Prevent Super Admin from blocking themselves (shouldn't happen but safety check)
  if (admin._id.toString() === req.userId.toString()) {
    return next(new AppError('You cannot modify your own status', 400));
  }
  
  const previousStatus = { isActive: admin.isActive, isBlocked: admin.isBlocked };
  const changes = [];
  
  if (typeof isActive === 'boolean' && isActive !== admin.isActive) {
    admin.isActive = isActive;
    changes.push(`Activated: ${!previousStatus.isActive} → ${isActive}`);
  }
  
  if (typeof isBlocked === 'boolean' && isBlocked !== admin.isBlocked) {
    admin.isBlocked = isBlocked;
    admin.blockedAt = isBlocked ? new Date() : null;
    admin.blockedBy = isBlocked ? req.userId : null;
    admin.blockReason = isBlocked ? (blockReason || '') : null;
    changes.push(`Blocked: ${!previousStatus.isBlocked} → ${isBlocked}`);
  }
  
  if (changes.length === 0) {
    return next(new AppError('No changes provided', 400));
  }
  
  await admin.save();
  
  // If blocked or deactivated, revoke all sessions
  if (admin.isBlocked || !admin.isActive) {
    admin.activeSessions = [];
    await admin.save({ validateBeforeSave: false });
    
    // Notify via Socket.IO to revoke sessions
    const socketService = require('../services/socketService');
    socketService.sendToUser(admin._id, 'session:revoked', {
      reason: admin.isBlocked ? 'Account blocked by Super Admin' : 'Account deactivated by Super Admin',
      timestamp: new Date(),
    });
  }
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: admin._id,
    action: admin.isBlocked ? 'admin_block' : (admin.isActive ? 'admin_activate' : 'admin_deactivate'),
    reason: blockReason || changes.join(', '),
    metadata: {
      previousStatus,
      newStatus: { isActive: admin.isActive, isBlocked: admin.isBlocked },
      changes,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  res.status(200).json({
    success: true,
    message: `Administrator status updated successfully`,
    data: {
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive,
        isBlocked: admin.isBlocked,
        blockedAt: admin.blockedAt,
        blockedBy: admin.blockedBy,
        blockReason: admin.blockReason,
      },
    },
  });
});

/**
 * Delete administrator (Super Admin only)
 * @route DELETE /api/superadmin/admins/:id
 * @access Private (Super Admin only)
 */
exports.deleteAdmin = catchAsync(async (req, res, next) => {
  const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
  
  if (!admin) {
    return next(new AppError('Administrator not found', 404));
  }
  
  // Prevent Super Admin from deleting themselves
  if (admin._id.toString() === req.userId.toString()) {
    return next(new AppError('You cannot delete your own account', 400));
  }
  
  const adminName = admin.name;
  const adminEmail = admin.email;
  
  // Revoke all sessions first
  admin.activeSessions = [];
  await admin.save({ validateBeforeSave: false });
  
  // Notify via Socket.IO to revoke sessions
  const socketService = require('../services/socketService');
  socketService.sendToUser(admin._id, 'session:revoked', {
    reason: 'Account deleted by Super Admin',
    timestamp: new Date(),
  });
  
  // Delete the admin
  await User.findByIdAndDelete(admin._id);
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: admin._id,
    action: 'admin_delete',
    reason: `Deleted administrator: ${adminName} (${adminEmail})`,
    metadata: {
      deletedAdminName: adminName,
      deletedAdminEmail: adminEmail,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  res.status(200).json({
    success: true,
    message: 'Administrator deleted successfully',
  });
});

/**
 * Reset administrator password (Super Admin only)
 * @route POST /api/superadmin/admins/:id/reset-password
 * @access Private (Super Admin only)
 */
exports.resetAdminPassword = catchAsync(async (req, res, next) => {
  const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
  
  if (!admin) {
    return next(new AppError('Administrator not found', 404));
  }
  
  // Generate new temporary password
  const tempPassword = generateTempPassword();
  
  // Update password (will be hashed by pre-save hook)
  admin.password = tempPassword;
  admin.mustChangePassword = true;
  await admin.save();
  
  // Revoke all existing sessions
  admin.activeSessions = [];
  await admin.save({ validateBeforeSave: false });
  
  // Notify via Socket.IO
  const socketService = require('../services/socketService');
  socketService.sendToUser(admin._id, 'session:revoked', {
    reason: 'Password reset by Super Admin - please login with new temporary password',
    timestamp: new Date(),
  });
  
  // Send email with new credentials
  let emailSent = false;
  try {
    await sendAdminCredentialsEmail(admin.email, admin.name, tempPassword);
    emailSent = true;
  } catch (emailError) {
    console.error('Failed to send admin credentials email:', emailError);
  }
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: admin._id,
    action: 'admin_password_reset',
    reason: `Reset password for administrator: ${admin.name} (${admin.email})`,
    metadata: {
      tempPasswordGenerated: true,
      emailSent,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  res.status(200).json({
    success: true,
    message: 'Administrator password reset successfully',
    data: {
      tempPassword, // Only returned once
      emailSent,
      warning: 'Save the temporary password now. It will not be shown again.',
    },
  });
});

/**
 * Get Super Admin profile (for verification)
 * @route GET /api/superadmin/profile
 * @access Private (Super Admin only)
 */
exports.getSuperAdminProfile = catchAsync(async (req, res, next) => {
  const superAdmin = await User.findOne({ _id: req.userId, role: 'superadmin' })
    .select('-password -passwordHistory -resetToken -resetTokenExpiry -activeSessions')
    .lean();
  
  if (!superAdmin) {
    return next(new AppError('Super Admin not found', 404));
  }
  
  res.status(200).json({
    success: true,
    data: {
      superAdmin,
    },
  });
});

module.exports = {
  createAdmin: exports.createAdmin,
  listAdmins: exports.listAdmins,
  getAdminDetails: exports.getAdminDetails,
  updateAdminStatus: exports.updateAdminStatus,
  deleteAdmin: exports.deleteAdmin,
  resetAdminPassword: exports.resetAdminPassword,
  getSuperAdminProfile: exports.getSuperAdminProfile,
};