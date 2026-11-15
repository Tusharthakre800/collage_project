const User = require('../models/User');
const File = require('../models/File');
const AuditLog = require('../models/AuditLog');
const notificationService = require('../services/notificationService');
const { AppError } = require('../middleware/errorHandler');
const { catchAsync } = require('../middleware/errorHandler');

/**
 * Get admin dashboard statistics
 * @route GET /api/admin/dashboard
 * @access Private (Admin only)
 */
exports.getDashboardStats = catchAsync(async (req, res, next) => {
  // Total registered users
  const totalUsers = await User.countDocuments();
  
  // Active users (not blocked, isActive = true)
  const activeUsers = await User.countDocuments({ isBlocked: false, isActive: true });
  
  // Blocked users
  const blockedUsers = await User.countDocuments({ isBlocked: true });
  
  // Online users
  const onlineUsers = await User.countDocuments({ isOnline: true });
  
  // Total storage consumption (sum of storageUsed across all users)
  const storageAgg = await User.aggregate([
    { $group: { _id: null, totalUsed: { $sum: '$storageUsed' }, totalAllocated: { $sum: '$storageLimit' } } }
  ]);
  const totalStorageUsed = storageAgg[0]?.totalUsed || 0;
  const totalStorageAllocated = storageAgg[0]?.totalAllocated || 0;
  
  // File statistics
  const fileStats = await File.aggregate([
    { $group: { 
      _id: null, 
      totalFiles: { $sum: 1 },
      totalFileSize: { $sum: '$size' },
      totalDownloads: { $sum: '$downloadCount' || 0 }
    }}
  ]);
  const totalFiles = fileStats[0]?.totalFiles || 0;
  const totalFileSize = fileStats[0]?.totalFileSize || 0;
  const totalDownloads = fileStats[0]?.totalDownloads || 0;
  
  // Upload statistics (files created in last 24h, 7d, 30d)
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  const uploadsLast24h = await File.countDocuments({ createdAt: { $gte: last24h } });
  const uploadsLast7d = await File.countDocuments({ createdAt: { $gte: last7d } });
  const uploadsLast30d = await File.countDocuments({ createdAt: { $gte: last30d } });
  
  // Security events (failed login attempts, etc.) - placeholder for now
  const securityEvents = 0;
  
  // Admin activity logs (last 10)
  const recentAdminActivity = await AuditLog.find()
    .populate('adminId', 'name email')
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  
  // Storage usage by tier
  const storageByTier = await User.aggregate([
    {
      $group: {
        _id: {
          $cond: [
            { $eq: ['$additionalStorage', 0] },
            'base_300mb',
            'with_additional'
          ]
        },
        count: { $sum: 1 },
        totalAllocated: { $sum: '$storageLimit' },
        totalUsed: { $sum: '$storageUsed' }
      }
    }
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      users: {
        total: totalUsers,
        active: activeUsers,
        blocked: blockedUsers,
        online: onlineUsers,
      },
      storage: {
        totalUsed: totalStorageUsed,
        totalAllocated: totalStorageAllocated,
        usagePercent: totalStorageAllocated > 0 
          ? Math.min(100, (totalStorageUsed / totalStorageAllocated) * 100).toFixed(2)
          : 0,
        byTier: storageByTier,
      },
      files: {
        total: totalFiles,
        totalSize: totalFileSize,
        totalDownloads,
        uploads: {
          last24h: uploadsLast24h,
          last7d: uploadsLast7d,
          last30d: uploadsLast30d,
        },
      },
      security: {
        events: securityEvents,
      },
      adminActivity: recentAdminActivity,
    },
  });
});

/**
 * Get all users with pagination and filters
 * @route GET /api/admin/users
 * @access Private (Admin only)
 */
exports.getAllUsers = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  
  // Build filter
  const filter = {};
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  if (req.query.status === 'active') filter.isBlocked = false;
  if (req.query.status === 'blocked') filter.isBlocked = true;
  if (req.query.role) filter.role = req.query.role;
  if (req.query.online === 'true') filter.isOnline = true;
  if (req.query.online === 'false') filter.isOnline = false;
  
  // Build sort
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortOrder };
  
  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -passwordHistory -resetToken -resetTokenExpiry -activeSessions')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  
  // Add computed fields
  const usersWithExtras = users.map(user => ({
    ...user,
    availableStorage: Math.max(0, user.storageLimit - user.storageUsed),
    storageUsagePercent: user.storageLimit > 0 
      ? Math.min(100, (user.storageUsed / user.storageLimit) * 100).toFixed(2)
      : 0,
    lastSeenAgo: user.lastSeen ? getTimeAgo(user.lastSeen) : 'Never',
    lastLoginAgo: user.lastLogin ? getTimeAgo(user.lastLogin) : 'Never',
  }));
  
  res.status(200).json({
    success: true,
    data: {
      users: usersWithExtras,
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
 * Get single user details
 * @route GET /api/admin/users/:id
 * @access Private (Admin only)
 */
exports.getUserDetails = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id)
    .select('-password -passwordHistory -resetToken -resetTokenExpiry')
    .populate('blockedBy', 'name email')
    .lean();
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }
  
  // Get user's files
  const files = await File.find({ userId: user._id })
    .select('originalName displayName size mimeType createdAt downloadCount')
    .sort({ createdAt: -1 })
    .lean();
  
  // Get audit logs for this user
  const auditLogs = await AuditLog.find({ userId: user._id })
    .populate('adminId', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  
  res.status(200).json({
    success: true,
    data: {
      user: {
        ...user,
        availableStorage: Math.max(0, user.storageLimit - user.storageUsed),
        storageUsagePercent: user.storageLimit > 0 
          ? Math.min(100, (user.storageUsed / user.storageLimit) * 100).toFixed(2)
          : 0,
        lastSeenAgo: user.lastSeen ? getTimeAgo(user.lastSeen) : 'Never',
        lastLoginAgo: user.lastLogin ? getTimeAgo(user.lastLogin) : 'Never',
        activeSessionCount: user.activeSessions?.length || 0,
      },
      files,
      auditLogs,
    },
  });
});

/**
 * Update user status (block/unblock)
 * @route PATCH /api/admin/users/:id/status
 * @access Private (Admin only)
 */
exports.updateUserStatus = catchAsync(async (req, res, next) => {
  const { isBlocked, blockReason } = req.body;
  
  if (typeof isBlocked !== 'boolean') {
    return next(new AppError('isBlocked must be a boolean', 400));
  }
  
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }
  
  // PROTECT SUPER ADMIN: Cannot be modified via admin APIs
  if (user.role === 'superadmin') {
    return next(new AppError('Cannot modify Super Admin account through this endpoint', 403));
  }
  
  // Prevent admin from blocking themselves
  if (user._id.toString() === req.userId.toString()) {
    return next(new AppError('You cannot block yourself', 400));
  }
  
  const previousStatus = user.isBlocked;
  
  user.isBlocked = isBlocked;
  user.blockedAt = isBlocked ? new Date() : null;
  user.blockedBy = isBlocked ? req.userId : null;
  user.blockReason = isBlocked ? (blockReason || '') : null;
  
  await user.save();
  
  // If blocked, revoke all sessions
  if (isBlocked) {
    user.activeSessions = [];
    await user.save({ validateBeforeSave: false });
    
    // Notify via Socket.IO to revoke sessions
    const socketService = require('../services/socketService');
    socketService.sendToUser(user._id, 'session:revoked', {
      reason: 'Account blocked by admin',
      timestamp: new Date(),
    });
  }
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: user._id,
    action: isBlocked ? 'user_block' : 'user_unblock',
    reason: blockReason || (isBlocked ? 'User blocked by admin' : 'User unblocked by admin'),
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });

  if (previousStatus !== isBlocked) {
    await notificationService.recordAccountStatusChange({
      user,
      admin: req.user,
      isBlocked,
      reason: blockReason || '',
    });
  }

  res.status(200).json({
    success: true,
    message: `User ${isBlocked ? 'blocked' : 'unblocked'} successfully`,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isBlocked: user.isBlocked,
        blockedAt: user.blockedAt,
        blockedBy: user.blockedBy,
        blockReason: user.blockReason,
      },
    },
  });
});

/**
 * Update user role
 * @route PATCH /api/admin/users/:id/role
 * @access Private (Admin only)
 * Note: Only Super Admin can promote to admin. Regular admins can only demote to user.
 */
exports.updateUserRole = catchAsync(async (req, res, next) => {
  const { role } = req.body;
  
  if (!['user', 'admin'].includes(role)) {
    return next(new AppError('Invalid role. Must be "user" or "admin"', 400));
  }
  
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }
  
  // PROTECT SUPER ADMIN: Cannot be modified via admin APIs
  if (user.role === 'superadmin') {
    return next(new AppError('Cannot modify Super Admin account through this endpoint', 403));
  }
  
  // Prevent admin from changing their own role
  if (user._id.toString() === req.userId.toString()) {
    return next(new AppError('You cannot change your own role', 400));
  }
  
  // Only Super Admin can promote to admin
  if (role === 'admin' && req.user.role !== 'superadmin') {
    return next(new AppError('Only Super Admin can promote users to administrator', 403));
  }
  
  const previousRole = user.role;
  user.role = role;
  await user.save();
  
  // If demoted from admin to user, revoke sessions
  if (previousRole === 'admin' && role === 'user') {
    user.activeSessions = [];
    await user.save({ validateBeforeSave: false });
    
    // Notify via Socket.IO
    const socketService = require('../services/socketService');
    socketService.sendToUser(user._id, 'session:revoked', {
      reason: 'Administrator privileges revoked',
      timestamp: new Date(),
    });
  }
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: user._id,
    action: 'role_change',
    reason: `Role changed from ${previousRole} to ${role}`,
    metadata: { previousRole, newRole: role },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  res.status(200).json({
    success: true,
    message: `User role updated to ${role}`,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

/**
 * Update user's additional storage allocation
 * @route PATCH /api/admin/users/:id/storage
 * @access Private (Admin only)
 */
exports.updateUserStorage = catchAsync(async (req, res, next) => {
  const { additionalStorage, reason } = req.body;
  
  const MAX_ADDITIONAL_STORAGE = 200 * 1024 * 1024; // 200 MB
  const DEFAULT_STORAGE_LIMIT = 300 * 1024 * 1024; // 300 MB
  
  // Validate additionalStorage
  if (typeof additionalStorage !== 'number') {
    return next(new AppError('additionalStorage must be a number (in bytes)', 400));
  }
  
  if (additionalStorage < 0) {
    return next(new AppError('additionalStorage cannot be negative', 400));
  }
  
  if (additionalStorage > MAX_ADDITIONAL_STORAGE) {
    return next(new AppError(`additionalStorage cannot exceed ${MAX_ADDITIONAL_STORAGE} bytes (200 MB)`, 400));
  }
  
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }
  
  // PROTECT SUPER ADMIN: Cannot be modified via admin APIs
  if (user.role === 'superadmin') {
    return next(new AppError('Cannot modify Super Admin account through this endpoint', 403));
  }
  
  const previousAdditionalStorage = user.additionalStorage || 0;
  const previousStorageLimit = user.storageLimit;
  
  // Check if reducing storage below current usage
  const newStorageLimit = DEFAULT_STORAGE_LIMIT + additionalStorage;
  if (newStorageLimit < user.storageUsed) {
    return next(new AppError(
      `Cannot reduce storage allocation below current usage (${user.storageUsed} bytes). ` +
      `User is currently using ${formatBytes(user.storageUsed)}.`,
      400
    ));
  }
  
  user.additionalStorage = additionalStorage;
  user.storageLimit = newStorageLimit;
  await user.save();
  
  // Log the action
  await AuditLog.create({
    adminId: req.userId,
    userId: user._id,
    action: additionalStorage > previousAdditionalStorage ? 'storage_increase' : 'storage_decrease',
    previousAllocation: previousStorageLimit,
    newAllocation: newStorageLimit,
    reason: reason || `Additional storage changed from ${formatBytes(previousAdditionalStorage)} to ${formatBytes(additionalStorage)}`,
    metadata: {
      previousAdditionalStorage,
      newAdditionalStorage: additionalStorage,
      previousTotalLimit: previousStorageLimit,
      newTotalLimit: newStorageLimit,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });

  await notificationService.recordStorageAllocationChange({
    user,
    admin: req.user,
    previousLimit: previousStorageLimit,
    newLimit: newStorageLimit,
    reason: reason || '',
  });
  
  res.status(200).json({
    success: true,
    message: 'Storage allocation updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        additionalStorage: user.additionalStorage,
        storageLimit: user.storageLimit,
        storageUsed: user.storageUsed,
        availableStorage: user.storageLimit - user.storageUsed,
        storageUsagePercent: user.storageLimit > 0 
          ? Math.min(100, (user.storageUsed / user.storageLimit) * 100).toFixed(2)
          : 0,
      },
    },
  });
});

/**
 * Get storage audit logs
 * @route GET /api/admin/audit-logs
 * @access Private (Admin only)
 */
exports.getAuditLogs = catchAsync(async (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;
  
  const filter = {};
  if (req.query.action) filter.action = req.query.action;
  if (req.query.userId) filter.userId = req.query.userId;
  if (req.query.adminId) filter.adminId = req.query.adminId;
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }
  
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('adminId', 'name email')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      logs,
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
 * Get online users
 * @route GET /api/admin/online-users
 * @access Private (Admin only)
 */
exports.getOnlineUsers = catchAsync(async (req, res, next) => {
  const users = await User.find({ isOnline: true })
    .select('name email lastSeen lastLogin activeSessions isOnline')
    .lean();
  
  const usersWithStatus = users.map(user => ({
    ...user,
    lastSeenAgo: getTimeAgo(user.lastSeen),
    activeSessionCount: user.activeSessions?.length || 0,
    devices: user.activeSessions?.map(s => ({
      sessionId: s.sessionId,
      deviceInfo: s.deviceInfo,
      ipAddress: s.ipAddress,
      connectedAt: s.connectedAt,
      lastHeartbeat: s.lastHeartbeat,
    })) || [],
  }));
  
  res.status(200).json({
    success: true,
    data: {
      users: usersWithStatus,
      count: users.length,
    },
  });
});

/**
 * Get user's storage info (for user panel)
 * @route GET /api/user/storage-info
 * @access Private (Authenticated user)
 */
exports.getUserStorageInfo = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.userId)
    .select('storageLimit storageUsed additionalStorage')
    .lean();
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }
  
  res.status(200).json({
    success: true,
    data: {
      totalAllocated: user.storageLimit,
      used: user.storageUsed,
      available: Math.max(0, user.storageLimit - user.storageUsed),
      usagePercent: user.storageLimit > 0 
        ? Math.min(100, (user.storageUsed / user.storageLimit) * 100).toFixed(2)
        : 0,
      additionalStorage: user.additionalStorage || 0,
      baseStorage: 300 * 1024 * 1024, // 300 MB
    },
  });
});

/**
 * Helper: Format bytes to human readable
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Helper: Get time ago string
 */
function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(date).toLocaleDateString();
}