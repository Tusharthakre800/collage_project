const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Storage quota constants
const DEFAULT_STORAGE_LIMIT = 300 * 1024 * 1024; // 300 MB in bytes (300 MiB = 314,572,800 bytes)
const MAX_ADDITIONAL_STORAGE = 200 * 1024 * 1024; // 200 MB in bytes
const MAX_TOTAL_STORAGE = DEFAULT_STORAGE_LIMIT + MAX_ADDITIONAL_STORAGE; // 500 MB

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email',
    ],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false, // Don't include password in queries by default
  },
  // Role-based access control
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user',
  },
  // Account status
  isActive: {
    type: Boolean,
    default: true,
  },
  isBlocked: {
    type: Boolean,
    default: false,
  },
  blockedAt: {
    type: Date,
    default: null,
  },
  blockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  blockReason: {
    type: String,
    trim: true,
    default: null,
  },
  // Creator reference for admin hierarchy
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  // Force password change on first login (for admin-created accounts)
  mustChangePassword: {
    type: Boolean,
    default: false,
  },
  // Storage quota fields
  storageLimit: {
    type: Number,
    default: DEFAULT_STORAGE_LIMIT,
    min: DEFAULT_STORAGE_LIMIT,
    max: MAX_TOTAL_STORAGE,
  },
  storageUsed: {
    type: Number,
    default: 0,
    min: 0,
  },
  additionalStorage: {
    type: Number,
    default: 0,
    min: 0,
    max: MAX_ADDITIONAL_STORAGE,
  },
  // Profile picture field
  profilePicture: {
    type: String,
    trim: true,
    default: null,
  },
  // Online/Offline tracking
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  lastLogin: {
    type: Date,
    default: null,
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  // Active sessions for multi-device support
  activeSessions: [{
    sessionId: String,
    deviceInfo: String,
    ipAddress: String,
    userAgent: String,
    connectedAt: { type: Date, default: Date.now },
    lastHeartbeat: { type: Date, default: Date.now },
  }],
  recognizedDevices: {
    type: [{
      deviceIdHash: { type: String, required: true },
      deviceInfo: { type: String, default: 'Unknown device', maxlength: 200 },
      firstSeenAt: { type: Date, default: Date.now },
      lastSeenAt: { type: Date, default: Date.now },
    }],
    default: [],
    select: false,
  },
  // Password reset fields
  resetToken: {
    type: String,
    select: false, // Don't include in queries by default
  },
  resetTokenExpiry: {
    type: Date,
    select: false,
  },
  // Password history for reuse prevention (stores last 5 password hashes)
  passwordHistory: {
    type: [String],
    default: [],
    select: false, // Don't include in queries by default
  },
}, {
  timestamps: true,
});

// Virtual for total allocated storage
userSchema.virtual('totalAllocatedStorage').get(function() {
  return this.storageLimit;
});

// Virtual for available storage
userSchema.virtual('availableStorage').get(function() {
  return Math.max(0, this.storageLimit - this.storageUsed);
});

// Virtual for storage usage percentage
userSchema.virtual('storageUsagePercent').get(function() {
  if (this.storageLimit === 0) return 0;
  return Math.min(100, (this.storageUsed / this.storageLimit) * 100);
});

// Ensure virtuals are included in JSON
userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

// Indexes
userSchema.index({ createdBy: 1 });
userSchema.index({ role: 1, isActive: 1 });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
userSchema.methods.generateAuthToken = function () {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: this._id, email: this.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

module.exports = mongoose.model('User', userSchema);