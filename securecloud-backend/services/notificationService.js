const SecurityNotification = require('../models/SecurityNotification');
const socketService = require('./socketService');

const FAILED_LOGIN_THRESHOLD = 5;
const FAILED_LOGIN_WINDOW_MS = 15 * 60 * 1000;

const toMegabytes = (bytes) => Number((bytes / (1024 * 1024)).toFixed(2));

exports.FAILED_LOGIN_THRESHOLD = FAILED_LOGIN_THRESHOLD;
exports.FAILED_LOGIN_WINDOW_MS = FAILED_LOGIN_WINDOW_MS;

exports.createNotification = async ({
  userId,
  type,
  title,
  message,
  severity = 'info',
  metadata = {},
  eventKey,
}) => {
  let notification;

  try {
    notification = await SecurityNotification.create({
      userId,
      type,
      title,
      message,
      severity,
      metadata,
      ...(eventKey ? { eventKey } : {}),
    });
  } catch (error) {
    if (error.code === 11000 && eventKey) {
      return null;
    }
    throw error;
  }

  socketService.sendToUser(userId, 'notification:new', notification.toJSON());
  return notification;
};

exports.recordStorageAllocationChange = async ({
  user,
  admin,
  previousLimit,
  newLimit,
  reason,
}) => {
  const difference = newLimit - previousLimit;
  if (difference === 0) return null;

  const action = difference > 0 ? 'increased' : 'decreased';
  const amount = toMegabytes(Math.abs(difference));
  const administrator = admin?.name || 'A SecureCloud administrator';

  return exports.createNotification({
    userId: user._id,
    type: 'storage_allocation_changed',
    title: `Storage allocation ${action}`,
    message: `${administrator} ${action} your storage allocation by ${amount} MB. Your total storage limit is now ${toMegabytes(newLimit)} MB.`,
    severity: 'info',
    metadata: {
      action,
      amountBytes: Math.abs(difference),
      previousLimitBytes: previousLimit,
      newLimitBytes: newLimit,
      adminId: admin?._id,
      reason: reason || '',
    },
  });
};

exports.recordPasswordChanged = async ({ userId, method }) => (
  exports.createNotification({
    userId,
    type: 'password_changed',
    title: 'Password changed',
    message: 'Your SecureCloud account password was successfully changed. If you did not make this change, reset your password and contact support.',
    severity: 'warning',
    metadata: {
      method,
      changedAt: new Date(),
    },
  })
);

exports.recordPasswordResetRequested = async ({ userId }) => (
  exports.createNotification({
    userId,
    type: 'password_reset_requested',
    title: 'Password reset requested',
    message: 'A password reset link was requested for your SecureCloud account. If you did not make this request, you can ignore it and keep your current password.',
    severity: 'warning',
    metadata: {
      requestedAt: new Date(),
    },
  })
);

exports.recordPasswordReset = async ({ userId }) => (
  exports.createNotification({
    userId,
    type: 'password_reset',
    title: 'Password reset successful',
    message: 'Your SecureCloud account password was successfully reset. If you did not make this change, contact support immediately.',
    severity: 'warning',
    metadata: {
      resetAt: new Date(),
    },
  })
);

exports.recordAccountStatusChange = async ({ user, admin, isBlocked, reason }) => {
  const reasonExcerpt = typeof reason === 'string' ? reason.slice(0, 1500) : '';
  return exports.createNotification({
    userId: user._id,
    type: isBlocked ? 'account_blocked' : 'account_unblocked',
    title: isBlocked ? 'Account blocked' : 'Account unblocked',
    message: isBlocked
      ? `An administrator blocked your account.${reasonExcerpt ? ` Reason: ${reasonExcerpt}.` : ''} Contact support if you believe this is a mistake.`
      : 'An administrator has unblocked your account. You can now access your SecureCloud account again.',
    severity: isBlocked ? 'critical' : 'info',
    metadata: {
      adminId: admin?._id,
      adminName: admin?.name || 'A SecureCloud administrator',
      reason: reasonExcerpt,
      changedAt: new Date(),
    },
  });
};

exports.recordSupportTicketUpdate = async ({ ticket, admin, action, message }) => {
  const actionDetails = {
    reply: { title: 'Support request updated', label: 'replied to your support request' },
    status_updated: { title: 'Support request status updated', label: `updated your request status to ${ticket.status}` },
    storage_approved: { title: 'Storage request approved', label: 'approved your storage increase request' },
    storage_rejected: { title: 'Storage request rejected', label: 'rejected your storage increase request' },
  };
  const details = actionDetails[action];
  if (!details) throw new Error(`Unsupported support notification action: ${action}`);

  const administrator = admin?.name || 'A SecureCloud administrator';
  const messageExcerpt = typeof message === 'string' ? message.slice(0, 1600) : '';
  return exports.createNotification({
    userId: ticket.userId,
    type: `support_ticket_${action}`,
    title: details.title,
    message: `${administrator} ${details.label}.${messageExcerpt ? ` ${messageExcerpt}` : ''}`,
    severity: action === 'storage_rejected' ? 'warning' : 'info',
    metadata: {
      ticketId: ticket._id,
      status: ticket.status,
      action,
    },
  });
};

exports.recordNewDeviceLogin = async ({ userId, deviceInfo, deviceIdHash }) => (
  exports.createNotification({
    userId,
    type: 'new_device_login',
    title: 'New login detected',
    message: `New login detected from a new device (${deviceInfo}). If this was not you, change your password immediately.`,
    severity: 'warning',
    metadata: {
      deviceInfo,
      detectedAt: new Date(),
    },
    eventKey: `new-device:${userId}:${deviceIdHash}`,
  })
);

exports.recordMultipleFailedLogins = async ({ userId, attemptCount, windowStartedAt }) => {
  const windowKey = Math.floor(new Date(windowStartedAt).getTime() / FAILED_LOGIN_WINDOW_MS);

  return exports.createNotification({
    userId,
    type: 'multiple_failed_logins',
    title: 'Multiple failed login attempts',
    message: 'Multiple failed login attempts were detected on your account. If these attempts were not yours, change your password immediately.',
    severity: 'critical',
    metadata: {
      attemptCount,
      threshold: FAILED_LOGIN_THRESHOLD,
      windowStartedAt,
      windowMinutes: FAILED_LOGIN_WINDOW_MS / 60000,
    },
    eventKey: `failed-login:${userId}:${windowKey}`,
  });
};
