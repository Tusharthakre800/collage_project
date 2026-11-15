const express = require('express');
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { createUserRateLimiter } = require('../middleware/rateLimiter');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

const notificationRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 200,
  message: 'Too many notification requests. Please try again later.',
});

router.use(authenticate);
router.use(notificationRateLimiter);

router.get('/', catchAsync(notificationController.getNotifications));
router.get('/unread-count', catchAsync(notificationController.getUnreadCount));
router.patch('/read-all', catchAsync(notificationController.markAllAsRead));
router.patch('/:id/read', catchAsync(notificationController.markAsRead));

module.exports = router;
