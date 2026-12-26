const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Inventory & Supplies',
  'Packaging & Shipping',
  'Rent & Utilities',
  'Salaries & Labor',
  'Marketing',
  'Plant Loss & Wastage',
  'Other',
];

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      enum: EXPENSE_CATEGORIES,
      default: 'Other',
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const Expense = mongoose.model('Expense', expenseSchema);
Expense.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;

module.exports = Expense;
