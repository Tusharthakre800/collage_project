const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

/**
 * Create a user-specific rate limiter
 * Uses user ID from authenticated request instead of IP
 */
const createUserRateLimiter = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    max = 100, // max requests per window
    message = 'Too many requests from this user, please try again later.',
    keyGenerator = (req) => req.userId?.toString() || ipKeyGenerator(req),
    skip = (req) => !req.userId, // Skip rate limiting if no user (let auth middleware handle it)
  } = options;

  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    skip,
  });
};

/**
 * Create an IP-based rate limiter for public endpoints
 */
const createIpRateLimiter = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    max = 100, // max requests per window
    message = 'Too many requests from this IP, please try again later.',
    ...restOptions
  } = options;

  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: ipKeyGenerator,
    ...restOptions,
  });
};

/**
 * Rate limiter for file uploads - stricter limits
 */
const uploadRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 uploads per hour per user
  message: 'Upload limit exceeded. Maximum 50 uploads per hour.',
});

/**
 * Rate limiter for file downloads
 */
const downloadRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 200, // 200 downloads per hour per user
  message: 'Download limit exceeded. Maximum 200 downloads per hour.',
});

/**
 * Rate limiter for file listing/searching
 */
const listRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 300, // 300 list requests per hour per user
  message: 'Too many list requests. Please try again later.',
});

/**
 * Rate limiter for file deletion
 */
const deleteRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 deletions per hour per user
  message: 'Delete limit exceeded. Maximum 100 deletions per hour.',
});

/**
 * Rate limiter for forgot password - very strict to prevent abuse
 * 3 requests per hour per IP
 */
const forgotPasswordRateLimiter = createIpRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 requests per hour per IP
  message: 'Too many password reset requests. Please try again later.',
});

/**
 * Rate limiter for reset password - strict but allows a few retries
 * 5 requests per 15 minutes per IP
 */
const resetPasswordRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes per IP
  message: 'Too many password reset attempts. Please try again later.',
});

/**
 * Rate limiter for login - prevent brute force
 * 10 requests per 15 minutes per IP
 */
const loginRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 minutes per IP
  message: 'Too many login attempts. Please try again later.',
});

/**
 * Rate limiter for registration - prevent spam
 * 5 requests per hour per IP
 */
const registerRateLimiter = createIpRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 registrations per hour per IP
  message: 'Too many registration attempts. Please try again later.',
});

/**
 * Rate limiter for general API endpoints (users, admin, dashboard, profile, statistics, etc.)
 * Higher limits for general API usage
 */
const generalApiLimiter = createUserRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // 500 requests per 15 minutes per user
  message: 'Too many requests. Please try again later.',
});

/**
 * Rate limiter for storage/file APIs - keeps existing limits
 * Applied to /api/files routes (upload, download, list, delete, storage usage)
 */
const storageApiLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 300, // 300 requests per hour per user (combines list, upload, download, delete, storage usage)
  message: 'Storage API limit exceeded. Please try again later.',
});

module.exports = {
  createUserRateLimiter,
  createIpRateLimiter,
  uploadRateLimiter,
  downloadRateLimiter,
  listRateLimiter,
  deleteRateLimiter,
  forgotPasswordRateLimiter,
  resetPasswordRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  generalApiLimiter,
  storageApiLimiter,
};