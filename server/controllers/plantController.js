const Plant = require('../models/Plant');

const serializePlant = (plant, includeCost) => {
  const obj = plant && typeof plant.toObject === 'function' ? plant.toObject() : { ...plant };
  if (!includeCost) {
    delete obj.costPrice;
  }
  return obj;
};

// @desc    Fetch all plants (supports optional query filters & pagination)
// @route   GET /api/plants
// @access  Public
const getPlants = async (req, res) => {
  try {
    const includeCost = Boolean(req.user?.isAdmin);
    const query = {};
    if (req.query.category && req.query.category !== 'All') {
      query.category = req.query.category;
    }
    if (req.query.difficulty && req.query.difficulty !== 'All') {
      query.careDifficulty = req.query.difficulty;
    }
    if (req.query.inStock === 'true') {
      query.stock = { $gt: 0 };
    }
    if (req.query.search) {
      const escaped = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const page = Number.parseInt(req.query.page, 10);
    const limit = Number.parseInt(req.query.limit, 10);

    if (Number.isInteger(page) && page > 0 && Number.isInteger(limit) && limit > 0) {
      const totalCount = await Plant.countDocuments(query);
      const plants = await Plant.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
      res.setHeader('X-Total-Count', String(totalCount));
      res.setHeader('X-Total-Pages', String(Math.ceil(totalCount / limit)));
      return res.json(plants.map((p) => serializePlant(p, includeCost)));
    }

    const plants = await Plant.find(query).sort({ createdAt: -1 });
    res.json(plants.map((p) => serializePlant(p, includeCost)));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Fetch plants by category
// @route   GET /api/plants/category/:category
// @access  Public
const getPlantsByCategory = async (req, res) => {
  try {
    const includeCost = Boolean(req.user?.isAdmin);
    const plants = await Plant.find({ category: req.params.category });
    res.json(plants.map((p) => serializePlant(p, includeCost)));
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Fetch single plant
// @route   GET /api/plants/:id
// @access  Public
const getPlantById = async (req, res) => {
  try {
    const includeCost = Boolean(req.user?.isAdmin);
    const plant = await Plant.findById(req.params.id);
    if (plant) {
      res.json(serializePlant(plant, includeCost));
    } else {
      res.status(404).json({ message: 'Plant not found' });
    }
  } catch (error) {
    res.status(400).json({ message: 'Invalid plant identifier' });
  }
};

// @desc    Create a new plant
// @route   POST /api/plants
// @access  Private/Admin
const createPlant = async (req, res) => {
  const { name, category, price, costPrice, image, careDifficulty, description, stock, careInstructions } = req.body;

  try {
    if (Number(price) <= 0) {
      return res.status(400).json({ message: 'Price must be greater than 0' });
    }
    if (costPrice !== undefined && costPrice !== '' && (!Number.isFinite(Number(costPrice)) || Number(costPrice) < 0)) {
      return res.status(400).json({ message: 'Cost price cannot be negative' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    const newPlant = new Plant({
      name,
      category,
      price: Number(price),
      costPrice: costPrice !== undefined && costPrice !== '' ? Number(costPrice) : 0,
      image,
      careDifficulty,
      description,
      stock: stock !== undefined ? Number(stock) : 50,
      careInstructions: careInstructions || undefined,
    });

    const savedPlant = await newPlant.save();
    res.status(201).json(savedPlant);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update a plant
// @route   PUT /api/plants/:id
// @access  Private/Admin
const updatePlant = async (req, res) => {
  const { name, category, price, costPrice, image, careDifficulty, description, stock, careInstructions } = req.body;

  try {
    const plant = await Plant.findById(req.params.id);

    if (!plant) {
      return res.status(404).json({ message: 'Plant not found' });
    }

    if (price !== undefined && Number(price) <= 0) {
      return res.status(400).json({ message: 'Price must be greater than 0' });
    }
    if (costPrice !== undefined && costPrice !== '' && (!Number.isFinite(Number(costPrice)) || Number(costPrice) < 0)) {
      return res.status(400).json({ message: 'Cost price cannot be negative' });
    }
    if (stock !== undefined && Number(stock) < 0) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    if (name !== undefined) plant.name = name;
    if (category !== undefined) plant.category = category;
    if (price !== undefined) plant.price = Number(price);
    if (costPrice !== undefined && costPrice !== '') plant.costPrice = Number(costPrice);
    if (description !== undefined) plant.description = description;
    if (image !== undefined) plant.image = image;
    if (careDifficulty !== undefined) plant.careDifficulty = careDifficulty;
    if (stock !== undefined) plant.stock = Number(stock);
    if (careInstructions !== undefined) {
      plant.careInstructions = {
        ...(plant.careInstructions ? plant.careInstructions.toObject?.() || plant.careInstructions : {}),
        ...careInstructions,
      };
    }

    const updatedPlant = await plant.save();
    res.json(updatedPlant);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete a plant
// @route   DELETE /api/plants/:id
// @access  Private/Admin
const deletePlant = async (req, res) => {
  try {
    const plant = await Plant.findById(req.params.id);

    if (plant) {
      await plant.deleteOne();
      res.json({ message: 'Plant removed' });
    } else {
      res.status(404).json({ message: 'Plant not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add or update a customer review on a plant
// @route   POST /api/plants/:id/reviews
// @access  Private
const addPlantReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be an integer between 1 and 5' });
    }
    if (!comment || comment.trim().length < 5) {
      return res.status(400).json({ message: 'Review comment must be at least 5 characters' });
    }

    const plant = await Plant.findById(req.params.id);
    if (!plant) {
      return res.status(404).json({ message: 'Plant not found' });
    }

    const existing = (plant.reviews || []).find(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (existing) {
      existing.rating = numericRating;
      existing.comment = comment.trim();
      existing.fullname = req.user.fullname;
    } else {
      plant.reviews.push({
        user: req.user._id,
        fullname: req.user.fullname,
        rating: numericRating,
        comment: comment.trim(),
      });
    }

    plant.numReviews = plant.reviews.length;
    const totalRating = plant.reviews.reduce((sum, r) => sum + r.rating, 0);
    plant.averageRating = plant.numReviews > 0 ? Number((totalRating / plant.numReviews).toFixed(1)) : 0;

    const updated = await plant.save();
    res.status(201).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to save review' });
  }
};

module.exports = {
  getPlants,
  getPlantsByCategory,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
  addPlantReview,
};
