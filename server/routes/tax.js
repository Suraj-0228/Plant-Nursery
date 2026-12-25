const express = require('express');
const router = express.Router();
const { getTaxRate, updateTaxRate } = require('../controllers/taxController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
  .get(getTaxRate)
  .put(protect, admin, updateTaxRate);

module.exports = router;
