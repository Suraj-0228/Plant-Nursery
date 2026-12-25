import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Calendar, XCircle, CheckCircle2, ChevronRight, CreditCard, Download, Search } from 'lucide-react';
import { useAuth, useModal } from '../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../utils/api';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';

const ORDER_FILTER_TABS = ['All', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const { showPopup } = useModal();

  const fetchOrders = useCallback(async () => {
    if (!user?._id) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await apiFetch(`/api/orders/${user._id}`);
      const sorted = (data.data || []).sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
      setOrders(sorted);
    } catch (err) {
      setError(err.message || 'Failed to load your orders');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.orderStatus !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const shortId = order._id.substring(order._id.length - 8).toLowerCase();
        const matchesItem = (order.items || []).some((it) =>
          (it.name || it.plant?.name || '').toLowerCase().includes(q)
        );
        if (!shortId.includes(q) && !matchesItem) return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchTerm]);

  const handleCancelOrder = (orderId) => {
    showPopup({
      title: 'Cancel Order',
      message: 'Are you sure you want to cancel this order?',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/orders/${orderId}/cancel`, { method: 'PUT' });
          fetchOrders();
          showPopup({
            title: 'Order Cancelled',
            message: 'Your order was successfully cancelled and stock has been restored.',
            type: 'success',
          });
        } catch (err) {
          showPopup({
            title: 'Cancellation Failed',
            message: err.message || 'Failed to cancel order.',
            type: 'error',
          });
        }
      },
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-base-100">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-24 space-y-4 bg-base-100">
        <p className="text-error font-semibold">{error}</p>
        <button onClick={fetchOrders} className="btn btn-primary btn-sm rounded-xl">
          Retry
        </button>
      </div>
    );
  }

  const orderStatuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];

  return (
    <div className="bg-base-100 min-h-screen py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none"></div>

      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <header className="text-center max-w-xl mx-auto mb-10 space-y-3">
          <span className="text-primary font-bold text-sm tracking-wider uppercase">Purchase History</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-base-content font-heading">
            My Plant Orders
          </h1>
          <p className="text-base-content/75 text-sm">
            Track deliveries, download invoices for delivered orders, and manage active orders.
          </p>
        </header>

        {orders.length > 0 && (
          <div className="mb-8 flex flex-col md:flex-row gap-4 items-center justify-between p-4 rounded-2xl border border-base-300/40 bg-base-200/40 glass-card">
            <div className="flex flex-wrap gap-1.5 justify-center md:justify-start">
              {ORDER_FILTER_TABS.map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`btn btn-xs h-8 rounded-xl px-3 font-semibold ${
                    statusFilter === status ? 'btn-primary shadow-sm' : 'btn-ghost text-base-content/75'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
              <input
                type="text"
                placeholder="Search order # or plant..."
                className="input input-bordered w-full pl-10 h-9 rounded-xl glass-input text-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="text-center p-16 rounded-[32px] border border-base-300/40 glass-card max-w-md mx-auto space-y-6">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto text-primary">
              <ShoppingBag size={28} />
            </div>
            <h2 className="text-2xl font-bold font-heading text-base-content">No orders placed yet</h2>
            <p className="text-base-content/75 text-sm">
              You haven&apos;t ordered any plants yet. Your order history will appear here once you place one.
            </p>
            <Link
              to="/category"
              className="btn btn-primary h-12 px-6 rounded-xl btn-premium text-sm font-semibold flex items-center justify-center gap-2"
            >
              Explore Plant Catalog <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center p-12 rounded-[28px] border border-base-300/40 glass-card space-y-3">
            <p className="text-base-content/70 font-medium">No orders match your current filter.</p>
            <button
              onClick={() => {
                setStatusFilter('All');
                setSearchTerm('');
              }}
              className="btn btn-ghost btn-sm text-primary"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredOrders.map((order) => {
              const isCancelled = order.orderStatus === 'Cancelled';
              const activeStatusIdx = Math.max(0, orderStatuses.indexOf(order.orderStatus));
              const canBeCancelled = order.orderStatus === 'Confirmed' || order.orderStatus === 'Processing';

              return (
                <div
                  key={order._id}
                  className="p-6 rounded-[28px] border border-base-300/40 bg-base-200/50 shadow-md space-y-6 hover:border-primary/15 transition-all duration-300"
                >
                  {/* Top bar: ID and dates */}
                  <div className="flex flex-wrap justify-between items-start gap-4 pb-4 border-b border-base-300/50">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-lg text-base-content font-heading">
                          Order #{order._id.substring(order._id.length - 8).toUpperCase()}
                        </span>
                        <span
                          className={`badge border-none font-bold text-xs px-3 py-2.5 ${
                            isCancelled
                              ? 'bg-error/10 text-error'
                              : order.orderStatus === 'Delivered'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                        <span className="badge bg-base-300/60 border-none font-semibold text-xs px-3 py-2.5 flex items-center gap-1">
                          <CreditCard className="h-3 w-3" /> {order.paymentMethod} • {order.paymentStatus}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-base-content/65 font-medium">
                        <Calendar className="h-4 w-4 text-primary" />
                        <span>
                          Ordered on{' '}
                          {new Date(order.orderDate).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-base-content/60 font-semibold uppercase tracking-wider">Total Paid</p>
                      <p className="text-2xl font-bold text-primary font-heading">₹{order.totalAmount.toFixed(2)}</p>
                    </div>
                  </div>

                  {/* Visual Status Stepper Tracker */}
                  {!isCancelled ? (
                    <div className="py-4">
                      <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-base-content/60 relative">
                        <div className="absolute left-4 right-4 top-[15px] h-[3px] bg-base-300 -translate-y-1/2 z-0"></div>
                        <div
                          className="absolute left-4 top-[15px] h-[3px] bg-primary -translate-y-1/2 z-0 transition-all duration-500"
                          style={{ width: `calc(${(activeStatusIdx / 3) * 100}% - 16px)` }}
                        ></div>

                        {orderStatuses.map((status, index) => {
                          const isDone = index <= activeStatusIdx;
                          return (
                            <div key={status} className="z-10 flex flex-col items-center gap-2 shrink-0">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ring-4 ring-base-100 shadow-sm transition-colors duration-300 ${
                                  isDone ? 'bg-primary text-white' : 'bg-base-300 text-base-content/50'
                                }`}
                              >
                                {isDone ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                              </div>
                              <span className={isDone ? 'text-primary font-bold' : 'font-medium'}>{status}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 p-4 rounded-xl bg-error/10 border border-error/20 flex items-center gap-3 text-error">
                      <XCircle className="h-5 w-5 shrink-0" />
                      <div className="text-sm">
                        <p className="font-bold font-heading">This order has been cancelled</p>
                        <p className="text-error/80 mt-0.5">
                          {order.paymentMethod === 'COD'
                            ? 'No payment was collected for this Cash on Delivery order.'
                            : 'Refund status: Processed back to your original payment method.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Items List */}
                  <div className="space-y-3 pt-2">
                    <p className="text-xs font-bold text-base-content/70 uppercase tracking-wider">Items Included</p>
                    <div className="divide-y divide-base-300/40">
                      {order.items.map((item, idx) => {
                        const itemName = item.name || item.plant?.name || 'Retired Plant Listing';
                        const itemImage = item.image || item.plant?.image || PLANT_FALLBACK_IMAGE;
                        const itemCategory = item.category || item.plant?.category || 'Plant';
                        const itemPrice = item.price ?? item.plant?.price ?? 0;

                        return (
                          <div key={item._id || item.plant?._id || idx} className="flex items-center justify-between py-3.5 gap-4">
                            <div className="flex items-center gap-4">
                              <div className="w-16 h-16 rounded-xl overflow-hidden bg-base-200 border border-base-300/30 flex items-center justify-center shrink-0">
                                <img
                                  src={itemImage}
                                  alt={itemName}
                                  onError={(e) => {
                                    e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                                  }}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <h4 className="font-bold text-base-content text-base font-heading">{itemName}</h4>
                                <p className="text-sm text-base-content/65 font-medium">
                                  {itemCategory} • Qty: {item.quantity}
                                </p>
                                <p className="text-sm text-primary font-semibold">₹{itemPrice.toFixed(2)} each</p>
                              </div>
                            </div>
                            <p className="font-bold text-base-content text-lg">
                              ₹{(itemPrice * item.quantity).toFixed(2)}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Invoice breakdown */}
                  {(order.taxAmount > 0 || order.codFee > 0 || order.discountAmount > 0) && (
                    <div className="p-4 rounded-2xl bg-base-100/60 border border-base-300/30 text-xs sm:text-sm space-y-1.5 text-base-content/80">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>₹{(order.subtotal || 0).toFixed(2)}</span>
                      </div>
                      {order.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-500 font-semibold">
                          <span>Promo ({order.couponCode || 'Discount'})</span>
                          <span>-₹{order.discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>GST ({order.taxRate ?? 5}%)</span>
                        <span>₹{(order.taxAmount || 0).toFixed(2)}</span>
                      </div>
                      {order.codFee > 0 && (
                        <div className="flex justify-between">
                          <span>COD Handling Fee</span>
                          <span>₹{order.codFee.toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions (Cancellation or Delivered Invoice) */}
                  {(canBeCancelled || order.orderStatus === 'Delivered') && (
                    <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-base-300/50">
                      {canBeCancelled && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          className="btn btn-error btn-sm rounded-xl px-4 py-2 font-semibold flex items-center gap-1.5 shadow-md btn-premium text-sm"
                        >
                          <XCircle size={16} /> Cancel Order
                        </button>
                      )}
                      {order.orderStatus === 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => downloadOrderInvoicePdf(order)}
                          className="btn btn-primary btn-sm rounded-xl px-4 h-10 font-semibold flex items-center gap-1.5 shadow-md btn-premium text-sm"
                        >
                          <Download size={16} /> Download Invoice
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
