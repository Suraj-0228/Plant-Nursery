const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { isSelfOrAdmin } = require('../middleware/authMiddleware');

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    if (!isSelfOrAdmin(req, req.params.id)) {
      return res.status(403).json({ message: 'Not authorized to update this profile' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextFullname = req.body.fullName !== undefined ? req.body.fullName : req.body.fullname;
    if (nextFullname !== undefined) user.fullname = nextFullname.trim();
    if (req.body.email !== undefined) user.email = req.body.email.trim().toLowerCase();
    if (req.body.phone !== undefined) user.phone = req.body.phone;

    if (req.body.address) {
      const existingAddr = user.address || {};
      user.address = {
        street: req.body.address.street !== undefined ? req.body.address.street : existingAddr.street,
        city: req.body.address.city !== undefined ? req.body.address.city : existingAddr.city,
        state: req.body.address.state !== undefined ? req.body.address.state : existingAddr.state,
        zip: req.body.address.zip !== undefined ? req.body.address.zip : existingAddr.zip,
        country: req.body.address.country !== undefined ? req.body.address.country : existingAddr.country,
      };
    }

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      fullname: updatedUser.fullname,
      email: updatedUser.email,
      username: updatedUser.username,
      isAdmin: updatedUser.isAdmin,
      phone: updatedUser.phone || '',
      address: updatedUser.address || {},
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Failed to update user profile' });
  }
};

// @desc    Change user password
// @route   PUT /api/users/:id/password
// @access  Private
const changeUserPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  try {
    if (!isSelfOrAdmin(req, req.params.id)) {
      return res.status(403).json({ message: 'Not authorized to change this password' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required' });
    }
    if (newPassword.length < 6 || newPassword.length > 64) {
      return res.status(400).json({ message: 'New password must be between 6 and 64 characters' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user profile details
// @route   GET /api/users/:id
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    if (!isSelfOrAdmin(req, req.params.id)) {
      return res.status(403).json({ message: 'Not authorized to view this profile' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (user) {
      res.json({
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        username: user.username,
        isAdmin: user.isAdmin,
        phone: user.phone || '',
        address: user.address || {},
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { updateUserProfile, changeUserPassword, getUserProfile };
