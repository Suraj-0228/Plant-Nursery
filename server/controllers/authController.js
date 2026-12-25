const User = require('../models/User');
const Wishlist = require('../models/Wishlist');
const bcrypt = require('bcryptjs');
const { signToken } = require('../utils/token');
const { isSelfOrAdmin } = require('../middleware/authMiddleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sanitizeUser = (user) => ({
  _id: user._id,
  fullname: user.fullname,
  email: user.email,
  username: user.username,
  isAdmin: user.isAdmin,
  isBlocked: user.isBlocked,
  phone: user.phone || '',
  address: user.address || {},
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const { fullname, email, username, password } = req.body;

  try {
    if (!fullname || !email || !username || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (password.length < 6 || password.length > 64) {
      return res.status(400).json({ message: 'Password must be between 6 and 64 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();

    const emailExists = await User.findOne({ email: normalizedEmail });
    if (emailExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const usernameExists = await User.findOne({ username: normalizedUsername });
    if (usernameExists) {
      return res.status(400).json({ message: 'This username is already taken' });
    }

    const user = await User.create({
      fullname: fullname.trim(),
      email: normalizedEmail,
      username: normalizedUsername,
      password,
    });

    const token = signToken({ id: user._id.toString(), isAdmin: user.isAdmin });

    res.status(201).json({
      ...sanitizeUser(user),
      token,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (user && (await bcrypt.compare(password, user.password))) {
      if (user.isBlocked) {
        return res.status(403).json({ message: 'Your account has been blocked by an administrator' });
      }

      const token = signToken({ id: user._id.toString(), isAdmin: user.isAdmin });

      return res.json({
        ...sanitizeUser(user),
        token,
      });
    }

    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all users (never expose password hashes)
// @route   GET /api/auth
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete user (self or admin)
// @route   DELETE /api/auth/:id
// @access  Private
const deleteUser = async (req, res) => {
  try {
    if (!isSelfOrAdmin(req, req.params.id)) {
      return res.status(403).json({ message: 'Not authorized to delete this account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Wishlist.deleteOne({ user: user._id });
    await user.deleteOne();
    res.json({ message: 'User removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user (self or admin; only admin can toggle isAdmin/isBlocked)
// @route   PUT /api/auth/:id
// @access  Private
const updateUser = async (req, res) => {
  try {
    if (!isSelfOrAdmin(req, req.params.id)) {
      return res.status(403).json({ message: 'Not authorized to update this account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextFullname = req.body.fullname !== undefined ? req.body.fullname : req.body.fullName;
    if (nextFullname !== undefined) user.fullname = nextFullname.trim();

    if (req.body.email !== undefined) {
      const normalizedEmail = req.body.email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Invalid email address' });
      }
      const existingEmail = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (existingEmail) {
        return res.status(400).json({ message: 'Email is already in use by another account' });
      }
      user.email = normalizedEmail;
    }

    if (req.body.username !== undefined) {
      const normalizedUsername = req.body.username.trim();
      const existingUsername = await User.findOne({ username: normalizedUsername, _id: { $ne: user._id } });
      if (existingUsername) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = normalizedUsername;
    }

    if (req.user.isAdmin) {
      if (req.body.isAdmin !== undefined) user.isAdmin = Boolean(req.body.isAdmin);
      if (req.body.isBlocked !== undefined) user.isBlocked = Boolean(req.body.isBlocked);
    }

    const updatedUser = await user.save();
    res.json(sanitizeUser(updatedUser));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { registerUser, loginUser, getUsers, deleteUser, updateUser };
