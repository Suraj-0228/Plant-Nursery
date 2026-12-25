const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  category: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: ['New', 'Resolved'],
    default: 'New',
  },
}, { timestamps: true });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
