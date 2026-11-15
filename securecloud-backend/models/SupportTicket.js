const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
    index: true,
  },
  category: {
    type: String,
    enum: ['Storage Increase', 'Upload Problem', 'Account Problem', 'Login Problem', 'Other'],
    required: [true, 'Category is required'],
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters'],
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: [5000, 'Message cannot exceed 5000 characters'],
  },
  requestedStorage: {
    type: Number,
    default: 0,
    min: 0,
    max: 200,
  },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'resolved', 'rejected'],
    default: 'open',
  },
  adminReply: {
    type: String,
    default: '',
    trim: true,
    maxlength: [5000, 'Admin reply cannot exceed 5000 characters'],
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  reviewedAt: {
    type: Date,
    default: null,
  },
  storageApproved: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

supportTicketSchema.index({ userId: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
