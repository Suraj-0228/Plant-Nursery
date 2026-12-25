const ContactMessage = require('../models/ContactMessage');
const Subscriber = require('../models/Subscriber');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.submitContactMessage = async (req, res) => {
  try {
    const { fullName, email, category, message } = req.body;

    if (!fullName || fullName.trim().length < 3) {
      return res.status(400).json({ message: 'Full name must be at least 3 characters' });
    }
    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (!category) {
      return res.status(400).json({ message: 'Inquiry category is required' });
    }
    if (!message || message.trim().length < 10) {
      return res.status(400).json({ message: 'Message must be at least 10 characters' });
    }

    const saved = await ContactMessage.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      category,
      message: message.trim(),
    });

    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit contact inquiry' });
  }
};

exports.subscribeNewsletter = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const normalized = email.trim().toLowerCase();
    const existing = await Subscriber.findOne({ email: normalized });
    if (existing) {
      return res.status(200).json({
        success: true,
        alreadySubscribed: true,
        message: 'You are already subscribed to our Green Family newsletter!',
      });
    }

    await Subscriber.create({ email: normalized });
    res.status(201).json({
      success: true,
      alreadySubscribed: false,
      message: 'Welcome to the Green Family! You are now subscribed to our newsletters.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to subscribe to newsletter' });
  }
};

exports.getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find({}).sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load contact messages' });
  }
};

exports.updateContactMessageStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['New', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    msg.status = status;
    const updated = await msg.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update inquiry status' });
  }
};

exports.deleteContactMessage = async (req, res) => {
  try {
    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }
    await msg.deleteOne();
    res.json({ message: 'Inquiry deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete inquiry' });
  }
};

exports.getSubscribers = async (req, res) => {
  try {
    const subscribers = await Subscriber.find({}).sort({ createdAt: -1 });
    res.json(subscribers);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load subscribers' });
  }
};

exports.deleteSubscriber = async (req, res) => {
  try {
    const sub = await Subscriber.findById(req.params.id);
    if (!sub) {
      return res.status(404).json({ message: 'Subscriber not found' });
    }
    await sub.deleteOne();
    res.json({ message: 'Subscriber removed' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to remove subscriber' });
  }
};
