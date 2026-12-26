const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  items: [
    {
      plant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plant',
        required: true,
      },
      name: { type: String },
      image: { type: String },
      category: { type: String },
      price: { type: Number },
      costPrice: { type: Number },
      quantity: {
        type: Number,
        required: true,
        min: 1,
      },
    },
  ],
  subtotal: {
    type: Number,
    default: 0,
  },
  couponCode: {
    type: String,
    default: null,
  },
  discountAmount: {
    type: Number,
    default: 0,
  },
  taxRate: {
    type: Number,
    default: 5,
  },
  taxAmount: {
    type: Number,
    default: 0,
  },
  codFee: {
    type: Number,
    default: 0,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  shippingAddress: {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zip: { type: String, required: true },
    country: { type: String, required: true },
  },
  billingAddress: {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zip: { type: String, required: true },
    country: { type: String, required: true },
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: ['Card', 'UPI', 'COD'],
  },
  paymentStatus: {
    type: String,
    required: true,
    default: 'Pending',
    enum: ['Pending', 'Paid', 'Refunded'],
  },
  orderStatus: {
    type: String,
    required: true,
    default: 'Confirmed',
    enum: ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
  },
  orderDate: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Order', orderSchema);
