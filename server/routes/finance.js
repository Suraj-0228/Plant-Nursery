const express = require('express');
const router = express.Router();
const {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getFinanceSummary,
} = require('../controllers/financeController');
const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect, admin);

router.get('/summary', getFinanceSummary);
router.route('/expenses').get(getExpenses).post(createExpense);
router.route('/expenses/:id').put(updateExpense).delete(deleteExpense);

module.exports = router;
