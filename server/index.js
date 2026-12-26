const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

// Load .env if present (Node 20.6+)
try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(path.join(__dirname, '.env'));
  }
} catch {
  // .env is optional in local development
}

const { getJwtSecret } = require('./utils/token');
getJwtSecret(); // Fail fast in production if JWT_SECRET is missing/weak

const authRoutes = require('./routes/auth');
const plantRoutes = require('./routes/plants');
const wishlistRoutes = require('./routes/wishlist');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');
const taxRoutes = require('./routes/tax');
const supportRoutes = require('./routes/support');
const couponRoutes = require('./routes/coupons');
const financeRoutes = require('./routes/finance');

const app = express();
const port = process.env.PORT || 5000;

// Security headers & core middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});
app.use(cors());
app.use(express.json());

// Database Connection
const dbURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/plant-nursery';
mongoose.connect(dbURI)
  .then(() => console.log('MongoDB Connected!'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tax', taxRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/finance', financeRoutes);

app.get('/', (req, res) => {
  res.send('Plant Nursery Server is Running!');
});

// Global error fallback
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

app.listen(port, () => {
  console.log(`Server is Running on Port: ${port}`);
});
