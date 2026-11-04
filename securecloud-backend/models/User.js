const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Storage quota constants
const DEFAULT_STORAGE_LIMIT = 300 * 1024 * 1024; // 300 MB in bytes (300 MiB = 314,572,800 bytes)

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
  // Storage quota fields
  storageLimit: {
    type: Number,
    default: DEFAULT_STORAGE_LIMIT,
    min: 0,
  },
  storageUsed: {
    type: Number,
    default: 0,
    min: 0,
  },
  // Profile picture field
  profilePicture: {
    type: String,
    trim: true,
    default: null,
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