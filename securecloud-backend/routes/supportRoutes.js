const express = require('express');
const supportController = require('../controllers/supportController');
const { authenticate } = require('../middleware/auth');
const { createUserRateLimiter } = require('../middleware/rateLimiter');
const { catchAsync } = require('../middleware/errorHandler');

const router = express.Router();

const supportRateLimiter = createUserRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: 'Too many support requests. Please try again later.',
});

router.use(authenticate);
router.use(supportRateLimiter);

router.post('/', catchAsync(supportController.createTicket));
router.get('/', catchAsync(supportController.getUserTickets));
router.get('/:id', catchAsync(supportController.getTicketDetails));

module.exports = router;
