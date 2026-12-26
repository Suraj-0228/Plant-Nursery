const Coupon = require('../models/Coupon');

const parseExpiryEndOfDay = (raw) => {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  if (
    (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) ||
    (d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0)
  ) {
    d.setUTCHours(23, 59, 59, 999);
  }
  return d;
};

const isCouponExpired = (coupon, now = new Date()) => {
  if (!coupon?.expiresAt) return false;
  const expiry = parseExpiryEndOfDay(coupon.expiresAt);
  return Boolean(expiry && expiry < now);
};

exports.isCouponExpired = isCouponExpired;

exports.validateCoupon = async (req, res) => {
  try {
    const { code, subtotal = 0 } = req.body;
    if (!code || !String(code).trim()) {
      return res.status(400).json({ message: 'Please enter a promo code' });
    }

    const normalizedCode = String(code).trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: normalizedCode });

    if (!coupon || coupon.isActive === false) {
      return res.status(404).json({ message: `Promo code "${normalizedCode}" is invalid or inactive` });
    }

    if (isCouponExpired(coupon)) {
      return res.status(400).json({ message: `Promo code "${normalizedCode}" has expired` });
    }

    const numericSubtotal = Number(subtotal) || 0;
    if (numericSubtotal < (coupon.minOrderAmount || 0)) {
      return res.status(400).json({
        message: `Minimum order of ₹${coupon.minOrderAmount} required to apply "${normalizedCode}"`,
      });
    }

    const discountAmount = Number(((numericSubtotal * coupon.discountPercent) / 100).toFixed(2));
    res.json({
      valid: true,
      code: coupon.code,
      discountPercent: coupon.discountPercent,
      minOrderAmount: coupon.minOrderAmount,
      expiresAt: coupon.expiresAt || null,
      discountAmount,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to validate promo code' });
  }
};

exports.getActiveCoupons = async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: { $ne: false },
    })
      .select('code discountPercent minOrderAmount expiresAt -_id')
      .sort({ discountPercent: -1 });

    const active = coupons.filter((c) => !isCouponExpired(c, now));
    res.json(active);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load active coupons' });
  }
};

exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: 'Failed to load coupons' });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const { code, discountPercent, minOrderAmount = 0, isActive = true, expiresAt = null } = req.body;
    if (!code || !String(code).trim()) {
      return res.status(400).json({ message: 'Coupon code is required' });
    }

    const normalizedCode = String(code).trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(normalizedCode)) {
      return res.status(400).json({ message: 'Code must be 3-20 alphanumeric characters' });
    }

    const pct = Number(discountPercent);
    if (Number.isNaN(pct) || pct < 1 || pct > 90) {
      return res.status(400).json({ message: 'Discount must be between 1% and 90%' });
    }

    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(400).json({ message: `Coupon "${normalizedCode}" already exists` });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      discountPercent: pct,
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      isActive: Boolean(isActive),
      expiresAt: expiresAt ? parseExpiryEndOfDay(expiresAt) : null,
    });

    res.status(201).json(coupon);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to create coupon' });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }

    if (req.body.discountPercent !== undefined) {
      const pct = Number(req.body.discountPercent);
      if (Number.isNaN(pct) || pct < 1 || pct > 90) {
        return res.status(400).json({ message: 'Discount must be between 1% and 90%' });
      }
      coupon.discountPercent = pct;
    }
    if (req.body.minOrderAmount !== undefined) {
      coupon.minOrderAmount = Math.max(0, Number(req.body.minOrderAmount) || 0);
    }
    if (req.body.isActive !== undefined) {
      coupon.isActive = Boolean(req.body.isActive);
    }
    if (req.body.expiresAt !== undefined) {
      coupon.expiresAt = req.body.expiresAt ? parseExpiryEndOfDay(req.body.expiresAt) : null;
    }

    const updated = await coupon.save();
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message || 'Failed to update coupon' });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }
    await coupon.deleteOne();
    res.json({ message: 'Coupon deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete coupon' });
  }
};
