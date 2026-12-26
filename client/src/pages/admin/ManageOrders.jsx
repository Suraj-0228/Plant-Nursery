import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Eye, X, User, Home, ShoppingCart, Sparkles, Search, Lock, ChevronDown, Check, Download } from 'lucide-react';
import { useModal } from '../../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../../utils/api';
import { downloadOrderInvoicePdf } from '../../utils/invoicePdf';

const ORDER_STATUS_FLOW = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];

const OrderStatusDropdown = ({ order, onChange }) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 150 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const currentIdx = ORDER_STATUS_FLOW.indexOf(order.orderStatus);
  const isLocked = order.orderStatus === 'Cancelled' || order.orderStatus === 'Delivered';

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuHeight = 168;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < menuHeight + 16 && rect.top > menuHeight;
    setCoords({
      top: openUpwards ? rect.top - menuHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 152),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (e) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, updatePosition]);

  return (
    <div className="flex items-center gap-2">
      <button
        ref={triggerRef}
        type="button"
        disabled={isLocked}
        onClick={() => setOpen((prev) => !prev)}
        title={
          order.orderStatus === 'Cancelled'
            ? 'Cancelled by customer — status locked'
            : order.orderStatus === 'Delivered'
            ? 'Delivered — order finalized'
            : 'Advance order status (cannot revert to previous)'
        }
        className={`flex items-center justify-between gap-2 h-9 px-3 min-w-[144px] rounded-xl text-sm font-medium border transition-colors ${
          isLocked
            ? 'bg-[#0d1e19] border-[#1e3a30] text-base-content/70 opacity-75 cursor-not-allowed'
            : 'bg-[#0d1e19] border-[#1e3a30] text-base-content hover:border-primary cursor-pointer'
        }`}
      >
        <span>{order.orderStatus}</span>
        {!isLocked && <ChevronDown className={`h-4 w-4 text-base-content/60 transition-transform ${open ? 'rotate-180' : ''}`} />}
      </button>

      {isLocked && (
        <Lock
          className={`h-3.5 w-3.5 shrink-0 ${
            order.orderStatus === 'Cancelled' ? 'text-error' : 'text-emerald-400'
          }`}
        />
      )}

      {open &&
        !isLocked &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: `${coords.top}px`, left: `${coords.left}px`, width: `${coords.width}px` }}
            className="fixed z-[9999] rounded-xl bg-[#0d1e19] border border-[#1e3a30] shadow-2xl p-1.5"
          >
            {ORDER_STATUS_FLOW.map((statusOption, idx) => {
              const isPast = idx < currentIdx;
              const isCurrent = statusOption === order.orderStatus;
              return (
                <button
                  key={statusOption}
                  type="button"
                  disabled={isPast || isCurrent}
                  onClick={() => {
                    setOpen(false);
                    if (!isPast && !isCurrent) {
                      onChange(order._id, statusOption);
                    }
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                    isCurrent
                      ? 'bg-primary/20 text-primary font-bold cursor-default'
                      : isPast
                      ? 'text-[#f0f7f3]/30 cursor-not-allowed line-through'
                      : 'text-[#f0f7f3] hover:bg-primary hover:text-white cursor-pointer font-medium'
                  }`}
                >
                  <span className="w-4 flex items-center justify-center shrink-0">
                    {isCurrent && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span>{statusOption}</span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};

const ManageOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ordersPerPage = 8;
  const { showPopup, showToast } = useModal();

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/orders');
      setOrders(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      showPopup({
        title: 'Load Error',
        message: err.message || 'Failed to load orders.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [showPopup]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = orders.filter((order) => {
    if (statusFilter !== 'All' && order.orderStatus !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      const shortId = order._id.substring(order._id.length - 8).toLowerCase();
      const customerName = (order.user?.fullname || '').toLowerCase();
      if (!shortId.includes(q) && !customerName.includes(q)) return false;
    }
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, searchTerm]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await apiFetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      showToast({
        title: 'Status Updated',
        message: `Order status changed to ${newStatus}.`,
        type: 'success',
      });
      fetchOrders();
    } catch (err) {
      showPopup({
        title: 'Update Failed',
        message: err.message || 'Could not update order status.',
        type: 'error',
      });
    }
  };

  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const statuses = ['All', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);

  // Helper to compute historical invoice lines & admin profit breakdown cleanly
  const getInvoiceBreakdown = (order) => {
    const fallbackSubtotal = order.items.reduce(
      (acc, item) => acc + ((item.price ?? item.plant?.price ?? 0) * item.quantity),
      0
    );
    const subtotal = order.subtotal > 0 ? order.subtotal : fallbackSubtotal;
    const discountAmount = order.discountAmount || 0;
    const taxRate = order.taxRate ?? 5;
    const taxableSubtotal = Math.max(0, subtotal - discountAmount);
    const taxAmount = order.taxAmount > 0 ? order.taxAmount : (taxableSubtotal * taxRate) / 100;
    const codFee = order.codFee || 0;

    const cogs = order.items.reduce((acc, item) => {
      const unitCost =
        item.costPrice !== undefined && item.costPrice !== null && Number(item.costPrice) > 0
          ? Number(item.costPrice)
          : Number(item.plant?.costPrice || 0);
      return acc + unitCost * item.quantity;
    }, 0);
    const netRevenueExclTax = taxableSubtotal + codFee;
    const grossProfit = netRevenueExclTax - cogs;
    const marginPercent = netRevenueExclTax > 0 ? (grossProfit / netRevenueExclTax) * 100 : 0;

    return {
      subtotal,
      discountAmount,
      taxRate,
      taxAmount,
      codFee,
      cogs,
      netRevenueExclTax,
      grossProfit,
      marginPercent,
    };
  };

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-heading text-base-content flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Order Management
          </h1>
          <p className="text-base-content/70 text-sm">Review deliveries, update fulfillment status, and inspect order invoices.</p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 bg-base-200/40 p-3 rounded-2xl border border-base-300/30 w-fit">
          <span className="text-xs font-bold text-base-content/70 uppercase tracking-wider px-2">Status:</span>
          <div className="flex flex-wrap gap-1.5">
            {statuses.map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`btn btn-sm rounded-xl font-semibold text-xs transition-all duration-300 h-9 px-3.5 ${
                  statusFilter === status
                    ? 'btn-primary shadow-sm border-transparent'
                    : 'btn-ghost hover:bg-primary/10 hover:text-primary text-base-content/80'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/40" />
          <input
            type="text"
            placeholder="Search order # or customer..."
            className="input input-bordered w-full pl-10 h-11 rounded-xl glass-input text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Orders Table view */}
      <div className="rounded-[28px] border border-base-300/40 bg-base-200/50 p-6 glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full text-base-content">
              <thead>
                <tr className="border-b border-base-300/60 text-sm font-bold text-base-content/70">
                  <th className="py-4">Order ID</th>
                  <th>Customer</th>
                  <th>Order Date</th>
                  <th>Total Value</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-300/30">
                {filteredOrders
                  .slice((currentPage - 1) * ordersPerPage, currentPage * ordersPerPage)
                  .map((order) => (
                    <tr key={order._id} className="hover:bg-primary/5 transition-colors duration-200 text-sm">
                      <td className="py-4 font-bold text-base-content font-heading text-base">
                        #{order._id.substring(order._id.length - 8).toUpperCase()}
                      </td>
                      <td className="font-bold text-base-content font-heading">
                        {order.user ? order.user.fullname : order.shippingAddress?.fullName || 'Removed User'}
                      </td>
                      <td className="text-base-content/85">
                        {new Date(order.orderDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="font-bold text-primary font-heading text-base">₹{order.totalAmount.toFixed(2)}</td>
                      <td>
                        <span
                          className={`badge border-none font-bold text-xs px-2.5 py-1.5 rounded-lg ${
                            order.paymentStatus === 'Pending'
                              ? 'bg-amber-500/15 text-amber-400'
                              : order.paymentStatus === 'Refunded'
                              ? 'bg-base-300 text-base-content/70'
                              : 'bg-emerald-500/15 text-emerald-400'
                          }`}
                        >
                          {order.paymentMethod} • {order.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <OrderStatusDropdown order={order} onChange={handleStatusChange} />
                      </td>
                      <td className="text-right">
                        <button
                          className="btn btn-ghost btn-circle btn-sm hover:bg-primary/10 hover:text-primary text-base-content/70 transition-colors"
                          onClick={() => viewOrderDetails(order)}
                          aria-label="View order invoice"
                        >
                          <Eye className="w-4.5 h-4.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 mt-6 pt-4 border-t border-base-300/30">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`btn rounded-xl w-9 h-9 text-sm font-bold transition-all duration-300 ${
                  currentPage === page ? 'btn-primary shadow-md' : 'btn-ghost hover:bg-primary/10 hover:text-primary'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              className="btn btn-outline rounded-xl px-4 py-2 border border-base-300 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {isModalOpen && selectedOrder && (() => {
        const {
          subtotal,
          discountAmount,
          taxRate,
          taxAmount,
          codFee,
          cogs,
          netRevenueExclTax,
          grossProfit,
          marginPercent,
        } = getInvoiceBreakdown(selectedOrder);
        return (
          <div className="modal modal-open bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-all duration-300">
            <div className="p-6 sm:p-8 rounded-[32px] border border-base-300/40 bg-base-100 max-w-2xl w-full shadow-2xl relative glass-card animate-fade-in-up space-y-6 max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 btn btn-ghost btn-circle btn-sm text-base-content/60 hover:bg-base-200"
              >
                <X size={18} />
              </button>

              <div className="text-center space-y-1">
                <h3 className="text-2xl font-extrabold text-base-content font-heading tracking-tight">Order Invoice</h3>
                <p className="text-sm text-base-content/65">ID: #{selectedOrder._id.toUpperCase()}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="p-5 rounded-2xl bg-base-200 border border-base-300/30 space-y-3">
                  <h4 className="font-bold text-base-content font-heading text-base flex items-center gap-2">
                    <User size={18} className="text-primary" /> Customer
                  </h4>
                  <div className="space-y-1 text-sm text-base-content/85">
                    <p><strong>Name:</strong> {selectedOrder.user?.fullname || selectedOrder.shippingAddress?.fullName || 'N/A'}</p>
                    <p><strong>Email:</strong> {selectedOrder.user?.email || selectedOrder.shippingAddress?.email || 'N/A'}</p>
                    <p><strong>Phone:</strong> {selectedOrder.shippingAddress?.phone || 'N/A'}</p>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-base-200 border border-base-300/30 space-y-3">
                  <h4 className="font-bold text-base-content font-heading text-base flex items-center gap-2">
                    <Home size={18} className="text-primary" /> Shipping Address
                  </h4>
                  <div className="space-y-1 text-sm text-base-content/85">
                    <p>{selectedOrder.shippingAddress.street}</p>
                    <p>{`${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} ${selectedOrder.shippingAddress.zip}`}</p>
                    <p>{selectedOrder.shippingAddress.country}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-base-300/40 my-4"></div>

              {/* Items list */}
              <div className="space-y-3">
                <h4 className="font-bold text-base-content font-heading text-base flex items-center gap-2">
                  <ShoppingCart size={18} className="text-primary" /> Items Ordered
                </h4>
                <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
                  {selectedOrder.items.map((item, idx) => {
                    const itemName = item.name || item.plant?.name || 'Retired Plant';
                    const itemImage = item.image || item.plant?.image || PLANT_FALLBACK_IMAGE;
                    const itemPrice = item.price ?? item.plant?.price ?? 0;

                    return (
                      <div
                        key={item._id || item.plant?._id || idx}
                        className="flex justify-between items-center bg-base-200 p-3 rounded-2xl border border-base-300/20 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-base-100 flex items-center justify-center border border-base-300/20 overflow-hidden shrink-0">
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
                            <p className="font-bold text-base-content font-heading">{itemName}</p>
                            <p className="text-base-content/65 text-xs">
                              Qty: {item.quantity} × ₹{itemPrice.toFixed(2)}
                            </p>
                          </div>
                        </div>
                        <p className="font-bold text-base-content font-heading text-base">
                          ₹{(itemPrice * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-base-300/40 my-4"></div>

              {/* Invoice Breakdown Details */}
              <div className="space-y-2.5 text-sm text-base-content/85 px-1">
                <div className="flex justify-between">
                  <span>Payment Method &amp; Status</span>
                  <span
                    className={`font-bold ${
                      selectedOrder.paymentStatus === 'Pending'
                        ? 'text-amber-400'
                        : selectedOrder.paymentStatus === 'Refunded'
                        ? 'text-base-content/70'
                        : 'text-emerald-400'
                    }`}
                  >
                    {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Promo Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span>
                    <span className="font-semibold">-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST ({taxRate}%)</span>
                  <span className="font-semibold">₹{taxAmount.toFixed(2)}</span>
                </div>
                {codFee > 0 && (
                  <div className="flex justify-between">
                    <span>COD Handling Fee</span>
                    <span className="font-semibold">₹{codFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-semibold text-emerald-500">Complimentary</span>
                </div>
              </div>

              <div className="border-t border-base-300/40 my-4"></div>

              <div className="flex justify-between items-baseline font-heading">
                <span className="font-bold text-lg text-base-content">Grand Total</span>
                <span className="font-extrabold text-2xl text-primary">₹{selectedOrder.totalAmount.toFixed(2)}</span>
              </div>

              {selectedOrder.orderStatus !== 'Cancelled' && (
                <div className="p-4 rounded-2xl bg-base-200/80 border border-base-300/40 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-base-content/60">
                      Admin Profit Summary (Excl. GST)
                    </span>
                    <span
                      className={`badge border-none font-bold text-[11px] ${
                        grossProfit >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-error/15 text-error'
                      }`}
                    >
                      {grossProfit >= 0 ? 'Profitable' : 'Loss'} ({marginPercent.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between text-base-content/80">
                    <span>Net Revenue (after discount + COD)</span>
                    <span className="font-semibold">₹{netRevenueExclTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base-content/80">
                    <span>Product Cost (COGS)</span>
                    <span className="font-semibold">-₹{cogs.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm pt-1 border-t border-base-300/40">
                    <span>Order Gross {grossProfit >= 0 ? 'Profit' : 'Loss'}</span>
                    <span className={grossProfit >= 0 ? 'text-emerald-400' : 'text-error'}>
                      {grossProfit >= 0 ? '+' : '-'}₹{Math.abs(grossProfit).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                {selectedOrder.orderStatus === 'Delivered' && (
                  <button
                    type="button"
                    onClick={() => downloadOrderInvoicePdf(selectedOrder)}
                    className="btn btn-outline border-primary text-primary hover:bg-primary hover:text-white h-11 px-5 rounded-xl text-sm font-semibold flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Download Invoice PDF
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary h-11 px-6 rounded-xl btn-premium text-sm font-semibold shadow-md"
                  onClick={() => setIsModalOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default ManageOrders;
