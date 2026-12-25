const express = require('express');
const router = express.Router();
const {
  submitContactMessage,
  subscribeNewsletter,
  getContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getSubscribers,
  deleteSubscriber,
} = require('../controllers/supportController');
const { protect, admin } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimit');

const supportRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many submissions. Please try again shortly.',
});

router.post('/contact', supportRateLimiter, submitContactMessage);
router.post('/subscribe', supportRateLimiter, subscribeNewsletter);

router.get('/messages', protect, admin, getContactMessages);
router.patch('/messages/:id', protect, admin, updateContactMessageStatus);
router.delete('/messages/:id', protect, admin, deleteContactMessage);

router.get('/subscribers', protect, admin, getSubscribers);
router.delete('/subscribers/:id', protect, admin, deleteSubscriber);

module.exports = router;
