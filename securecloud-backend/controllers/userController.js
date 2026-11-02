const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { 
  uploadProfilePicture, 
  deleteProfilePicture, 
  generateProfilePictureObjectName,
  downloadFile,
} = require('../services/storageService');

// Allowed image MIME types for profile pictures
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// Maximum profile picture size (2MB)
const MAX_PROFILE_PICTURE_SIZE = 2 * 1024 * 1024;

/**
 * Get user profile
 */
exports.getProfile = async (req, res, next) => {
  const user = await User.findById(req.userId).select('-password');
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        storageLimit: user.storageLimit,
        storageUsed: user.storageUsed,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    },
  });
};

/**
 * Upload or update profile picture
 */
exports.uploadProfilePicture = async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('No image uploaded', 400));
  }

  const { originalname, mimetype, size, buffer } = req.file;

  // Validate file type
  if (!ALLOWED_IMAGE_TYPES.includes(mimetype)) {
    return next(new AppError('Invalid file type. Allowed: JPG, JPEG, PNG, WebP', 400));
  }

  // Validate file size
  if (size > MAX_PROFILE_PICTURE_SIZE) {
    return next(new AppError(`Profile picture size exceeds ${MAX_PROFILE_PICTURE_SIZE / (1024 * 1024)}MB limit`, 400));
  }

  // Find user
  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Delete old profile picture if exists
  if (user.profilePicture) {
    try {
      await deleteProfilePicture(user.profilePicture);
    } catch (error) {
      console.error('Failed to delete old profile picture:', error);
      // Continue with upload even if old deletion fails
    }
  }

  // Generate unique object name
  const objectName = generateProfilePictureObjectName(originalname, req.userId.toString());

  // Upload new profile picture (unencrypted)
  await uploadProfilePicture(buffer, objectName, mimetype);

  // Update user's profile picture
  user.profilePicture = objectName;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile picture updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
      },
    },
  });
};

/**
 * Remove profile picture
 */
exports.removeProfilePicture = async (req, res, next) => {
  const user = await User.findById(req.userId);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Delete profile picture from GCS if exists
  if (user.profilePicture) {
    try {
      await deleteProfilePicture(user.profilePicture);
    } catch (error) {
      console.error('Failed to delete profile picture from GCS:', error);
      // Continue even if GCS deletion fails
    }
  }

  // Remove profile picture from user
  user.profilePicture = null;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile picture removed successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
      },
    },
  });
};

/**
 * Get profile picture image
 */
exports.getProfilePicture = async (req, res, next) => {
  const user = await User.findById(req.userId);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  if (!user.profilePicture) {
    return next(new AppError('Profile picture not found', 404));
  }

  try {
    const imageBuffer = await downloadFile(user.profilePicture);
    
    // Get the MIME type from the original content type metadata
    // For now, default to JPEG
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(imageBuffer);
  } catch (error) {
    console.error('Failed to get profile picture:', error);
    return next(new AppError('Failed to retrieve profile picture', 500));
  }
};