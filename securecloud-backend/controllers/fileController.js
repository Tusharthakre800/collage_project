const File = require('../models/File');
const User = require('../models/User');
const { encrypt, decrypt } = require('../utils/encryption');
const { 
  uploadFile, 
  downloadFile, 
  deleteFile, 
  generateObjectName 
} = require('../services/storageService');
const { AppError } = require('../middleware/errorHandler');

// Allowed MIME types
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

// Maximum file size (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Storage quota constants
const DEFAULT_STORAGE_LIMIT = 300 * 1024 * 1024; // 300 MB
const MAX_ADDITIONAL_STORAGE = 200 * 1024 * 1024; // 200 MB
const MAX_TOTAL_STORAGE = DEFAULT_STORAGE_LIMIT + MAX_ADDITIONAL_STORAGE; // 500 MB

/**
 * Upload file
 */
exports.uploadFile = async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('No file uploaded', 400));
  }

  const { originalname, mimetype, size, buffer } = req.file;

  // Validate file type
  if (!ALLOWED_MIME_TYPES.includes(mimetype)) {
    return next(new AppError('File type not allowed', 400));
  }

  // Validate file size
  if (size > MAX_FILE_SIZE) {
    return next(new AppError(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`, 400));
  }

  // Check user's storage quota atomically
  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const availableStorage = user.storageLimit - user.storageUsed;
  if (size > availableStorage) {
    return next(new AppError(
      `Storage quota exceeded. Available: ${formatBytes(availableStorage)}, Required: ${formatBytes(size)}`,
      400
    ));
  }

  // Generate unique object name
  const objectName = generateObjectName(originalname);

  // Encrypt file
  const { encryptedData, iv, authTag } = encrypt(buffer);

  // Upload encrypted file to GCS
  await uploadFile(Buffer.from(encryptedData, 'base64'), objectName, mimetype);

  // Atomically update user's storage usage and create file record
  // Use findOneAndUpdate with $inc for atomic storage update
  const updatedUser = await User.findOneAndUpdate(
    { _id: req.userId, $expr: { $lte: [{ $add: ['$storageUsed', size] }, '$storageLimit'] } },
    { $inc: { storageUsed: size } },
    { new: true }
  );

  if (!updatedUser) {
    // Storage quota exceeded or user not found
    await deleteFile(objectName);
    return next(new AppError(
      `Storage quota exceeded. Available: ${formatBytes(user.storageLimit - user.storageUsed)}, Required: ${formatBytes(size)}`,
      400
    ));
  }

  // Create file metadata
  const file = await File.create({
    owner: req.userId,
    originalFilename: originalname,
    objectName,
    mimeType: mimetype,
    size,
    encryption: {
      iv,
      authTag,
      algorithm: 'aes-256-gcm',
    },
  });

  res.status(201).json({
    success: true,
    message: 'File uploaded successfully',
    data: {
      file: {
        id: file._id,
        originalFilename: file.originalFilename,
        mimeType: file.mimeType,
        size: file.size,
        uploadDate: file.uploadDate,
      },
    },
  });
};

// Helper function to format bytes
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * List user's files
 */
exports.listFiles = async (req, res, next) => {
  console.log('=== listFiles controller reached ===', req.userId);
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const files = await File.find({ owner: req.userId })
    .sort({ uploadDate: -1 })
    .skip(skip)
    .limit(limit)
    .select('-encryption');

  console.log('files found:', files.length);

  const total = await File.countDocuments({ owner: req.userId });

  res.status(200).json({
    success: true,
    data: {
      files,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}

/**
 * Download file
 */
exports.downloadFile = async (req, res, next) => {
  const { id } = req.params;

  // Find file and verify ownership
  const file = await File.findOne({ _id: id, owner: req.userId });
  
  if (!file) {
    return next(new AppError('File not found', 404));
  }

  // Download encrypted file from GCS
  const encryptedBuffer = await downloadFile(file.objectName);

  // Decrypt file
  const decryptedBuffer = decrypt(
    encryptedBuffer.toString('base64'),
    file.encryption.iv,
    file.encryption.authTag
  );

  // Set headers for file download
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.originalFilename}"`);
  res.setHeader('Content-Length', decryptedBuffer.length);

  res.send(decryptedBuffer);
}

/**
 * Delete file
 */
exports.deleteFile = async (req, res, next) => {
  const { id } = req.params;

  // Find file and verify ownership
  const file = await File.findOne({ _id: id, owner: req.userId });
  
  if (!file) {
    return next(new AppError('File not found', 404));
  }

  const fileSize = file.size;

  // Delete from GCS
  await deleteFile(file.objectName);

  // Delete from database and update user storage usage atomically
  await File.findByIdAndDelete(id);
  
  // Reduce user's storage usage
  await User.findByIdAndUpdate(
    req.userId,
    { $inc: { storageUsed: -fileSize } }
  );

  res.status(200).json({
    success: true,
    message: 'File deleted successfully',
  });
}

/**
 * Get file info
 */
exports.getFileInfo = async (req, res, next) => {
  const { id } = req.params;

  const file = await File.findOne({ _id: id, owner: req.userId })
    .select('-encryption');
  
  if (!file) {
    return next(new AppError('File not found', 404));
  }

  res.status(200).json({
    success: true,
    data: {
      file,
    },
  });
}

/**
 * Rename file (update displayName)
 */
exports.renameFile = async (req, res, next) => {
  const { id } = req.params;
  const { displayName } = req.body;

  // Validate displayName
  if (!displayName || typeof displayName !== 'string') {
    return next(new AppError('Display name is required', 400));
  }

  const trimmedName = displayName.trim();
  
  if (trimmedName.length === 0) {
    return next(new AppError('Display name cannot be empty', 400));
  }

  if (trimmedName.length > 255) {
    return next(new AppError('Display name cannot exceed 255 characters', 400));
  }

  // Find file and verify ownership
  const file = await File.findOne({ _id: id, owner: req.userId });
  
  if (!file) {
    return next(new AppError('File not found', 404));
  }

  // Update displayName
  file.displayName = trimmedName;
  await file.save();

  res.status(200).json({
    success: true,
    message: 'File renamed successfully',
    data: {
      file: {
        id: file._id,
        originalFilename: file.originalFilename,
        displayName: file.displayName,
        mimeType: file.mimeType,
        size: file.size,
        uploadDate: file.uploadDate,
      },
    },
  });
}

/**
 * Get storage usage
 */
exports.getStorageUsage = async (req, res, next) => {
  const user = await User.findById(req.userId).select('storageLimit storageUsed additionalStorage');
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const storageLimit = user.storageLimit || DEFAULT_STORAGE_LIMIT;
  const storageUsed = user.storageUsed || 0;
  const storageRemaining = storageLimit - storageUsed;
  const percentageUsed = storageLimit > 0 ? ((storageUsed / storageLimit) * 100).toFixed(1) : 0;
  const additionalStorage = user.additionalStorage || 0;

  res.status(200).json({
    success: true,
    data: {
      storageLimit,
      storageUsed,
      storageRemaining,
      percentageUsed: parseFloat(percentageUsed),
      additionalStorage,
      baseStorage: DEFAULT_STORAGE_LIMIT,
      maxAdditionalStorage: MAX_ADDITIONAL_STORAGE,
      maxTotalStorage: MAX_TOTAL_STORAGE,
    },
  });
}