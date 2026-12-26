# GreenThumb Nursery — E-Commerce Platform

A full-stack **MERN** botanical e-commerce web application built with **React 19**, **Vite 7**, **Tailwind CSS 4**, **DaisyUI 5**, **Express 5**, and **MongoDB / Mongoose 8**.

GreenThumb Nursery delivers a complete customer storefront (catalog search/filters, verified plant reviews & ratings, wishlist, server-synced cart, promo coupons, GST calculation, and downloadable PDF tax invoices) alongside a full admin operations dashboard (inventory & low-stock alerts, product cost & operating expense tracking, Profit & Loss ledger, forward-only order fulfillment, promo coupon management, dynamic tax settings, support inbox, and newsletter subscriber export).

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Seeding](#database-seeding)
- [Testing & Verification](#testing--verification)
- [API Reference](#api-reference)
- [Future Enhancements](#future-enhancements)

---

## Features

### Storefront (Customer)
- **Catalog & Discovery**: Browse plants by category (`Indoor Plants`, `Outdoor Plants`, `Succulents`, `Flowering Plants`, `Tools & Pots`), care difficulty, stock availability, and keyword search.
- **Plant Detail & Reviews**: View care instructions, real-time stock counts, average ratings, and submit customer reviews (`1–5` stars + comment).
- **Wishlist & Server-Synced Cart**: Per-user persistent cart (`CartContext`) with automatic server stock and price re-synchronization (`syncCartWithServer`) on Cart and Checkout pages.
- **Promo Coupons & Dynamic Tax**: Apply active promo codes at checkout with percentage discounts, minimum order validation, expiry checks, and dynamically configured GST rates.
- **Checkout & Payment Modes**: Supports Prepaid (`Card`, `UPI`, `Net Banking`) and `COD` (with ₹50 handling fee; payment remains `Pending` until delivered).
- **Order Tracking & PDF Tax Invoices**: Filter orders by status (`Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) or search by order ID / plant name, cancel eligible orders (automatically restoring stock and marking Prepaid orders `Refunded`), and download itemized PDF tax invoices (`client/src/utils/invoicePdf.js`) upon delivery.
- **Botanical Guides & Support**: Dedicated Care Guide, About, FAQ, Privacy Policy, Terms & Conditions, Contact Form, and Newsletter Subscription pages, plus Light/Dark theme persistence.

### Admin Dashboard
- **Analytics & Alerts**: Live Business Profit & Loss KPIs (`Net Sales Excl. GST`, `COGS`, `Operating Costs`, `Net Profit/Loss` with `PROFIT` / `LOSS` status), 6-month Revenue vs Costs vs Net Profit trend chart (`Chart.js`), low-stock inventory reminders with quick restock, and open support inquiry notifications.
- **Profit & Costs (`ProfitAndCosts`)**: Full P&L statement (`Gross Sales − Discounts + COD Fees − COGS − Operating Expenses`, excluding pass-through GST), date-range & order-scope filters (`Delivered` vs `All Active Orders`), CRUD ledger for categorized operating costs (`Expense`), product-wise profitability breakdown, and catalog cost alerts.
- **Plant Inventory (`ManagePlants`)**: Create, edit, filter, and delete botanical products, manage stock counts, configure per-unit `Cost Price` alongside `Selling Price`, and view live unit profit & margin % previews.
- **Order Fulfillment (`ManageOrders`)**: Enforce forward-only status progression (`Confirmed → Processing → Shipped → Delivered`), lock `Cancelled` and `Delivered` orders, auto-mark `COD` orders `Paid` upon `Delivered`, and inspect internal per-order gross profit (hidden from customer accounts and customer PDF invoices).
- **Promo Coupons (`ManageCoupons`)**: Create promo codes, configure discount percentages and minimum order amounts, toggle active/paused status, track usage counts, and delete coupons.
- **Support Inbox & Subscribers (`ManageSupport`)**: Filter inquiries (`All`, `New`, `Resolved`), resolve/reopen messages, search newsletter subscribers, and export subscriber lists as CSV.
- **Users & Tax Configuration (`ManageUsers`, `ManageTax`)**: Manage registered accounts and update global GST percentage settings.

### Security & Platform Hardening
- **Signed JWT Authentication**: Stateless HS256 token verification (`node:crypto`) with `protect` and `adminOnly` middleware and strict `JWT_SECRET` enforcement in production.
- **IP Rate Limiting**: Fixed-window rate limiter on `/api/auth/login`, `/api/auth/register`, and `/api/support/*` returning standard `X-RateLimit-*` and `Retry-After` headers.
- **HTTP Security Headers & Pagination**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and optional `?page=&limit=` pagination with `X-Total-Count` and `X-Total-Pages` headers on plants and orders endpoints.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, React Router DOM 7, Vite 7, Tailwind CSS 4 (`@tailwindcss/vite`), DaisyUI 5, Chart.js 4, React Chartjs 2, Lucide React |
| **Backend** | Node.js, Express 5, Mongoose 8, Bcryptjs 3, CORS 2, Node `crypto` (HS256 JWT) |
| **Database** | MongoDB |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Project Structure

```text
Plant-Nursery/
├── README.md
├── data/
│   ├── plants.json
│   └── users.json
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   │   └── leaf.svg
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── AdminRoute.jsx
│       │   ├── AdminSidenav.jsx
│       │   ├── Footer.jsx
│       │   ├── InvoiceModal.jsx
│       │   ├── Navbar.jsx
│       │   ├── PrivateRoute.jsx
│       │   ├── PromoCodeBox.jsx
│       │   ├── SalesChart.jsx
│       │   └── ScrollToTop.jsx
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── CartContext.jsx
│       │   ├── ModalContext.jsx
│       │   └── contexts.js
│       ├── layouts/
│       │   └── AdminLayout.jsx
│       ├── pages/
│       │   ├── About.jsx
│       │   ├── Account.jsx
│       │   ├── Cart.jsx
│       │   ├── Category.jsx
│       │   ├── Checkout.jsx
│       │   ├── Contact.jsx
│       │   ├── FAQ.jsx
│       │   ├── Guide.jsx
│       │   ├── Home.jsx
│       │   ├── Login.jsx
│       │   ├── NotFound.jsx
│       │   ├── Orders.jsx
│       │   ├── Payment.jsx
│       │   ├── PlantDetail.jsx
│       │   ├── PrivacyPolicy.jsx
│       │   ├── Register.jsx
│       │   ├── Settings.jsx
│       │   ├── TermsConditions.jsx
│       │   ├── Wishlist.jsx
│       │   └── admin/
│       │       ├── AdminDashboard.jsx
│       │       ├── ManageCoupons.jsx
│       │       ├── ManageOrders.jsx
│       │       ├── ManagePlants.jsx
│       │       ├── ManageSupport.jsx
│       │       ├── ManageTax.jsx
│       │       ├── ManageUsers.jsx
│       │       └── ProfitAndCosts.jsx
│       └── utils/
│           ├── api.js
│           └── invoicePdf.js
└── server/
    ├── .env.example
    ├── index.js
    ├── package.json
    ├── seeder.js
    ├── controllers/
    │   ├── authController.js
    │   ├── couponController.js
    │   ├── financeController.js
    │   ├── orderController.js
    │   ├── plantController.js
    │   ├── supportController.js
    │   ├── taxController.js
    │   ├── userController.js
    │   └── wishlistController.js
    ├── middleware/
    │   ├── authMiddleware.js
    │   └── rateLimit.js
    ├── models/
    │   ├── ContactMessage.js
    │   ├── Coupon.js
    │   ├── Expense.js
    │   ├── Order.js
    │   ├── Plant.js
    │   ├── Subscriber.js
    │   ├── Tax.js
    │   ├── User.js
    │   └── Wishlist.js
    ├── routes/
    │   ├── auth.js
    │   ├── coupons.js
    │   ├── finance.js
    │   ├── orders.js
    │   ├── plants.js
    │   ├── support.js
    │   ├── tax.js
    │   ├── users.js
    │   └── wishlist.js
    ├── tests/
    │   └── api.test.js
    └── utils/
        ├── profitCalculator.js
        └── token.js
```

---

## Getting Started

### Prerequisites
- **Node.js** (v20.12+ or v22+ recommended for built-in `process.loadEnvFile` and `node --test`)
- **MongoDB** (local `mongod` service or MongoDB Atlas connection string)

### 1. Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment
Copy the example environment file in `server/` and configure your values:
```bash
cd server
cp .env.example .env
```

### 3. Run Development Servers
In two separate terminals:

```bash
# Terminal 1 — Start Express API (http://localhost:5000)
cd server
npm start
```

```bash
# Terminal 2 — Start Vite Dev Server (http://localhost:5173)
cd client
npm run dev
```

---

## Environment Variables

Defined in `server/.env.example`:

| Variable | Default (Dev) | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/plant-nursery` | MongoDB connection URI |
| `JWT_SECRET` | *(dev fallback only)* | HMAC-SHA256 signing secret (**required in `production`**, minimum 16 characters) |
| `NODE_ENV` | `development` | Runtime environment (`development` or `production`) |

---

## Database Seeding

Seed initial plants and the admin account from `data/plants.json` and `data/users.json`:

```bash
cd server

# Import seed data
npm run seed

# Destroy all seeded data
npm run seed:destroy
```

- Seeded admin account in `data/users.json`:
  - **Email**: `admin@greenthumb.com`
  - **Username**: `admin_001`

---

## Testing & Verification

Run automated checks across backend and frontend:

```bash
# Backend unit & controller tests (node:test)
cd server
npm test

# Frontend linting & production bundle
cd ../client
npm run lint
npm run build
```

---

## API Reference

All protected routes require `Authorization: Bearer <token>`. Admin routes additionally require `isAdmin: true`.

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (Rate-Limited) | Register a new customer account |
| `POST` | `/api/auth/login` | Public (Rate-Limited) | Authenticate user and issue JWT |
| `GET` | `/api/auth` | Admin | List all user accounts |
| `PUT` | `/api/auth/:id` | Private | Update user profile details |
| `DELETE` | `/api/auth/:id` | Private | Delete user account |

### Users (`/api/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/:id` | Private | Get user profile |
| `PUT` | `/api/users/:id` | Private | Update user profile |
| `PUT` | `/api/users/:id/password` | Private | Change user password |

### Plants (`/api/plants`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/plants` | Public | List plants (supports `category`, `difficulty`, `inStock`, `search`, `page`, `limit`; includes `costPrice` only for authenticated admins) |
| `GET` | `/api/plants/category/:category` | Public | List plants in a category (`costPrice` hidden from non-admins) |
| `GET` | `/api/plants/:id` | Public | Get single plant details and reviews (`costPrice` hidden from non-admins) |
| `POST` | `/api/plants/:id/reviews` | Private | Submit or update a plant rating & review |
| `POST` | `/api/plants` | Admin | Add a new plant (with selling `price`, `costPrice`, and `stock`) |
| `PUT` | `/api/plants/:id` | Admin | Update plant details, `costPrice`, or `stock` |
| `DELETE` | `/api/plants/:id` | Admin | Remove a plant |

### Orders (`/api/orders`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Private | Create order (atomic stock check, `costPrice` item snapshot, promo coupon, dynamic GST, COD handling fee) |
| `GET` | `/api/orders` | Admin | List all orders (supports `page`, `limit`) |
| `GET` | `/api/orders/:userId` | Private | List orders for a specific user |
| `PUT` | `/api/orders/:id/cancel` | Private | Cancel order, restore stock, and mark Prepaid orders `Refunded` |
| `PUT` | `/api/orders/:id/status` | Admin | Advance order status (`Confirmed → Processing → Shipped → Delivered`) |

### Finance, Expenses & Profit/Loss (`/api/finance`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/finance/summary` | Admin | Calculate P&L summary, monthly trends, product profitability, expense breakdown, and catalog cost alerts (supports `scope`, `startDate`, `endDate`) |
| `GET` | `/api/finance/expenses` | Admin | List recorded operating expenses (supports `category`, `startDate`, `endDate`) |
| `POST` | `/api/finance/expenses` | Admin | Record a new operating expense |
| `PUT` | `/api/finance/expenses/:id` | Admin | Update an existing operating expense |
| `DELETE` | `/api/finance/expenses/:id` | Admin | Delete an operating expense |

### Coupons (`/api/coupons`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/coupons/active` | Public | List active, non-expired promo codes for checkout/bag |
| `POST` | `/api/coupons/validate` | Private | Validate promo code against cart subtotal |
| `GET` | `/api/coupons` | Admin | List all promo coupons |
| `POST` | `/api/coupons` | Admin | Create a new promo coupon |
| `PUT` | `/api/coupons/:id` | Admin | Update or toggle coupon status |
| `DELETE` | `/api/coupons/:id` | Admin | Delete a promo coupon |

### Wishlist, Tax & Support
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/wishlist/:userId` | Private | Get user wishlist items |
| `POST` | `/api/wishlist` | Private | Add plant to wishlist |
| `DELETE` | `/api/wishlist` | Private | Remove plant from wishlist |
| `GET` | `/api/tax` | Public | Fetch active GST configuration |
| `PUT` | `/api/tax` | Admin | Update global GST percentage |
| `POST` | `/api/support/contact` | Public (Rate-Limited) | Submit customer support inquiry |
| `POST` | `/api/support/subscribe` | Public (Rate-Limited) | Subscribe to nursery newsletter |
| `GET` | `/api/support/messages` | Admin | List customer inquiries |
| `PATCH` | `/api/support/messages/:id` | Admin | Update inquiry status (`New` / `Resolved`) |
| `DELETE` | `/api/support/messages/:id` | Admin | Delete customer inquiry |
| `GET` | `/api/support/subscribers` | Admin | List newsletter subscribers |
| `DELETE` | `/api/support/subscribers/:id` | Admin | Remove subscriber |

---

## Future Enhancements

The following e-commerce capabilities are planned for future releases:

1. **Real-Time Payment Gateway Integration**
   - Integrate **Razorpay** or **Stripe** checkout sessions with cryptographic signature/webhook verification for real online card/UPI settlements, failed-payment recovery, and automated refunds.
2. **Self-Service Password Reset & Email Verification**
   - Add email-based password recovery using expiring reset tokens or OTP verification via SMTP/transactional email providers (e.g., Nodemailer / Resend).
3. **Transactional Emails & Marketing Notifications**
   - Send automated email notifications for account registration, order confirmation, shipping/delivery status updates, and newsletter campaigns to subscribed customers.
4. **Returns, Replacements & Damaged-Plant Claims**
   - Allow customers to submit post-delivery return/replacement requests (e.g., damaged plant on arrival with photo proof) with admin approval/refund workflows that automatically log losses under `Plant Loss & Wastage` in P&L.
5. **Dynamic Shipping Rules, Pincode Serviceability & Courier Tracking**
   - Support free-shipping order thresholds, zone/pincode serviceability checks for live plants, and courier tracking IDs/links on shipped orders.
6. **Product Variants & Direct Multi-Image Upload Pipeline**
   - Add size/pot variants (e.g., Sapling, Medium, Ceramic Pot) with per-variant price, `costPrice`, and stock, plus drag-and-drop multi-image gallery uploads via **Multer** + **Cloudinary** or **AWS S3**.
7. **Guest Cart Persistence & Multiple Saved Addresses**
   - Allow guests to add items to the shopping bag before signing in (merging on login) and let customers save multiple delivery addresses (Home, Office, Gift).
8. **Verified-Purchase Reviews, Review Moderation & Restock Alerts**
   - Restrict or badge reviews for verified buyers, add admin review moderation, add "Notify Me" back-in-stock alerts for sold-out plants, and expand catalog filters (price range slider and sort by rating).
9. **Accounting CSV/Excel Exports & Supplier Restock History**
   - Export monthly Orders, GST collected, Operating Expenses, and P&L statements to CSV/Excel for tax filing, and log supplier purchase batches/invoices during stock replenishment.
