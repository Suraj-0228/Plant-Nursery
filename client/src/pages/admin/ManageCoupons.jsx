import React, { useState, useEffect, useCallback } from 'react';
import { Tag, Plus, Trash2, Sparkles, ToggleLeft, ToggleRight } from 'lucide-react';
import { useModal } from '../../context/contexts';
import { apiFetch } from '../../utils/api';

const ManageCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discountPercent: '10',
    minOrderAmount: '0',
    expiresAt: '',
  });
  const { showPopup, showToast } = useModal();

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/coupons');
      setCoupons(Array.isArray(data) ? data : []);
    } catch (err) {
      showPopup({
        title: 'Load Error',
        message: err.message || 'Failed to load promo coupons.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showPopup]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setCreating(true);
      await apiFetch('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: form.code,
          discountPercent: Number(form.discountPercent),
          minOrderAmount: Number(form.minOrderAmount || 0),
          expiresAt: form.expiresAt || null,
        }),
      });
      setForm({ code: '', discountPercent: '10', minOrderAmount: '0', expiresAt: '' });
      showToast({
        title: 'Coupon Created',
        message: 'Promo code is now active at checkout.',
        type: 'success',
      });
      fetchCoupons();
    } catch (err) {
      showPopup({
        title: 'Creation Failed',
        message: err.message || 'Could not create promo coupon.',
        type: 'error',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      const updated = await apiFetch(`/api/coupons/${coupon._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      setCoupons((prev) => prev.map((c) => (c._id === coupon._id ? updated : c)));
      showToast({
        title: updated.isActive ? 'Coupon Activated' : 'Coupon Paused',
        message: `${coupon.code} is now ${updated.isActive ? 'active' : 'inactive'}.`,
        type: 'info',
      });
    } catch (err) {
      showPopup({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const handleDelete = (id) => {
    showPopup({
      title: 'Delete Coupon',
      message: 'Are you sure you want to delete this promo code?',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/coupons/${id}`, { method: 'DELETE' });
          setCoupons((prev) => prev.filter((c) => c._id !== id));
          showToast({ title: 'Deleted', message: 'Promo code removed.', type: 'info' });
        } catch (err) {
          showPopup({ title: 'Error', message: err.message, type: 'error' });
        }
      },
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-heading text-base-content flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Promo Coupons
          </h1>
          <p className="text-base-content/70 text-sm">
            Create and manage percentage discount codes customers can apply in their shopping bag.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Create Coupon Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 p-6 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-4"
        >
          <h2 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" /> Create New Code
          </h2>

          <div className="form-control space-y-1.5">
            <label className="text-xs font-semibold text-base-content/80">Coupon Code</label>
            <input
              type="text"
              required
              placeholder="e.g. GREEN10"
              className="input input-bordered w-full rounded-xl glass-input text-sm h-11 uppercase"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="form-control space-y-1.5">
              <label className="text-xs font-semibold text-base-content/80">Discount (%)</label>
              <input
                type="number"
                min="1"
                max="90"
                required
                className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
                value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
              />
            </div>

            <div className="form-control space-y-1.5">
              <label className="text-xs font-semibold text-base-content/80">Min Order (₹)</label>
              <input
                type="number"
                min="0"
                className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              />
            </div>
          </div>

          <div className="form-control space-y-1.5">
            <label className="text-xs font-semibold text-base-content/80">Expiry Date (Optional)</label>
            <input
              type="date"
              className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="btn btn-primary w-full h-11 rounded-xl btn-premium text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> {creating ? 'Creating...' : 'Create Coupon'}
          </button>
        </form>

        {/* Coupons Table */}
        <div className="lg:col-span-8 rounded-[28px] border border-base-300/40 bg-base-200/50 p-6 glass-card">
          {loading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
          ) : coupons.length === 0 ? (
            <p className="text-center py-10 text-base-content/60 text-sm">
              No promo coupons configured yet. Create your first code on the left!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full text-base-content">
                <thead>
                  <tr className="border-b border-base-300/60 text-sm font-bold text-base-content/70">
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Min Order</th>
                    <th>Used</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-300/30 text-sm">
                  {coupons.map((coupon) => (
                    <tr key={coupon._id} className="hover:bg-primary/5">
                      <td className="font-bold text-primary font-heading">{coupon.code}</td>
                      <td className="font-semibold">{coupon.discountPercent}% OFF</td>
                      <td>₹{(coupon.minOrderAmount || 0).toFixed(2)}</td>
                      <td>{coupon.usageCount || 0}×</td>
                      <td>
                        <span
                          className={`badge border-none font-bold text-xs ${
                            coupon.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-base-300 text-base-content/60'
                          }`}
                        >
                          {coupon.isActive ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleToggleActive(coupon)}
                            className="btn btn-ghost btn-circle btn-sm text-primary hover:bg-primary/10"
                            title={coupon.isActive ? 'Pause coupon' : 'Activate coupon'}
                          >
                            {coupon.isActive ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                          </button>
                          <button
                            onClick={() => handleDelete(coupon._id)}
                            className="btn btn-ghost btn-circle btn-sm text-error hover:bg-error/10"
                            title="Delete coupon"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManageCoupons;
