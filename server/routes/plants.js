const express = require('express');
const router = express.Router();
const {
  getPlants,
  getPlantsByCategory,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
  addPlantReview,
} = require('../controllers/plantController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/', getPlants);
router.get('/category/:category', getPlantsByCategory);
router.get('/:id', getPlantById);
router.post('/:id/reviews', protect, addPlantReview);
router.post('/', protect, admin, createPlant);
router.put('/:id', protect, admin, updatePlant);
router.delete('/:id', protect, admin, deletePlant);

module.exports = router;
