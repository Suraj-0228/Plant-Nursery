const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { signToken, verifyToken, getJwtSecret } = require('../utils/token');
const { createRateLimiter } = require('../middleware/rateLimit');
const Order = require('../models/Order');
const Plant = require('../models/Plant');
const Tax = require('../models/Tax');
const Coupon = require('../models/Coupon');
const orderController = require('../controllers/orderController');
const plantController = require('../controllers/plantController');
const financeController = require('../controllers/financeController');
const { calculateProfitAndLoss } = require('../utils/profitCalculator');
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
    const plantDoc = { _id: 'p1', name: 'Tulsi', category: 'Herbs & Vegetables', price: 200, costPrice: 110, stock: 10, image: 'img' };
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
      assert.equal(savedOrder.items[0].costPrice, 110);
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

  it('lists active non-expired coupons with public fields only', async () => {
    const origFind = Coupon.find;
    Coupon.find = () => ({
      select: () => ({
        sort: async () => [{ code: 'GREEN10', discountPercent: 10, minOrderAmount: 200, expiresAt: null }],
      }),
    });

    try {
      const res = makeRes();
      await couponController.getActiveCoupons({}, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.length, 1);
      assert.equal(res.body[0].code, 'GREEN10');
    } finally {
      Coupon.find = origFind;
    }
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

describe('Plant Cost Price Privacy & Validation', () => {
  it('hides costPrice from public plant requests and includes it for admins', async () => {
    const origFind = Plant.find;
    Plant.find = () => ({
      sort: async () => [{ _id: 'p1', name: 'Tulsi', price: 200, costPrice: 110 }],
    });

    try {
      const publicRes = makeRes();
      await plantController.getPlants({ query: {} }, publicRes);
      assert.equal(publicRes.statusCode, 200);
      assert.equal(publicRes.body[0].costPrice, undefined);

      const adminRes = makeRes();
      await plantController.getPlants({ query: {}, user: { isAdmin: true } }, adminRes);
      assert.equal(adminRes.statusCode, 200);
      assert.equal(adminRes.body[0].costPrice, 110);
    } finally {
      Plant.find = origFind;
    }
  });

  it('rejects negative costPrice when creating a plant', async () => {
    const res = makeRes();
    await plantController.createPlant(
      { body: { name: 'Fern', category: 'Indoor', price: 250, costPrice: -10, image: 'https://x.com/a.jpg', careDifficulty: 'Easy' } },
      res
    );
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Cost price/);
  });
});

describe('Profit & Loss Calculator & Expense Validation', () => {
  it('calculates net profit accurately after COGS, discounts, and operating expenses (excluding GST)', () => {
    const now = new Date('2026-12-15T10:00:00Z');
    const plants = [
      { _id: 'p1', name: 'Tulsi', price: 200, costPrice: 100 },
      { _id: 'p2', name: 'Neem', price: 500, costPrice: 0 },
    ];
    const orders = [
      {
        orderStatus: 'Delivered',
        orderDate: new Date('2026-12-10T10:00:00Z'),
        subtotal: 400,
        discountAmount: 40,
        taxAmount: 18,
        codFee: 50,
        totalAmount: 428,
        items: [{ plant: { _id: 'p1', name: 'Tulsi', costPrice: 100 }, name: 'Tulsi', price: 200, costPrice: 100, quantity: 2 }],
      },
      {
        orderStatus: 'Cancelled',
        orderDate: new Date('2026-12-11T10:00:00Z'),
        subtotal: 500,
        discountAmount: 0,
        taxAmount: 25,
        codFee: 0,
        totalAmount: 525,
        items: [{ plant: 'p2', name: 'Neem', price: 500, costPrice: 250, quantity: 1 }],
      },
    ];
    const expenses = [
      { title: 'Packaging', category: 'Packaging & Shipping', amount: 80, expenseDate: new Date('2026-12-12T10:00:00Z') },
    ];

    const report = calculateProfitAndLoss({ orders, expenses, plants, now });
    // Net revenue (excl GST) = (400 - 40) + 50 = 410
    // COGS = 100 * 2 = 200 -> Gross Profit = 210
    // Operating expenses = 80 -> Net Profit = 130
    assert.equal(report.summary.status, 'Profit');
    assert.equal(report.summary.netRevenueExclTax, 410);
    assert.equal(report.summary.productCostCOGS, 200);
    assert.equal(report.summary.grossProfit, 210);
    assert.equal(report.summary.operatingExpenses, 80);
    assert.equal(report.summary.netProfit, 130);
    assert.equal(report.summary.taxCollected, 18);
    assert.equal(report.catalogAlerts.missingCostCount, 1);
  });

  it('identifies a net loss when costs exceed revenue', () => {
    const orders = [
      {
        orderStatus: 'Delivered',
        orderDate: new Date('2026-12-10T10:00:00Z'),
        subtotal: 300,
        discountAmount: 0,
        taxAmount: 15,
        codFee: 0,
        totalAmount: 315,
        items: [{ plant: 'p1', name: 'Tulsi', price: 300, costPrice: 200, quantity: 1 }],
      },
    ];
    const expenses = [
      { title: 'Rent', category: 'Rent & Utilities', amount: 250, expenseDate: new Date('2026-12-11T10:00:00Z') },
    ];

    const report = calculateProfitAndLoss({ orders, expenses, plants: [] });
    assert.equal(report.summary.status, 'Loss');
    assert.equal(report.summary.netProfit, -150);
  });

  it('rejects invalid expense inputs', async () => {
    const res1 = makeRes();
    await financeController.createExpense({ body: { title: '', amount: 100 } }, res1);
    assert.equal(res1.statusCode, 400);

    const res2 = makeRes();
    await financeController.createExpense({ body: { title: 'Rent', amount: 0, category: 'Rent & Utilities' } }, res2);
    assert.equal(res2.statusCode, 400);

    const res3 = makeRes();
    await financeController.createExpense({ body: { title: 'Rent', amount: 500, category: 'InvalidCategory' } }, res3);
    assert.equal(res3.statusCode, 400);
  });
});
