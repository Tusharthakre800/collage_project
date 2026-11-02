const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  originalFilename: {
    type: String,
    required: true,
    trim: true,
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: [255, 'Display name cannot exceed 255 characters'],
  },
  objectName: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  mimeType: {
    type: String,
    required: true,
    trim: true,
  },
  size: {
    type: Number,
    required: true,
    min: 0,
  },
  uploadDate: {
    type: Date,
    default: Date.now,
  },
  // Encryption metadata for AES-256-GCM
  encryption: {
    iv: {
      type: String,
      required: true,
    },
    authTag: {
      type: String,
      required: true,
    },
    algorithm: {
      type: String,
      default: 'aes-256-gcm',
    },
  },
}, {
  timestamps: true,
});

// Index for efficient querying
fileSchema.index({ owner: 1, uploadDate: -1 });

module.exports = mongoose.model('File', fileSchema);