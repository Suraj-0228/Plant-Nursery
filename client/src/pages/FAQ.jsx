import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ChevronDown, ChevronUp, Sparkles, MessageCircleQuestion, Sprout } from 'lucide-react';

const FAQ = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const faqs = [
    {
      question: 'Do you ship live plants across India, and how are they packed?',
      answer:
        'Yes! We dispatch orders from our Bengaluru greenhouse to serviceable PIN codes across India. Plants are secured in biodegradable nursery pots inside custom ventilated, cushioned boxes so roots stay hydrated and foliage arrives undamaged—typically within 3–5 business days, with complimentary shipping.',
    },
    {
      question: 'What is covered by the 30-Day Green Guarantee?',
      answer:
        'Every order is covered by our 30-Day Live Arrival & Green Guarantee. If a plant arrives dead or severely damaged in transit, email clear photos of the plant in its original box to support@greenthumb.com within 24 hours of delivery and our team will arrange a free replacement or store credit.',
    },
    {
      question: 'How do stock badges work on the plant catalog?',
      answer:
        'All listings display live inventory counts. Plants with 0 units show an "Out of Stock" badge with the Add to Bag button disabled. When 5 or fewer units remain, a yellow "Only X Left" badge alerts you before they sell out, and cart quantities are automatically capped at available stock.',
    },
    {
      question: 'What payment methods are accepted, and how does Cash on Delivery (COD) work?',
      answer:
        'You can pay using Credit/Debit Card, UPI, or Cash on Delivery (COD). Prepaid Card and UPI orders are marked Paid immediately, while COD orders incur a ₹50.00 courier handling fee and remain marked Pending until your package is delivered.',
    },
    {
      question: 'How is GST calculated, and where can I download my Tax Invoice?',
      answer:
        'GST is calculated dynamically at checkout using our active nursery tax rate and shown clearly in your Bag, Checkout, and Payment summaries. As soon as your order status is updated to Delivered, a "Download Invoice" button appears on that order in My Orders so you can download your PDF Tax Invoice anytime.',
    },
    {
      question: 'Can I cancel my order after placing it?',
      answer:
        'Yes. You can cancel an order directly from your My Orders page as long as its status is Confirmed or Processing. Cancelling automatically restores the plant stock and triggers a refund for prepaid Card or UPI orders. Once an order is marked Shipped or Delivered, cancellations are locked.',
    },
    {
      question: 'Where can I check care instructions for my plants?',
      answer:
        'Every plant page includes a Care Difficulty badge (Easy, Medium, or Hard) plus a dedicated Care Instructions tab covering Light, Watering, Soil, Temperature, Humidity, and Pests. You can also visit our Care Guide page for seasonal tips and an interactive symptom checker.',
    },
    {
      question: 'How do I save my shipping address or delete my account?',
      answer:
        'Open Account Settings from your profile page to add, edit, or remove your saved shipping address (or check "Save this shipping address to my account profile" during Checkout). You can also update your password or permanently delete your account from the Settings tabs.',
    },
  ];

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 space-y-12 animate-fade-in-up">
      {/* Page Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-primary/10 text-primary mb-2">
          <HelpCircle className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-extrabold font-heading text-base-content tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-base-content/70 text-sm max-w-xl mx-auto">
          Quick answers about shipping live plants across India, COD &amp; GST invoices, order cancellations, and plant care.
        </p>
      </div>

      {/* Accordion FAQ List */}
      <div className="space-y-4">
        {faqs.map((faq, index) => {
          const isOpen = activeIndex === index;
          return (
            <div
              key={faq.question}
              className="rounded-2xl border border-base-300/40 bg-base-200/40 hover:bg-base-200/60 transition-all duration-300 glass-card overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleFAQ(index)}
                aria-expanded={isOpen}
                className="w-full p-5 sm:p-6 text-left flex justify-between items-center gap-4 focus:outline-none cursor-pointer"
              >
                <span className="font-bold text-base-content font-heading text-base sm:text-lg flex items-center gap-2.5">
                  <MessageCircleQuestion
                    className={`h-5 w-5 ${isOpen ? 'text-primary' : 'text-base-content/40'} flex-shrink-0`}
                  />
                  {faq.question}
                </span>
                {isOpen ? (
                  <ChevronUp className="h-5 w-5 text-primary flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-base-content/40 flex-shrink-0" />
                )}
              </button>

              <div
                className={`grid transition-all duration-300 ease-in-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-5 sm:px-6 pb-6 text-sm text-base-content/75 leading-relaxed border-t border-base-300/30 pt-4 bg-base-100/30">
                    {faq.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Support Banner Card */}
      <div className="p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 glass-card">
        <div className="space-y-1">
          <h4 className="font-bold text-base-content font-heading text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Still have questions?
          </h4>
          <p className="text-sm text-base-content/70">
            Browse our plant care center or reach out directly to our Bengaluru greenhouse team.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/guide"
            className="btn btn-outline border-base-300 btn-sm h-11 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Sprout className="h-4 w-4 text-primary" /> Care Guide
          </Link>
          <Link
            to="/contact"
            className="btn btn-primary btn-sm h-11 px-5 rounded-xl btn-premium text-sm font-semibold shadow-md inline-flex items-center justify-center"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
