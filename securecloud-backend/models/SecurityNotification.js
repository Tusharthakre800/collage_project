const mongoose = require('mongoose');

const securityNotificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'info',
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  eventKey: {
    type: String,
    select: false,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

securityNotificationSchema.index({ userId: 1, createdAt: -1 });
securityNotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
securityNotificationSchema.index({ eventKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('SecurityNotification', securityNotificationSchema);
