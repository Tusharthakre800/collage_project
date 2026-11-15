const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  // Admin who performed the action
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // User whose storage was modified
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Type of action
  action: {
    type: String,
    enum: [
      'storage_increase', 
      'storage_decrease', 
      'user_block', 
      'user_unblock', 
      'role_change',
      'admin_create',
      'admin_block',
      'admin_activate',
      'admin_deactivate',
      'admin_delete',
      'admin_password_reset',
      'support_storage_approved',
      'support_storage_rejected',
      'support_reply'
    ],
    required: true,
  },
  // Storage allocation details (for storage changes)
  previousAllocation: {
    type: Number,
    default: 0,
  },
  newAllocation: {
    type: Number,
    default: 0,
  },
  // Reason for the change
  reason: {
    type: String,
    trim: true,
    maxlength: [500, 'Reason cannot exceed 500 characters'],
    default: '',
  },
  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  // IP address of admin
  ipAddress: {
    type: String,
    trim: true,
  },
  // User agent of admin
  userAgent: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

// Indexes for common queries
auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);