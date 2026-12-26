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
const { protect, optionalProtect, admin } = require('../middleware/authMiddleware');

router.get('/', optionalProtect, getPlants);
router.get('/category/:category', optionalProtect, getPlantsByCategory);
router.get('/:id', optionalProtect, getPlantById);
router.post('/:id/reviews', protect, addPlantReview);
router.post('/', protect, admin, createPlant);
router.put('/:id', protect, admin, updatePlant);
router.delete('/:id', protect, admin, deletePlant);

module.exports = router;
