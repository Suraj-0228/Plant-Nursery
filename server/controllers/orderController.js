const Order = require('../models/Order');
const Plant = require('../models/Plant');
const Tax = require('../models/Tax');
const Coupon = require('../models/Coupon');
const { isCouponExpired } = require('./couponController');
const { isSelfOrAdmin } = require('../middleware/authMiddleware');

const COD_HANDLING_FEE = 50;

// Create a new order
exports.createOrder = async (req, res) => {
  const decrementedItems = [];

  try {
    const { items, shippingAddress, billingAddress, paymentMethod, couponCode } = req.body;
    const userId = req.user._id;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Order must contain at least one item' });
    }

    if (!['Card', 'UPI', 'COD'].includes(paymentMethod)) {
      return res.status(400).json({ success: false, error: 'Invalid payment method' });
    }

    let subtotal = 0;
    const orderItems = [];

    // Pass 1: Fetch plants, validate quantities, and build price/name snapshots
    for (const item of items) {
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ success: false, error: 'Item quantity must be a positive integer' });
      }

      const plant = await Plant.findById(item.plant);
      if (!plant) {
        return res.status(404).json({ success: false, error: `Plant with id ${item.plant} not found` });
      }
      if (plant.stock < qty) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for "${plant.name}". Only ${plant.stock} units available.`,
        });
      }

      orderItems.push({
        plant: plant._id,
        name: plant.name,
        image: plant.image,
        category: plant.category,
        price: plant.price,
        costPrice: Number(plant.costPrice || 0),
        quantity: qty,
      });
      subtotal += plant.price * qty;
    }

    const subtotalRounded = Number(subtotal.toFixed(2));

    // Validate optional coupon before touching stock
    let appliedCoupon = null;
    let discountAmount = 0;
    if (couponCode && String(couponCode).trim()) {
      const normalizedCode = String(couponCode).trim().toUpperCase();
      appliedCoupon = await Coupon.findOne({ code: normalizedCode });

      if (!appliedCoupon || appliedCoupon.isActive === false) {
        return res.status(400).json({ success: false, error: `Coupon "${normalizedCode}" is invalid or inactive` });
      }
      if (isCouponExpired(appliedCoupon)) {
        return res.status(400).json({ success: false, error: `Coupon "${normalizedCode}" has expired` });
      }
      if (subtotalRounded < (appliedCoupon.minOrderAmount || 0)) {
        return res.status(400).json({
          success: false,
          error: `Minimum order of ₹${appliedCoupon.minOrderAmount} required for coupon "${normalizedCode}"`,
        });
      }
      discountAmount = Number(((subtotalRounded * appliedCoupon.discountPercent) / 100).toFixed(2));
    }

    // Pass 2: Atomic stock decrement with rollback on race condition
    for (const item of orderItems) {
      const updated = await Plant.findOneAndUpdate(
        { _id: item.plant, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        for (const prev of decrementedItems) {
          await Plant.findByIdAndUpdate(prev.plant, { $inc: { stock: prev.quantity } });
        }
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for "${item.name}". Please review your cart and try again.`,
        });
      }

      decrementedItems.push(item);
    }

    // Fetch dynamic tax rate from database
    let taxRate = 5;
    const taxSetting = await Tax.findOne();
    if (taxSetting) {
      taxRate = taxSetting.rate;
    }

    const taxableSubtotal = Math.max(0, Number((subtotalRounded - discountAmount).toFixed(2)));
    const taxAmount = Number(((taxableSubtotal * taxRate) / 100).toFixed(2));
    const codFee = paymentMethod === 'COD' ? COD_HANDLING_FEE : 0;
    const totalAmount = Number((taxableSubtotal + taxAmount + codFee).toFixed(2));

    const order = new Order({
      user: userId,
      items: orderItems,
      subtotal: subtotalRounded,
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      discountAmount,
      taxRate,
      taxAmount,
      codFee,
      totalAmount,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
      orderStatus: 'Confirmed',
    });

    await order.save();

    if (appliedCoupon) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usageCount: 1 } });
    }

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    for (const prev of decrementedItems) {
      await Plant.findByIdAndUpdate(prev.plant, { $inc: { stock: prev.quantity } });
    }
    res.status(400).json({ success: false, error: error.message });
  }
};

const sanitizeCustomerOrder = (order, includeCost) => {
  const obj = order && typeof order.toObject === 'function' ? order.toObject() : { ...order };
  if (!includeCost && Array.isArray(obj.items)) {
    obj.items = obj.items.map((item) => {
      const nextItem = { ...item };
      delete nextItem.costPrice;
      if (nextItem.plant && typeof nextItem.plant === 'object') {
        const nextPlant = { ...nextItem.plant };
        delete nextPlant.costPrice;
        nextItem.plant = nextPlant;
      }
      return nextItem;
    });
  }
  return obj;
};

// Get all orders for a user (supports optional ?page=&limit=)
exports.getOrders = async (req, res) => {
  try {
    if (!isSelfOrAdmin(req, req.params.userId)) {
      return res.status(403).json({ success: false, error: 'Not authorized to view these orders' });
    }

    const includeCost = Boolean(req.user?.isAdmin);
    const query = { user: req.params.userId };
    const page = Number.parseInt(req.query.page, 10);
    const limit = Number.parseInt(req.query.limit, 10);

    if (Number.isInteger(page) && page > 0 && Number.isInteger(limit) && limit > 0) {
      const totalCount = await Order.countDocuments(query);
      const orders = await Order.find(query)
        .populate('items.plant')
        .sort({ orderDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
      res.setHeader('X-Total-Count', String(totalCount));
      res.setHeader('X-Total-Pages', String(Math.ceil(totalCount / limit)));
      return res.status(200).json({ success: true, data: orders.map((o) => sanitizeCustomerOrder(o, includeCost)) });
    }

    const orders = await Order.find(query)
      .populate('items.plant')
      .sort({ orderDate: -1 });
    res.status(200).json({ success: true, data: orders.map((o) => sanitizeCustomerOrder(o, includeCost)) });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Cancel an order
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    if (!isSelfOrAdmin(req, order.user)) {
      return res.status(403).json({ success: false, error: 'Not authorized to cancel this order' });
    }

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'Order is already cancelled' });
    }

    if (order.orderStatus === 'Delivered' || order.orderStatus === 'Shipped') {
      return res.status(400).json({ success: false, error: 'Cannot cancel an order that has been shipped or delivered' });
    }

    for (const item of order.items) {
      await Plant.findByIdAndUpdate(item.plant, { $inc: { stock: item.quantity } });
    }

    order.orderStatus = 'Cancelled';
    if (order.paymentStatus === 'Paid') {
      order.paymentStatus = 'Refunded';
    }
    await order.save();

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Get all orders (admin, supports optional ?page=&limit=)
exports.getAllOrders = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page, 10);
    const limit = Number.parseInt(req.query.limit, 10);

    if (Number.isInteger(page) && page > 0 && Number.isInteger(limit) && limit > 0) {
      const totalCount = await Order.countDocuments({});
      const orders = await Order.find({})
        .populate('user', 'fullname email')
        .populate('items.plant')
        .sort({ orderDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
      res.setHeader('X-Total-Count', String(totalCount));
      res.setHeader('X-Total-Pages', String(Math.ceil(totalCount / limit)));
      return res.status(200).json({ success: true, data: orders });
    }

    const orders = await Order.find({})
      .populate('user', 'fullname email')
      .populate('items.plant')
      .sort({ orderDate: -1 });
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// Update order status (admin)
exports.updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'Cannot change the status of a cancelled order' });
    }

    if (order.orderStatus === 'Delivered') {
      return res.status(400).json({ success: false, error: 'Delivered orders are finalized and cannot be modified' });
    }

    if (req.body.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'Admins cannot cancel customer orders' });
    }

    const statusFlow = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];
    const currentIndex = statusFlow.indexOf(order.orderStatus);
    const nextIndex = statusFlow.indexOf(req.body.orderStatus);

    if (nextIndex === -1) {
      return res.status(400).json({ success: false, error: 'Invalid order status' });
    }

    if (nextIndex < currentIndex) {
      return res.status(400).json({
        success: false,
        error: `Cannot revert order status from "${order.orderStatus}" back to "${req.body.orderStatus}"`,
      });
    }

    if (nextIndex === currentIndex) {
      return res.status(400).json({
        success: false,
        error: `Order is already marked as "${order.orderStatus}"`,
      });
    }

    order.orderStatus = req.body.orderStatus;

    if (order.paymentMethod === 'COD') {
      order.paymentStatus = req.body.orderStatus === 'Delivered' ? 'Paid' : 'Pending';
    }

    await order.save();

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
