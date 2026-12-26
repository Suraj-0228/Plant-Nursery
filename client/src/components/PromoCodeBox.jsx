import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Tag, X, Sparkles, CheckCircle2, ChevronDown } from 'lucide-react';
import { useAuth, useCart, useModal } from '../context/contexts';
import { apiFetch } from '../utils/api';

const PromoCodeBox = ({ cartTotal = 0 }) => {
  const { user } = useAuth();
  const { appliedCoupon, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useModal();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [offersError, setOffersError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef(null);

  const loadActiveCoupons = useCallback(async () => {
    try {
      setLoadingCoupons(true);
      setOffersError('');
      const list = await apiFetch('/api/coupons/active');
      setAvailableCoupons(Array.isArray(list) ? list : []);
    } catch (err) {
      setOffersError(err?.message || 'Could not load offers.');
    } finally {
      setLoadingCoupons(false);
    }
  }, []);

  useEffect(() => {
    loadActiveCoupons();
  }, [loadActiveCoupons]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [dropdownOpen]);

  const filteredCoupons = useMemo(() => {
    const query = couponInput.trim().toUpperCase();
    if (!query) return availableCoupons;
    return availableCoupons.filter(
      (c) =>
        c.code.toUpperCase().includes(query) ||
        `${c.discountPercent}%`.includes(query)
    );
  }, [availableCoupons, couponInput]);

  const applySelectedCode = async (rawCode) => {
    if (!user) {
      showToast({
        title: 'Sign In Required',
        message: 'Please sign in to apply promo codes.',
        type: 'error',
      });
      return;
    }

    const code = String(rawCode || '').trim();
    if (!code) return;

    try {
      setCouponLoading(true);
      setDropdownOpen(false);
      const res = await applyCoupon(code, cartTotal);
      setCouponInput('');
      showToast({
        title: 'Promo Applied!',
        message: `${res.code} (${res.discountPercent}% off) saved ₹${res.discountAmount.toFixed(2)}.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Invalid Promo Code',
        message: err.message || 'Could not apply promo code.',
        type: 'error',
      });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    applySelectedCode(couponInput);
  };

  const minAmount = Number(appliedCoupon?.minOrderAmount || 0);
  const couponValidForSubtotal = Boolean(appliedCoupon) && cartTotal >= minAmount;
  const savings = couponValidForSubtotal
    ? Number(((cartTotal * appliedCoupon.discountPercent) / 100).toFixed(2))
    : 0;

  if (appliedCoupon) {
    return (
      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <Tag className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-emerald-500 tracking-wide">{appliedCoupon.code}</span>
                <span className="badge badge-xs bg-emerald-500/20 text-emerald-400 border-none font-bold px-2 py-2">
                  {appliedCoupon.discountPercent}% OFF
                </span>
              </div>
              {couponValidForSubtotal ? (
                <p className="text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Applied — You save ₹{savings.toFixed(2)}
                </p>
              ) : (
                <p className="text-amber-400 font-semibold">
                  Add ₹{(minAmount - cartTotal).toFixed(2)} more to activate (Min. ₹{minAmount})
                </p>
              )}
              <p className="text-base-content/60 text-[11px]">
                {minAmount > 0 ? `Min. order ₹${minAmount.toFixed(2)}` : 'No minimum order required'}
                {appliedCoupon.expiresAt
                  ? ` • Valid until ${new Date(appliedCoupon.expiresAt).toLocaleDateString()}`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={removeCoupon}
            className="btn btn-ghost btn-circle btn-xs text-base-content/60 hover:text-error shrink-0"
            aria-label="Remove promo code"
            title="Remove coupon"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            role="combobox"
            aria-expanded={dropdownOpen}
            aria-autocomplete="list"
            placeholder="Type or select offer..."
            className="input input-bordered input-sm h-10 w-full pr-9 rounded-xl glass-input text-xs uppercase"
            value={couponInput}
            onFocus={() => {
              setDropdownOpen(true);
              if (availableCoupons.length === 0) loadActiveCoupons();
            }}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              setDropdownOpen(true);
            }}
          />
          <button
            type="button"
            onClick={() => {
              const next = !dropdownOpen;
              setDropdownOpen(next);
              if (next && availableCoupons.length === 0) loadActiveCoupons();
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-base-content/60 hover:text-primary transition-colors cursor-pointer"
            aria-label="Toggle available offers dropdown"
            tabIndex={-1}
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <button
          type="submit"
          disabled={couponLoading || !couponInput.trim()}
          className="btn btn-outline border-primary text-primary hover:bg-primary hover:text-white btn-sm h-10 rounded-xl px-4 text-xs font-bold shrink-0"
        >
          {couponLoading ? '...' : 'Apply'}
        </button>
      </form>

      {dropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-base-300 bg-base-100 shadow-2xl p-1.5 max-h-60 overflow-y-auto opaque-dropdown">
          <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5 border-b border-base-300/40 mb-1">
            <Sparkles className="h-3 w-3 text-accent" />
            <span>{availableCoupons.length > 0 ? 'Select an Offer or Type Code' : 'Enter Promo Code'}</span>
          </div>

          {loadingCoupons ? (
            <div className="px-3 py-2.5 text-xs text-base-content/65">Loading available offers...</div>
          ) : offersError ? (
            <div className="px-3 py-2.5 text-xs text-amber-400">
              Could not load offers ({offersError}). Restart the backend server if you recently updated it, or type your code and click Apply.
            </div>
          ) : filteredCoupons.length > 0 ? (
            <div className="space-y-1">
              {filteredCoupons.map((c) => {
                const minOrder = Number(c.minOrderAmount || 0);
                const eligible = cartTotal >= minOrder;
                return (
                  <button
                    key={c.code}
                    type="button"
                    disabled={couponLoading}
                    onClick={() => {
                      setCouponInput(c.code);
                      applySelectedCode(c.code);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-primary/10 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="font-bold text-xs text-base-content">{c.code}</span>
                        <span className="badge badge-xs bg-primary/15 text-primary border-none font-bold px-1.5 py-2">
                          {c.discountPercent}% OFF
                        </span>
                      </div>
                      <p className="text-[11px] text-base-content/60 mt-0.5 truncate">
                        {minOrder > 0 ? `Min. order ₹${minOrder.toFixed(0)}` : 'No minimum order'}
                        {c.expiresAt ? ` • Ends ${new Date(c.expiresAt).toLocaleDateString()}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                        eligible ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {eligible ? 'Apply' : `Min ₹${minOrder}`}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-3 py-2.5 text-xs text-base-content/65">
              {couponInput.trim()
                ? `No listed offer matches "${couponInput.trim()}". Click Apply to validate this code.`
                : 'No active promo offers available right now.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PromoCodeBox;
