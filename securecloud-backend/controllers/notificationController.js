const mongoose = require('mongoose');
const SecurityNotification = require('../models/SecurityNotification');
const { AppError } = require('../middleware/errorHandler');
const { catchAsync } = require('../middleware/errorHandler');

exports.getNotifications = catchAsync(async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 50);
  const notifications = await SecurityNotification.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  const unreadCount = await SecurityNotification.countDocuments({
    userId: req.userId,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: { notifications, unreadCount },
  });
});

exports.getUnreadCount = catchAsync(async (req, res) => {
  const unreadCount = await SecurityNotification.countDocuments({
    userId: req.userId,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: { unreadCount },
  });
});

exports.markAsRead = catchAsync(async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError('Invalid notification ID', 400));
  }

  const notification = await SecurityNotification.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { $set: { isRead: true } },
    { new: true, runValidators: true }
  ).lean();

  if (!notification) {
    return next(new AppError('Notification not found', 404));
  }

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
    data: { notification },
  });
});

exports.markAllAsRead = catchAsync(async (req, res) => {
  const result = await SecurityNotification.updateMany(
    { userId: req.userId, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    data: { modifiedCount: result.modifiedCount },
  });
});
