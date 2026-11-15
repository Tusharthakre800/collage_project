const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { sendPasswordResetEmail } = require('../services/emailService');
const LoginAttempt = require('../models/LoginAttempt');
const notificationService = require('../services/notificationService');

/**
 * Hash token using SHA-256
 * @param {string} token - Plain token
 * @returns {string} SHA-256 hash of token
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate cryptographically secure random token
 * @returns {string} Random token (32 bytes = 64 hex chars)
 */
const generateResetToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Register a new user
 */
exports.register = async (req, res, next) => {
  const { name, email, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('User with this email already exists', 400));
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
  });

  // Generate token
  const token = user.generateAuthToken();

  // Remove password from response
  user.password = undefined;

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user,
      token,
    },
  });
};

/**
 * Login user
 */
exports.login = async (req, res, next) => {
  const { email, password } = req.body;

  // Check if email and password provided
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  // Find user and include password for comparison
  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select('+password +mustChangePassword +recognizedDevices');
  
  if (!user) {
    return next(new AppError('Invalid credentials', 401));
  }

  // Check if user is active
  if (!user.isActive) {
    return next(new AppError('Your account is deactivated. Please contact support.', 403));
  }

  // Check password
  const isPasswordCorrect = await user.comparePassword(password);
  
  if (!isPasswordCorrect) {
    const attemptedAt = new Date();
    const windowStartedAt = new Date(
      Math.floor(attemptedAt.getTime() / notificationService.FAILED_LOGIN_WINDOW_MS)
      * notificationService.FAILED_LOGIN_WINDOW_MS
    );
    await LoginAttempt.create({ userId: user._id, attemptedAt });
    const attemptCount = await LoginAttempt.countDocuments({
      userId: user._id,
      attemptedAt: { $gte: new Date(attemptedAt.getTime() - notificationService.FAILED_LOGIN_WINDOW_MS) },
    });

    if (attemptCount >= notificationService.FAILED_LOGIN_THRESHOLD) {
      await notificationService.recordMultipleFailedLogins({
        userId: user._id,
        attemptCount,
        windowStartedAt,
      });
    }

    return next(new AppError('Invalid credentials', 401));
  }

  await LoginAttempt.deleteMany({ userId: user._id });

  const deviceId = typeof req.body.deviceId === 'string' && req.body.deviceId.length <= 128
    ? req.body.deviceId
    : req.get('User-Agent') || 'unknown-device';
  const deviceIdHash = hashToken(deviceId);
  const deviceInfo = (req.get('User-Agent') || 'Unknown device').slice(0, 200);
  const recognizedDevices = user.recognizedDevices || [];
  const recognizedDevice = recognizedDevices.find((device) => device.deviceIdHash === deviceIdHash);
  const isNewDevice = !recognizedDevice;

  if (recognizedDevice) {
    recognizedDevice.lastSeenAt = new Date();
  } else {
    recognizedDevices.push({
      deviceIdHash,
      deviceInfo,
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
    });
    recognizedDevices.sort((first, second) => second.lastSeenAt - first.lastSeenAt);
    user.recognizedDevices = recognizedDevices.slice(0, 10);
  }
  await user.save({ validateBeforeSave: false });

  if (isNewDevice) {
    await notificationService.recordNewDeviceLogin({
      userId: user._id,
      deviceInfo,
      deviceIdHash,
    });
  }

  // Check if user must change password (first login for admin-created accounts)
  if (user.mustChangePassword) {
    // Generate token but mark that password change is required
    const token = user.generateAuthToken();
    
    // Remove password from response
    user.password = undefined;
    
    return res.status(200).json({
      success: true,
      message: 'Password change required on first login',
      mustChangePassword: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          isBlocked: user.isBlocked,
          mustChangePassword: user.mustChangePassword,
        },
        token,
      },
    });
  }

  // Update lastLogin and lastSeen
  user.lastLogin = new Date();
  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  // Generate token
  const token = user.generateAuthToken();

  // Remove password from response
  user.password = undefined;

  // Check if user is blocked - they can log in but will have limited access
  const isBlocked = user.isBlocked || false;
  
  res.status(200).json({
    success: true,
    message: isBlocked 
      ? 'Login successful. Note: Your account has been blocked from Cloud Storage access.' 
      : 'Login successful',
    isBlocked,
    data: {
      user,
      token,
    },
  });
};

/**
 * Get current user profile
 */
exports.getMe = async (req, res, next) => {
  const user = await User.findById(req.userId);
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  res.status(200).json({
    success: true,
    data: {
      user,
    },
  });
};

/**
 * Update user profile
 */
exports.updateMe = async (req, res, next) => {
  // Prevent password updates through this route
  if (req.body.password) {
    return next(new AppError('This route is not for password updates', 400));
  }

  const filteredBody = {
    name: req.body.name,
    email: req.body.email,
  };

  // Remove undefined fields
  Object.keys(filteredBody).forEach(key => filteredBody[key] === undefined && delete filteredBody[key]);

  const user = await User.findByIdAndUpdate(req.userId, filteredBody, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user,
    },
  });
};

/**
 * Change password
 */
exports.changePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError('Please provide current and new password', 400));
  }

  const user = await User.findById(req.userId).select('+password');
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Check current password
  const isPasswordCorrect = await user.comparePassword(currentPassword);
  
  if (!isPasswordCorrect) {
    return next(new AppError('Current password is incorrect', 401));
  }

  // Check if new password is same as current password
  const isSamePassword = await user.comparePassword(newPassword);
  if (isSamePassword) {
    return next(new AppError('New password must be different from your current password', 400));
  }

  // Validate new password strength
  const passwordValidation = validatePasswordStrength(newPassword);
  if (!passwordValidation.valid) {
    return next(new AppError(passwordValidation.message, 400));
  }

  // Update password (will be hashed by pre-save hook)
  user.password = newPassword;
  await user.save();

  await notificationService.recordPasswordChanged({
    userId: user._id,
    method: 'authenticated_change',
  });

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
};

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Object} - Validation result
 */
const validatePasswordStrength = (password) => {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character (!@#$%^&*...)' };
  }
  return { valid: true };
};

/**
 * First-time password change (for admin-created accounts)
 */
exports.firstTimePasswordChange = async (req, res, next) => {
  const { newPassword, confirmPassword } = req.body;

  if (!newPassword || !confirmPassword) {
    return next(new AppError('Please provide new password and confirm password', 400));
  }

  if (newPassword !== confirmPassword) {
    return next(new AppError('Passwords do not match', 400));
  }

  // Validate new password strength
  const passwordValidation = validatePasswordStrength(newPassword);
  if (!passwordValidation.valid) {
    return next(new AppError(passwordValidation.message, 400));
  }

  const user = await User.findById(req.userId).select('+password');
  
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Check if user actually needs to change password
  if (!user.mustChangePassword) {
    return next(new AppError('Password change not required', 400));
  }

  // Update password (will be hashed by pre-save hook)
  user.password = newPassword;
  user.mustChangePassword = false;
  user.lastLogin = new Date();
  user.lastSeen = new Date();
  await user.save();

  await notificationService.recordPasswordChanged({
    userId: user._id,
    method: 'first_time_change',
  });

  // Generate new token
  const token = user.generateAuthToken();

  // Remove password from response
  user.password = undefined;

  res.status(200).json({
    success: true,
    message: 'Password changed successfully. You can now access the dashboard.',
    data: {
      user,
      token,
    },
  });
};

/**
 * Logout user
 * For JWT, logout is primarily client-side (delete token from storage).
 * This endpoint can be used for token blacklisting in the future.
 */
exports.logout = async (req, res, next) => {
  // With stateless JWT, logout is handled client-side by deleting the token
  // Optional: Add token to blacklist/redis for immediate invalidation
  
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

/**
 * Forgot password - send reset link to user's email
 */
exports.forgotPassword = async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new AppError('Please provide your email address', 400));
  }

  // Find user by email (case-insensitive)
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always return success to prevent email enumeration
  // The user won't know if the email exists in the system
  const genericResponse = {
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
  };

  if (!user) {
    // Log for debugging but don't expose to user
    console.log(`Password reset requested for non-existent email: ${email}`);
    return res.status(200).json(genericResponse);
  }

  // Generate secure random token
  const resetToken = generateResetToken();
  
  // Hash token before storing in database
  const hashedToken = hashToken(resetToken);
  
  // Set token expiry to 15 minutes from now
  const tokenExpiry = new Date(Date.now() + 15 * 60 * 1000);

  // Save hashed token and expiry to user
  user.resetToken = hashedToken;
  user.resetTokenExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  try {
    // Send password reset email with plain token (not hashed)
    await sendPasswordResetEmail(user.email, resetToken);
    
    console.log(`Password reset email sent to: ${user.email}`);
  } catch (error) {
    // If email fails, clear the token and return error
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save({ validateBeforeSave: false });
    
    console.error('Failed to send password reset email:', error);
    return next(new AppError('Failed to send password reset email. Please try again later.', 500));
  }

  await notificationService.recordPasswordResetRequested({ userId: user._id });

  res.status(200).json(genericResponse);
};

/**
 * Reset password - verify token and update password
 */
exports.resetPassword = async (req, res, next) => {
  const { token } = req.params;
  const { password, confirmPassword } = req.body;

  // Validate input
  if (!password || !confirmPassword) {
    return next(new AppError('Please provide both password and confirm password', 400));
  }

  if (password !== confirmPassword) {
    return next(new AppError('Passwords do not match', 400));
  }

  // Validate new password strength (same as changePassword)
  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    return next(new AppError(passwordValidation.message, 400));
  }

  // Hash the token from URL to compare with stored hash
  const hashedToken = hashToken(token);

  // Find user with valid (non-expired) reset token
  // Include password and passwordHistory for reuse check
  const user = await User.findOne({
    resetToken: hashedToken,
    resetTokenExpiry: { $gt: Date.now() },
  }).select('+password +passwordHistory');

  if (!user) {
    return next(new AppError('Invalid or expired reset token. Please request a new password reset.', 400));
  }

  // Check if new password matches current password
  const isSameAsCurrent = await user.comparePassword(password);
  if (isSameAsCurrent) {
    return next(new AppError('You cannot reuse an old password. Please choose a different password.', 400));
  }

  // Check if new password matches any of the last 5 passwords in history
  const passwordHistory = user.passwordHistory || [];
  for (const oldHash of passwordHistory) {
    const isMatch = await bcrypt.compare(password, oldHash);
    if (isMatch) {
      return next(new AppError('You cannot reuse an old password. Please choose a different password.', 400));
    }
  }

  // Save current password to history (before updating)
  if (user.password) {
    user.passwordHistory = user.passwordHistory || [];
    user.passwordHistory.unshift(user.password); // Add current password hash to beginning
    // Keep only last 5 password hashes
    if (user.passwordHistory.length > 5) {
      user.passwordHistory = user.passwordHistory.slice(0, 5);
    }
  }

  // Update password (will be hashed by pre-save hook)
  user.password = password;
  user.resetToken = undefined;
  user.resetTokenExpiry = undefined;
  await user.save();

  await notificationService.recordPasswordReset({ userId: user._id });

  console.log(`Password successfully reset for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in with your new password.',
  });
};