const Expense = require('../models/Expense');
const Order = require('../models/Order');
const Plant = require('../models/Plant');
const { calculateProfitAndLoss } = require('../utils/profitCalculator');

const VALID_CATEGORIES = Expense.EXPENSE_CATEGORIES;

// @desc    Get all business expenses (optional category, startDate, endDate filters)
// @route   GET /api/finance/expenses
// @access  Private/Admin
const getExpenses = async (req, res) => {
  try {
    const query = {};
    if (req.query.category && req.query.category !== 'All') {
      query.category = req.query.category;
    }

    if (req.query.startDate || req.query.endDate) {
      query.expenseDate = {};
      if (req.query.startDate) {
        const start = new Date(req.query.startDate);
        if (!Number.isNaN(start.getTime())) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.startDate).trim())) {
            start.setHours(0, 0, 0, 0);
          }
          query.expenseDate.$gte = start;
        }
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        if (!Number.isNaN(end.getTime())) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.endDate).trim())) {
            end.setHours(23, 59, 59, 999);
          }
          query.expenseDate.$lte = end;
        }
      }
      if (Object.keys(query.expenseDate).length === 0) {
        delete query.expenseDate;
      }
    }

    const expenses = await Expense.find(query).sort({ expenseDate: -1, createdAt: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch expenses' });
  }
};

// @desc    Create a new business expense
// @route   POST /api/finance/expenses
// @access  Private/Admin
const createExpense = async (req, res) => {
  try {
    const { title, category, amount, expenseDate, notes } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Expense title is required' });
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Expense amount must be greater than 0' });
    }

    const chosenCategory = category || 'Other';
    if (!VALID_CATEGORIES.includes(chosenCategory)) {
      return res.status(400).json({ message: 'Invalid expense category' });
    }

    const parsedDate = expenseDate ? new Date(expenseDate) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid expense date' });
    }

    const expense = await Expense.create({
      title: String(title).trim(),
      category: chosenCategory,
      amount: Number(numericAmount.toFixed(2)),
      expenseDate: parsedDate,
      notes: notes ? String(notes).trim() : '',
      createdBy: req.user?._id,
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to record expense' });
  }
};

// @desc    Update an expense
// @route   PUT /api/finance/expenses/:id
// @access  Private/Admin
const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const { title, category, amount, expenseDate, notes } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: 'Expense title cannot be empty' });
      }
      expense.title = String(title).trim();
    }

    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Invalid expense category' });
      }
      expense.category = category;
    }

    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ message: 'Expense amount must be greater than 0' });
      }
      expense.amount = Number(numericAmount.toFixed(2));
    }

    if (expenseDate !== undefined) {
      const parsedDate = new Date(expenseDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid expense date' });
      }
      expense.expenseDate = parsedDate;
    }

    if (notes !== undefined) {
      expense.notes = String(notes).trim();
    }

    const updated = await expense.save();
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update expense' });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/finance/expenses/:id
// @access  Private/Admin
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    await expense.deleteOne();
    res.json({ message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete expense' });
  }
};

// @desc    Get Profit & Loss financial summary
// @route   GET /api/finance/summary
// @access  Private/Admin
const getFinanceSummary = async (req, res) => {
  try {
    const { startDate, endDate, scope } = req.query;

    const [orders, expenses, plants] = await Promise.all([
      Order.find({}).populate('items.plant', 'name category price costPrice image'),
      Expense.find({}),
      Plant.find({}).select('name price costPrice category stock'),
    ]);

    const report = calculateProfitAndLoss({
      orders,
      expenses,
      plants,
      startDate: startDate || null,
      endDate: endDate || null,
      scope: scope === 'active' ? 'active' : 'delivered',
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: 'Failed to calculate profit & loss summary' });
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getFinanceSummary,
};
