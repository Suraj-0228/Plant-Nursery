import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Eye, FileText, Database, Key, RefreshCw, AlertCircle } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 space-y-12 animate-fade-in-up">
      {/* Page Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-primary/10 text-primary mb-2">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-extrabold font-heading text-base-content tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-base-content/70 text-sm max-w-xl mx-auto">
          Last Updated: December 25, 2026. This policy explains what personal data GreenThumb Nursery collects, how it is safeguarded, and how you can manage or delete your information.
        </p>
      </div>

      {/* Intro Card */}
      <div className="p-6 sm:p-8 rounded-3xl border border-base-300/40 bg-base-200/50 glass-card space-y-4">
        <h2 className="text-xl font-bold font-heading text-primary flex items-center gap-2">
          <FileText className="h-5 w-5" /> 1. Our Commitment to Your Privacy
        </h2>
        <p className="text-sm text-base-content/85 leading-relaxed">
          At GreenThumb Nursery, we collect only the information needed to run your shopping account, deliver healthy plants to your doorstep, and support you after purchase. We never sell, rent, or trade your personal details to advertisers or third-party data brokers.
        </p>
      </div>

      {/* Main Content Sections */}
      <div className="space-y-8">
        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Eye className="h-4.5 w-4.5 text-accent" /> 2. Information We Collect
          </h3>
          <ul className="list-disc pl-6 text-sm text-base-content/75 space-y-2">
            <li>
              <strong>Account Information:</strong> Your full name, username, email address, and encrypted password created when you register or update your profile.
            </li>
            <li>
              <strong>Shipping &amp; Contact Details:</strong> Recipient name, phone number, street address, city, state, PIN/postal code, and country provided during checkout or saved in Account Settings.
            </li>
            <li>
              <strong>Orders, Invoices &amp; Wishlist:</strong> Items in your wishlist, placed order records (quantities, snapshot prices, GST rate, payment method/status, and delivery status), and downloadable invoice metadata.
            </li>
            <li>
              <strong>Support &amp; Newsletter Submissions:</strong> Messages sent through our Contact form and email addresses voluntarily submitted to our Green Family newsletter.
            </li>
            <li>
              <strong>Local Browser Storage:</strong> Your signed-in session token, theme preference (light or dark mode), and per-user shopping bag items stored locally in your browser so your bag persists across reloads and clears on logout.
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Database className="h-4.5 w-4.5 text-accent" /> 3. How We Use Your Data
          </h3>
          <ul className="list-disc pl-6 text-sm text-base-content/75 space-y-2">
            <li>
              <strong>Order Fulfillment:</strong> Verifying stock availability, preparing ventilated packaging, dispatching deliveries, and generating Tax Invoices upon delivery.
            </li>
            <li>
              <strong>Account Management:</strong> Authenticating your login sessions, syncing your saved shipping address (only when you choose to save it), and maintaining your wishlist.
            </li>
            <li>
              <strong>Customer Care:</strong> Responding to inquiries submitted via our Contact form or support email and honoring our 30-Day Green Guarantee.
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Lock className="h-4.5 w-4.5 text-accent" /> 4. Security &amp; Payment Credentials
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            Account passwords are salted and hashed using <strong>bcrypt</strong> before storage—we never store plaintext passwords, and password hashes are never returned in API responses. Protected routes require signed authentication tokens. We also <strong>do not store</strong> your raw credit/debit card numbers, CVV codes, or UPI PINs in our database; only the selected payment method (<em>Card</em>, <em>UPI</em>, or <em>COD</em>) and payment status (<em>Pending</em>, <em>Paid</em>, or <em>Refunded</em>) are recorded on your order.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <RefreshCw className="h-4.5 w-4.5 text-accent" /> 5. Sharing with Courier Partners
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            To deliver your live plants, your recipient name, shipping address, and contact phone number are shared strictly with our courier logistics partners for package transit and delivery coordination, or where disclosure is required by applicable Indian law.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Key className="h-4.5 w-4.5 text-accent" /> 6. Your Rights &amp; Data Deletion
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            You are in full control of your account data. From{' '}
            <Link to="/account" className="text-primary font-semibold hover:underline">
              My Profile
            </Link>{' '}
            and{' '}
            <Link to="/settings" className="text-primary font-semibold hover:underline">
              Account Settings
            </Link>
            , you can update your name, username, or email, edit or clear your saved shipping address, change your password, or permanently delete your account (which removes your profile and saved wishlist).
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <AlertCircle className="h-4.5 w-4.5 text-accent" /> 7. Updates &amp; Contact
          </h3>
          <p className="text-sm text-base-content/75 leading-relaxed">
            We may update this Privacy Policy as we add new store features or comply with updated regulations. Any material updates will be reflected by the &ldquo;Last Updated&rdquo; date above. If you have privacy questions, please write to{' '}
            <a href="mailto:support@greenthumb.com" className="text-primary font-semibold hover:underline">
              support@greenthumb.com
            </a>{' '}
            or reach out via our{' '}
            <Link to="/contact" className="text-primary font-semibold hover:underline">
              Contact page
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
