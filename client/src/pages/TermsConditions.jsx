import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, HeartHandshake, ShoppingBag, Truck, Ban, AlertOctagon, FileCheck, FileText } from 'lucide-react';

const TermsConditions = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 space-y-12 animate-fade-in-up">
      {/* Page Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-primary/10 text-primary mb-2">
          <Scale className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-extrabold font-heading text-base-content tracking-tight">
          Terms &amp; Conditions
        </h1>
        <p className="text-base-content/70 text-sm max-w-xl mx-auto">
          Effective December 25, 2026. Please review these terms carefully before browsing, registering an account, or placing an order with GreenThumb Nursery.
        </p>
      </div>

      {/* Intro Card */}
      <div className="p-6 sm:p-8 rounded-3xl border border-base-300/40 bg-base-200/50 glass-card space-y-4">
        <h2 className="text-xl font-bold font-heading text-primary flex items-center gap-2">
          <HeartHandshake className="h-5 w-5" /> 1. Acceptance of Terms
        </h2>
        <p className="text-sm text-base-content/85 leading-relaxed">
          Welcome to GreenThumb Nursery (&ldquo;GreenThumb&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), operated from Bengaluru, Karnataka, India. By creating an account, saving items to your wishlist or shopping bag, or completing a purchase on this platform, you agree to comply with these Terms &amp; Conditions and our{' '}
          <Link to="/privacy" className="text-primary font-semibold hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      {/* Terms list */}
      <div className="space-y-8">
        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <ShoppingBag className="h-4.5 w-4.5 text-accent" /> 2. Pricing, GST, Payment Methods &amp; COD Fee
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed mb-2">
            All orders placed through GreenThumb Nursery are subject to transparent, server-verified pricing:
          </p>
          <ul className="list-disc pl-6 text-sm text-base-content/75 space-y-2">
            <li>
              <strong>Currency &amp; Stock:</strong> All prices are listed in Indian Rupees (INR / ₹). Inventory is verified in real time at checkout, and out-of-stock plants cannot be purchased until restocked.
            </li>
            <li>
              <strong>Dynamic GST:</strong> Applicable Goods and Services Tax (GST) is calculated dynamically using our current configured tax rate and locked onto your order record at the time of purchase.
            </li>
            <li>
              <strong>Payment Options:</strong> We accept Card, UPI, and Cash on Delivery (COD). COD orders carry a flat ₹50.00 handling fee to cover courier cash collection and remain marked <em>Pending</em> until the order is successfully delivered.
            </li>
            <li>
              <strong>Complimentary Shipping:</strong> Standard plant-safe courier shipping is complimentary on all orders.
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Truck className="h-4.5 w-4.5 text-accent" /> 3. Live Plant Delivery &amp; 30-Day Green Guarantee
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            Live plants are perishable and packed inside ventilated, cushioned boxes to protect roots and foliage during transit:
          </p>
          <ul className="list-disc pl-6 text-sm text-base-content/75 space-y-2">
            <li>
              <strong>Estimated Delivery:</strong> Most orders arrive within 3–5 business days across serviceable Indian PIN codes. Weather disruptions or regional courier delays may occasionally extend transit times.
            </li>
            <li>
              <strong>30-Day Green Guarantee:</strong> Minor soil shifting or a few bruised outer leaves are normal after transit. If your plant arrives dead or severely damaged, contact{' '}
              <a href="mailto:support@greenthumb.com" className="text-primary font-semibold hover:underline">
                support@greenthumb.com
              </a>{' '}
              with clear photos within 24 hours of delivery (or reach out within 30 days for transit-related decline) for a free replacement or refund review.
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Ban className="h-4.5 w-4.5 text-accent" /> 4. Order Status Flow &amp; Cancellations
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            Orders progress sequentially through <strong>Confirmed → Processing → Shipped → Delivered</strong>. You may cancel an order directly from{' '}
            <Link to="/orders" className="text-primary font-semibold hover:underline">
              My Orders
            </Link>{' '}
            at any time while it is <strong>Confirmed</strong> or <strong>Processing</strong>, which automatically restores plant inventory and initiates a refund for prepaid Card/UPI orders. Once an order is marked <strong>Shipped</strong> or <strong>Delivered</strong>, cancellations are locked.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <FileText className="h-4.5 w-4.5 text-accent" /> 5. Tax Invoices &amp; Receipts
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            Once your order status reaches <strong>Delivered</strong> (and COD payment is settled), a downloadable PDF Tax Invoice—showing itemized prices, applied GST percentage, any COD fee, and total paid—becomes available directly on your order card under{' '}
            <Link to="/orders" className="text-primary font-semibold hover:underline">
              My Orders
            </Link>
            .
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <AlertOctagon className="h-4.5 w-4.5 text-accent" /> 6. Plant Care Responsibility
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            Each plant listing includes a care difficulty rating (<em>Easy</em>, <em>Medium</em>, or <em>Hard</em>) and species-specific light, watering, soil, temperature, humidity, and pest notes. Long-term plant health depends on household light, watering, and drainage conditions once acclimatized in your space.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <FileCheck className="h-4.5 w-4.5 text-accent" /> 7. Governing Law &amp; Contact
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            These Terms &amp; Conditions are governed by the laws of India, with exclusive jurisdiction in the courts of Bengaluru, Karnataka. For questions about these terms, reach us via our{' '}
            <Link to="/contact" className="text-primary font-semibold hover:underline">
              Contact page
            </Link>{' '}
            or email{' '}
            <a href="mailto:support@greenthumb.com" className="text-primary font-semibold hover:underline">
              support@greenthumb.com
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default TermsConditions;
