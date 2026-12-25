const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { signToken, verifyToken, getJwtSecret } = require('../utils/token');
const { createRateLimiter } = require('../middleware/rateLimit');
const Order = require('../models/Order');
const Plant = require('../models/Plant');
const Tax = require('../models/Tax');
const Coupon = require('../models/Coupon');
const orderController = require('../controllers/orderController');
const couponController = require('../controllers/couponController');
const supportController = require('../controllers/supportController');

const makeRes = () => {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('JWT Token Utility', () => {
  it('signs and verifies a valid token', () => {
    const token = signToken({ id: 'user-123', isAdmin: false });
    const decoded = verifyToken(token);
    assert.equal(decoded.id, 'user-123');
    assert.equal(decoded.isAdmin, false);
  });

  it('rejects tampered tokens', () => {
    const token = signToken({ id: 'user-123', isAdmin: false });
    const parts = token.split('.');
    parts[1] = Buffer.from(JSON.stringify({ id: 'user-123', isAdmin: true })).toString('base64url');
    assert.throws(() => verifyToken(parts.join('.')), /Invalid token signature/);
  });

  it('rejects expired tokens', () => {
    const token = signToken({ id: 'user-123' }, -10);
    assert.throws(() => verifyToken(token), /Token expired/);
  });

  it('requires strong JWT_SECRET in production mode', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      assert.throws(() => getJwtSecret(), /JWT_SECRET environment variable/);

      process.env.JWT_SECRET = 'super-strong-production-secret-key';
      assert.equal(getJwtSecret(), 'super-strong-production-secret-key');
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });
});

describe('Rate Limiter Middleware', () => {
  it('allows requests under limit and blocks requests above limit with 429', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: 'Slow down' });
    let nextCount = 0;
    const next = () => { nextCount += 1; };

    const res1 = makeRes();
    limiter({ ip: '1.2.3.4' }, res1, next);
    assert.equal(nextCount, 1);
    assert.equal(res1.headers['X-RateLimit-Remaining'], '1');

    const res2 = makeRes();
    limiter({ ip: '1.2.3.4' }, res2, next);
    assert.equal(nextCount, 2);
    assert.equal(res2.headers['X-RateLimit-Remaining'], '0');

    const res3 = makeRes();
    limiter({ ip: '1.2.3.4' }, res3, next);
    assert.equal(nextCount, 2);
    assert.equal(res3.statusCode, 429);
    assert.equal(res3.body.message, 'Slow down');
  });
});

describe('Order Status Transition & COD Payment Rules', () => {
  let mockOrder;

  beforeEach(() => {
    Order.findById = async () => mockOrder;
  });

  it('enforces forward-only status transitions and keeps COD Pending until Delivered', async () => {
    mockOrder = {
      orderStatus: 'Confirmed',
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      save: async () => {},
    };

    const res1 = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o1' }, body: { orderStatus: 'Processing' } }, res1);
    assert.equal(res1.statusCode, 200);
    assert.equal(mockOrder.orderStatus, 'Processing');
    assert.equal(mockOrder.paymentStatus, 'Pending');

    // Revert attempt must fail
    const res2 = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o1' }, body: { orderStatus: 'Confirmed' } }, res2);
    assert.equal(res2.statusCode, 400);

    // Shipped keeps COD Pending
    const res3 = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o1' }, body: { orderStatus: 'Shipped' } }, res3);
    assert.equal(res3.statusCode, 200);
    assert.equal(mockOrder.paymentStatus, 'Pending');

    // Delivered marks COD Paid
    const res4 = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o1' }, body: { orderStatus: 'Delivered' } }, res4);
    assert.equal(res4.statusCode, 200);
    assert.equal(mockOrder.orderStatus, 'Delivered');
    assert.equal(mockOrder.paymentStatus, 'Paid');

    // Delivered is locked
    const res5 = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o1' }, body: { orderStatus: 'Shipped' } }, res5);
    assert.equal(res5.statusCode, 400);
  });

  it('locks customer-cancelled orders against admin changes', async () => {
    mockOrder = {
      orderStatus: 'Cancelled',
      paymentMethod: 'Card',
      paymentStatus: 'Refunded',
      save: async () => {},
    };

    const res = makeRes();
    await orderController.updateOrderStatus({ params: { id: 'o2' }, body: { orderStatus: 'Processing' } }, res);
    assert.equal(res.statusCode, 400);
  });
});

describe('Order Creation, Stock Rollback & Coupon Calculation', () => {
  it('calculates coupon discount, GST, and COD fee accurately', async () => {
    const plantDoc = { _id: 'p1', name: 'Tulsi', category: 'Herbs & Vegetables', price: 200, stock: 10, image: 'img' };
    Plant.findById = async () => plantDoc;
    Plant.findOneAndUpdate = async () => ({ ...plantDoc, stock: 8 });
    Tax.findOne = async () => ({ rate: 10 });
    Coupon.findOne = async () => ({
      _id: 'c1',
      code: 'GREEN10',
      discountPercent: 10,
      minOrderAmount: 100,
      isActive: true,
      expiresAt: null,
    });
    Coupon.findByIdAndUpdate = async () => {};

    let savedOrder = null;
    const origSave = Order.prototype.save;
    Order.prototype.save = async function saveStub() {
      savedOrder = this;
      return this;
    };

    try {
      const req = {
        user: { _id: '507f1f77bcf86cd799439011' },
        body: {
          items: [{ plant: '507f1f77bcf86cd799439012', quantity: 2 }],
          couponCode: 'green10',
          paymentMethod: 'COD',
          shippingAddress: {
            fullName: 'Aarav',
            email: 'aarav@example.com',
            phone: '9876543210',
            street: '42 Enclave',
            city: 'Bengaluru',
            state: 'KA',
            zip: '560038',
            country: 'India',
          },
        },
      };
      const res = makeRes();
      await orderController.createOrder(req, res);

      assert.equal(res.statusCode, 201);
      assert.equal(savedOrder.subtotal, 400);
      assert.equal(savedOrder.discountAmount, 40); // 10% of 400
      assert.equal(savedOrder.taxAmount, 36); // 10% of (400 - 40)
      assert.equal(savedOrder.codFee, 50);
      assert.equal(savedOrder.totalAmount, 446); // 360 + 36 + 50
      assert.equal(savedOrder.paymentStatus, 'Pending');
    } finally {
      Order.prototype.save = origSave;
    }
  });

  it('rejects empty items and invalid quantities', async () => {
    const res1 = makeRes();
    await orderController.createOrder(
      { user: { _id: 'u1' }, body: { items: [], paymentMethod: 'Card' } },
      res1
    );
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    await orderController.createOrder(
      { user: { _id: 'u1' }, body: { items: [{ plant: 'p1', quantity: -2 }], paymentMethod: 'Card' } },
      res2
    );
    assert.equal(res2.statusCode, 400);
  });
});

describe('Coupon & Support Input Validation', () => {
  it('validates promo code minimum order threshold', async () => {
    Coupon.findOne = async () => ({
      code: 'SAVE20',
      discountPercent: 20,
      minOrderAmount: 500,
      isActive: true,
      expiresAt: null,
    });

    const res = makeRes();
    await couponController.validateCoupon({ body: { code: 'save20', subtotal: 300 } }, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Minimum order/);
  });

  it('rejects short contact messages cleanly', async () => {
    const res = makeRes();
    await supportController.submitContactMessage(
      { body: { fullName: 'Meera', email: 'meera@example.com', category: 'General', message: 'Hi' } },
      res
    );
    assert.equal(res.statusCode, 400);
  });
});
