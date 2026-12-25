const Wishlist = require('../models/Wishlist');
const Plant = require('../models/Plant');
const { isSelfOrAdmin } = require('../middleware/authMiddleware');

// @desc    Get user wishlist
// @route   GET /api/wishlist/:userId
// @access  Private
const getWishlist = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!isSelfOrAdmin(req, userId)) {
      return res.status(403).json({ message: 'Not authorized to view this wishlist' });
    }

    const wishlist = await Wishlist.findOne({ user: userId }).populate('plants');
    if (!wishlist) {
      return res.status(200).json({ user: userId, plants: [] });
    }

    // Filter out null references if any plants were retired
    const validPlants = (wishlist.plants || []).filter(Boolean);
    res.json({ _id: wishlist._id, user: wishlist.user, plants: validPlants });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add plant to wishlist
// @route   POST /api/wishlist
// @access  Private
const addToWishlist = async (req, res) => {
  const { plantId } = req.body;
  const userId = req.user._id;

  try {
    const plantExists = await Plant.exists({ _id: plantId });
    if (!plantExists) {
      return res.status(404).json({ message: 'Plant not found' });
    }

    let wishlist = await Wishlist.findOne({ user: userId });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: userId, plants: [plantId] });
    } else if (!wishlist.plants.some((id) => id.toString() === String(plantId))) {
      wishlist.plants.push(plantId);
      await wishlist.save();
    }

    const populated = await Wishlist.findById(wishlist._id).populate('plants');
    res.status(201).json({
      _id: populated._id,
      user: populated.user,
      plants: (populated.plants || []).filter(Boolean),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Remove plant from wishlist
// @route   DELETE /api/wishlist
// @access  Private
const removeFromWishlist = async (req, res) => {
  const { plantId } = req.body;
  const userId = req.user._id;

  try {
    const wishlist = await Wishlist.findOne({ user: userId });

    if (wishlist) {
      wishlist.plants = wishlist.plants.filter((p) => p.toString() !== String(plantId));
      await wishlist.save();
    }

    const populated = wishlist ? await Wishlist.findById(wishlist._id).populate('plants') : null;
    res.json({
      user: userId,
      plants: populated ? (populated.plants || []).filter(Boolean) : [],
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
