const express = require('express');
const router = express.Router();
const { updateUserProfile, changeUserPassword, getUserProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.route('/:id').get(protect, getUserProfile).put(protect, updateUserProfile);
router.route('/:id/password').put(protect, changeUserPassword);

module.exports = router;
