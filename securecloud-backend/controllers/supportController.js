const SupportTicket = require('../models/SupportTicket');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { AppError } = require('../middleware/errorHandler');
const { catchAsync } = require('../middleware/errorHandler');
const notificationService = require('../services/notificationService');

const VALID_CATEGORIES = ['Storage Increase', 'Upload Problem', 'Account Problem', 'Login Problem', 'Other'];
const VALID_STORAGE_OPTIONS = [50, 100, 150, 200];
const VALID_STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
const MAX_ADDITIONAL_STORAGE = 200 * 1024 * 1024;
const BASE_STORAGE_LIMIT = 300 * 1024 * 1024;

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const getDefaultSubject = (category) => {
  const subjectMap = {
    'Storage Increase': 'Storage Increase Request',
    'Upload Problem': 'Upload Issue',
    'Account Problem': 'Account Issue',
    'Login Problem': 'Login Issue',
    Other: 'Support Request',
  };
  return subjectMap[category] || 'Support Request';
};

exports.createTicket = catchAsync(async (req, res, next) => {
  const category = normalizeText(req.body.category);
  const subject = normalizeText(req.body.subject) || getDefaultSubject(category);
  const message = normalizeText(req.body.message);
  let requestedStorage = Number(req.body.requestedStorage || 0);

  if (!VALID_CATEGORIES.includes(category)) {
    return next(new AppError('Invalid support category', 400));
  }

  if (!message || message.length < 10) {
    return next(new AppError('Please provide a clear problem description with at least 10 characters', 400));
  }

  if (subject.length < 3 || subject.length > 200) {
    return next(new AppError('Subject must be between 3 and 200 characters', 400));
  }

  if (category === 'Storage Increase') {
    if (!VALID_STORAGE_OPTIONS.includes(requestedStorage)) {
      return next(new AppError('Please select a valid storage increase amount: 50, 100, 150, or 200 MB', 400));
    }
  } else {
    requestedStorage = 0;
  }

  const duplicateWindow = new Date(Date.now() - 15 * 60 * 1000);
  const existingDuplicate = await SupportTicket.findOne({
    userId: req.userId,
    category,
    subject,
    message,
    createdAt: { $gte: duplicateWindow },
  }).lean();

  if (existingDuplicate) {
    return next(new AppError('A similar support request was recently submitted. Please check your existing support tickets.', 409));
  }

  const ticket = await SupportTicket.create({
    userId: req.userId,
    category,
    subject,
    message,
    requestedStorage,
    status: 'open',
    adminReply: '',
  });

  res.status(201).json({
    success: true,
    message: 'Support ticket created successfully',
    data: { ticket },
  });
});

exports.getUserTickets = catchAsync(async (req, res) => {
  const tickets = await SupportTicket.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { tickets },
  });
});

exports.getTicketDetails = catchAsync(async (req, res, next) => {
  const ticket = await SupportTicket.findById(req.params.id).lean();

  if (!ticket) {
    return next(new AppError('Support ticket not found', 404));
  }

  if (ticket.userId.toString() !== req.userId.toString()) {
    return next(new AppError('You are not authorized to access this ticket', 403));
  }

  res.status(200).json({
    success: true,
    data: { ticket },
  });
});

exports.getAllTickets = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) {
    const searchTerm = String(req.query.search).trim();
    filter.$or = [
      { subject: { $regex: searchTerm, $options: 'i' } },
      { message: { $regex: searchTerm, $options: 'i' } },
    ];
  }

  const [tickets, total] = await Promise.all([
    SupportTicket.find(filter)
      .populate('userId', 'name email role')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SupportTicket.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

exports.getTicketDetailsAdmin = catchAsync(async (req, res, next) => {
  const ticket = await SupportTicket.findById(req.params.id)
    .populate('userId', 'name email role additionalStorage storageLimit storageUsed')
    .populate('reviewedBy', 'name email')
    .lean();

  if (!ticket) {
    return next(new AppError('Support ticket not found', 404));
  }

  res.status(200).json({
    success: true,
    data: { ticket },
  });
});

exports.replyToTicket = catchAsync(async (req, res, next) => {
  const { adminReply } = req.body;
  const reply = normalizeText(adminReply);

  if (!reply || reply.length < 5) {
    return next(new AppError('Admin reply must be at least 5 characters long', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new AppError('Support ticket not found', 404));
  }

  ticket.adminReply = reply;
  ticket.reviewedBy = req.userId;
  ticket.reviewedAt = new Date();
  ticket.status = ticket.status === 'open' ? 'in_progress' : ticket.status;
  await ticket.save();

  await notificationService.recordSupportTicketUpdate({
    ticket,
    admin: req.user,
    action: 'reply',
    message: reply,
  });

  res.status(200).json({
    success: true,
    message: 'Reply sent to user successfully',
    data: { ticket },
  });
});

exports.updateTicketStatus = catchAsync(async (req, res, next) => {
  const status = normalizeText(req.body.status);

  if (!VALID_STATUSES.includes(status)) {
    return next(new AppError('Invalid ticket status', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new AppError('Support ticket not found', 404));
  }

  ticket.status = status;
  ticket.reviewedBy = req.userId;
  ticket.reviewedAt = new Date();
  await ticket.save();

  await notificationService.recordSupportTicketUpdate({
    ticket,
    admin: req.user,
    action: 'status_updated',
  });

  res.status(200).json({
    success: true,
    message: 'Ticket status updated successfully',
    data: { ticket },
  });
});

exports.handleStorageDecision = catchAsync(async (req, res, next) => {
  const { action, adminReply } = req.body;
  const decision = normalizeText(action);
  const reply = normalizeText(adminReply);

  if (!['approve', 'reject'].includes(decision)) {
    return next(new AppError('Action must be either "approve" or "reject"', 400));
  }

  const ticket = await SupportTicket.findById(req.params.id);

  if (!ticket) {
    return next(new AppError('Support ticket not found', 404));
  }

  if (ticket.category !== 'Storage Increase') {
    return next(new AppError('This ticket is not a storage increase request', 400));
  }

  const user = await User.findById(ticket.userId);

  if (!user) {
    return next(new AppError('User associated with this ticket was not found', 404));
  }

  if (decision === 'approve') {
    const additionalStorageBytes = ticket.requestedStorage * 1024 * 1024;
    const previousAdditionalStorage = user.additionalStorage || 0;
    const previousStorageLimit = user.storageLimit || BASE_STORAGE_LIMIT;
    const proposedAdditionalStorage = Math.min(previousAdditionalStorage + additionalStorageBytes, MAX_ADDITIONAL_STORAGE);

    if (proposedAdditionalStorage > MAX_ADDITIONAL_STORAGE) {
      return next(new AppError('Approved storage would exceed the maximum allowed additional storage', 400));
    }

    user.additionalStorage = proposedAdditionalStorage;
    user.storageLimit = BASE_STORAGE_LIMIT + proposedAdditionalStorage;
    await user.save();

    ticket.status = 'resolved';
    ticket.storageApproved = true;
    ticket.adminReply = reply || `Your storage increase request for ${ticket.requestedStorage} MB has been approved.`;
    ticket.reviewedBy = req.userId;
    ticket.reviewedAt = new Date();
    await ticket.save();

    await AuditLog.create({
      adminId: req.userId,
      userId: user._id,
      action: 'support_storage_approved',
      previousAllocation: previousStorageLimit,
      newAllocation: user.storageLimit,
      reason: reply || `Approved storage increase request of ${ticket.requestedStorage} MB`,
      metadata: {
        supportTicketId: ticket._id,
        requestedStorage: ticket.requestedStorage,
        previousAdditionalStorage,
        newAdditionalStorage: user.additionalStorage,
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
    });

    await notificationService.recordStorageAllocationChange({
      user,
      admin: req.user,
      previousLimit: previousStorageLimit,
      newLimit: user.storageLimit,
      reason: reply || `Approved storage increase request of ${ticket.requestedStorage} MB`,
    });
    await notificationService.recordSupportTicketUpdate({
      ticket,
      admin: req.user,
      action: 'storage_approved',
      message: ticket.adminReply,
    });

    return res.status(200).json({
      success: true,
      message: `Storage increase approved for ${ticket.requestedStorage} MB`,
      data: { ticket, user },
    });
  }

  ticket.status = 'rejected';
  ticket.storageApproved = false;
  ticket.adminReply = reply || 'Your storage increase request was rejected.';
  ticket.reviewedBy = req.userId;
  ticket.reviewedAt = new Date();
  await ticket.save();

  await AuditLog.create({
    adminId: req.userId,
    userId: user._id,
    action: 'support_storage_rejected',
    previousAllocation: user.storageLimit,
    newAllocation: user.storageLimit,
    reason: reply || `Rejected storage increase request of ${ticket.requestedStorage} MB`,
    metadata: {
      supportTicketId: ticket._id,
      requestedStorage: ticket.requestedStorage,
    },
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });

  await notificationService.recordSupportTicketUpdate({
    ticket,
    admin: req.user,
    action: 'storage_rejected',
    message: ticket.adminReply,
  });

  res.status(200).json({
    success: true,
    message: 'Storage increase request rejected',
    data: { ticket },
  });
});
