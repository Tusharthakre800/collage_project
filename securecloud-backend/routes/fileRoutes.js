const express = require('express');
const multer = require('multer');
const fileController = require('../controllers/fileController');
const { authenticate, authorizeStorageAccess } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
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
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'), false);
    }
  },
});

// All routes require authentication
router.use(authenticate);

// Apply storage access authorization to all file/storage routes
// This blocks storage operations for blocked users while allowing them to log in and access profile
router.use(authorizeStorageAccess);

/**
 * @route   POST /api/files
 * @desc    Upload a file
 * @access  Private
 */
router.post('/', upload.single('file'), catchAsync(fileController.uploadFile));

/**
 * @route   GET /api/files
 * @desc    List user's files
 * @access  Private
 */
router.get('/', catchAsync(fileController.listFiles));

/**
 * @route   GET /api/files/:id
 * @desc    Get file info
 * @access  Private
 */
router.get('/:id', catchAsync(fileController.getFileInfo));

/**
 * @route   GET /api/files/:id/download
 * @desc    Download a file
 * @access  Private
 */
router.get('/:id/download', catchAsync(fileController.downloadFile));

/**
 * @route   DELETE /api/files/:id
 * @desc    Delete a file
 * @access  Private
 */
router.delete('/:id', catchAsync(fileController.deleteFile));

/**
 * @route   PATCH /api/files/:id/rename
 * @desc    Rename a file (update displayName)
 * @access  Private
 */
router.patch('/:id/rename', catchAsync(fileController.renameFile));

/**
 * @route   GET /api/files/storage/usage
 * @desc    Get user's storage usage
 * @access  Private
 */
router.get('/storage/usage', catchAsync(fileController.getStorageUsage));

module.exports = router;