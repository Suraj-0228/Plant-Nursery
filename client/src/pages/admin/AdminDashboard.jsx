import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  Users,
  IndianRupee,
  Sparkles,
  Calendar,
  Bell,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  PackageCheck,
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import SalesChart from '../../components/SalesChart';
import { useModal } from '../../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../../utils/api';

const LOW_STOCK_THRESHOLD = 5;

const AdminDashboard = () => {
  const [plants, setPlants] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [financeReport, setFinanceReport] = useState(null);
  const [openInquiriesCount, setOpenInquiriesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [clearedAlerts, setClearedAlerts] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [restockingId, setRestockingId] = useState(null);
  const { showToast, showPopup } = useModal();

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [plantsRes, usersRes, ordersRes, msgsRes, financeRes] = await Promise.all([
        apiFetch('/api/plants'),
        apiFetch('/api/auth'),
        apiFetch('/api/orders'),
        apiFetch('/api/support/messages').catch(() => []),
        apiFetch('/api/finance/summary?scope=delivered').catch(() => null),
      ]);
      setPlants(Array.isArray(plantsRes) ? plantsRes : []);
      setUsers(Array.isArray(usersRes) ? usersRes : []);
      setOrders(Array.isArray(ordersRes?.data) ? ordersRes.data : []);
      setFinanceReport(financeRes);
      setOpenInquiriesCount(
        Array.isArray(msgsRes) ? msgsRes.filter((m) => (m.status || 'New') === 'New').length : 0
      );
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const totalRevenue = useMemo(() => {
    return orders
      .filter((o) => o.orderStatus === 'Delivered')
      .reduce((acc, order) => acc + (order.totalAmount || 0), 0);
  }, [orders]);

  const lowStockPlants = useMemo(() => {
    return plants
      .filter((p) => (p.stock ?? 0) <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));
  }, [plants]);

  const lowStockCount = lowStockPlants.length;

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'Confirmed' || o.orderStatus === 'Processing').length,
    [orders]
  );

  const notifications = useMemo(() => {
    if (clearedAlerts) return [];
    const list = [];

    const outOfStock = plants.filter((p) => p.stock === 0);
    if (outOfStock.length > 0) {
      list.push({
        id: 'oos-alert',
        title: `${outOfStock.length} Plant(s) Out of Stock`,
        description: outOfStock.slice(0, 3).map((p) => p.name).join(', '),
        time: 'Inventory',
      });
    }

    const lowStock = plants.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD);
    if (lowStock.length > 0) {
      list.push({
        id: 'low-stock-alert',
        title: `${lowStock.length} Low Stock Warning(s)`,
        description: lowStock.slice(0, 3).map((p) => `${p.name} (${p.stock} left)`).join(', '),
        time: 'Inventory',
      });
    }

    const confirmedOrders = orders.filter((o) => o.orderStatus === 'Confirmed');
    confirmedOrders.slice(0, 2).forEach((order) => {
      list.push({
        id: `order-${order._id}`,
        title: 'Confirmed Order Awaiting Processing',
        description: `Order #${order._id.substring(order._id.length - 8).toUpperCase()} — ₹${(order.totalAmount || 0).toFixed(2)}`,
        time: new Date(order.orderDate).toLocaleDateString(),
      });
    });

    if (openInquiriesCount > 0) {
      list.push({
        id: 'open-inquiries-alert',
        title: `${openInquiriesCount} Open Contact Inquiry(s)`,
        description: 'Review customer messages in Inquiries & News.',
        time: 'Support',
      });
    }

    if (users.length > 0) {
      const latestUser = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      if (latestUser) {
        list.push({
          id: `user-${latestUser._id}`,
          title: 'Latest Member Joined',
          description: `${latestUser.fullname} (${latestUser.email})`,
          time: new Date(latestUser.createdAt).toLocaleDateString(),
        });
      }
    }

    return list;
  }, [plants, orders, users, openInquiriesCount, clearedAlerts]);

  useEffect(() => {
    setUnreadCount(notifications.length);
  }, [notifications]);

  const handleQuickRestock = async (plant, addUnits = 20) => {
    try {
      setRestockingId(plant._id);
      const nextStock = (plant.stock ?? 0) + addUnits;
      const updated = await apiFetch(`/api/plants/${plant._id}`, {
        method: 'PUT',
        body: JSON.stringify({ stock: nextStock }),
      });
      setPlants((prev) => prev.map((p) => (p._id === plant._id ? updated : p)));
      showToast({
        title: 'Stock Replenished',
        message: `${plant.name} restocked to ${nextStock} units.`,
        type: 'success',
      });
    } catch (err) {
      showPopup({
        title: 'Restock Failed',
        message: err.message || 'Could not update plant stock.',
        type: 'error',
      });
    } finally {
      setRestockingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-error/10 border border-error/30 text-error font-semibold">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome Panel */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-base-content">GreenThumb Control Console</h1>
            <Sparkles className="h-5 w-5 text-accent" />
          </div>
          <p className="text-base-content/70 text-sm">Real-time overview of inventory, customers, orders, and revenue.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-base-100 border border-base-300/40 text-base-content/80 flex items-center gap-2 text-sm font-semibold">
            <Calendar className="h-4.5 w-4.5 text-primary" />
            <span>{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
          </div>

          <div className="relative">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setUnreadCount(0);
              }}
              className="p-3 rounded-xl bg-base-100 border border-base-300/40 text-base-content/80 cursor-pointer hover:text-primary transition-all relative flex items-center justify-center h-11 w-11 focus:outline-none"
              aria-label="Toggle notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-error border-2 border-base-100 rounded-full"></span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 p-4 shadow-2xl border border-base-300 rounded-2xl w-80 animate-fade-in-up z-50 text-left space-y-3 opaque-dropdown">
                <div className="flex justify-between items-center pb-2 border-b border-base-300/40">
                  <span className="font-extrabold text-sm tracking-tight text-base-content font-heading">Greenhouse Alerts</span>
                  <button
                    onClick={() => {
                      setClearedAlerts(true);
                      setUnreadCount(0);
                    }}
                    className="text-xs font-semibold text-primary hover:text-accent transition-colors"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {notifications.length > 0 ? (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl bg-base-200 border border-base-300/20 text-xs space-y-1 hover:bg-base-300/30 transition-colors"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-bold text-base-content font-heading">{n.title}</span>
                          <span className="text-[10px] text-base-content/50 shrink-0">{n.time}</span>
                        </div>
                        <p className="text-base-content/75 leading-relaxed">{n.description}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 text-base-content/50 text-xs">No active greenhouse alerts.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Statistics Tiles Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="p-6 rounded-[28px] border border-base-300/40 bg-gradient-to-tr from-primary/10 to-primary/5 shadow-md flex justify-between items-start group">
          <div className="space-y-3">
            <span className="text-primary font-bold text-xs tracking-wider uppercase">Plant Catalog</span>
            <div className="space-y-1">
              <h2 className="text-4xl font-extrabold text-base-content font-heading">{plants.length}</h2>
              <p className={`font-semibold text-xs flex items-center gap-1 ${lowStockCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {lowStockCount > 0 ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> {lowStockCount} low / out of stock
                  </>
                ) : (
                  'All listings healthy'
                )}
              </p>
            </div>
          </div>
          <div className="bg-primary/10 p-3.5 rounded-2xl text-primary group-hover:scale-110 transition-transform duration-300">
            <Sprout className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-[28px] border border-base-300/40 bg-gradient-to-tr from-accent/10 to-accent/5 shadow-md flex justify-between items-start group">
          <div className="space-y-3">
            <span className="text-accent font-bold text-xs tracking-wider uppercase">Registered Users</span>
            <div className="space-y-1">
              <h2 className="text-4xl font-extrabold text-base-content font-heading">{users.length}</h2>
              <p className="text-base-content/65 font-semibold text-xs">
                {users.filter((u) => !u.isBlocked).length} active accounts
              </p>
            </div>
          </div>
          <div className="bg-accent/10 p-3.5 rounded-2xl text-accent group-hover:scale-110 transition-transform duration-300">
            <Users className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-[28px] border border-base-300/40 bg-gradient-to-tr from-primary/10 to-primary/5 shadow-md flex justify-between items-start group">
          <div className="space-y-3">
            <span className="text-primary font-bold text-xs tracking-wider uppercase">Total Orders</span>
            <div className="space-y-1">
              <h2 className="text-4xl font-extrabold text-base-content font-heading">{orders.length}</h2>
              <p className="text-base-content/65 font-semibold text-xs">{pendingOrdersCount} pending fulfillment</p>
            </div>
          </div>
          <div className="bg-primary/10 p-3.5 rounded-2xl text-primary group-hover:scale-110 transition-transform duration-300">
            <ShoppingBag className="w-7 h-7" />
          </div>
        </div>

        <div className="p-6 rounded-[28px] border border-base-300/40 bg-gradient-to-tr from-emerald-500/10 to-emerald-500/5 shadow-md flex justify-between items-start group">
          <div className="space-y-3">
            <span className="text-emerald-400 font-bold text-xs tracking-wider uppercase">Realized Revenue</span>
            <div className="space-y-1">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-base-content font-heading">
                ₹{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
              <p className="text-base-content/65 font-semibold text-xs">
                From {orders.filter((o) => o.orderStatus === 'Delivered').length} delivered orders
              </p>
            </div>
          </div>
          <div className="bg-emerald-500/15 p-3.5 rounded-2xl text-emerald-400 group-hover:scale-110 transition-transform duration-300">
            <IndianRupee className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Profit & Loss Snapshot */}
      {financeReport?.summary && (() => {
        const s = financeReport.summary;
        const isProfit = s.status === 'Profit';
        const isLoss = s.status === 'Loss';
        return (
          <section className="p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/50 shadow-lg space-y-5 glass-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    isProfit
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : isLoss
                      ? 'bg-error/15 text-error'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {isProfit ? <TrendingUp className="h-5 w-5" /> : isLoss ? <TrendingDown className="h-5 w-5" /> : <Wallet className="h-5 w-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-base-content font-heading">Business Profit &amp; Loss</h2>
                    <span
                      className={`badge border-none font-extrabold text-[11px] px-2.5 py-1 ${
                        isProfit
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isLoss
                          ? 'bg-error/20 text-error'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {s.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-base-content/65">
                    Realized profit after product costs (COGS) and recorded nursery expenses (excluding GST).
                  </p>
                </div>
              </div>

              <Link
                to="/admin/finance"
                className="btn btn-primary btn-sm rounded-xl font-semibold flex items-center gap-1.5 self-start sm:self-auto"
              >
                Manage Costs &amp; P&amp;L <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-base-100/80 border border-base-300/30 space-y-1">
                <span className="text-xs font-semibold text-base-content/60">Net Sales (Excl. GST)</span>
                <p className="text-2xl font-extrabold font-heading text-base-content">
                  ₹{Number(s.netRevenueExclTax || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-base-100/80 border border-base-300/30 space-y-1">
                <span className="text-xs font-semibold text-base-content/60">Product Cost (COGS)</span>
                <p className="text-2xl font-extrabold font-heading text-amber-400">
                  ₹{Number(s.productCostCOGS || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-base-100/80 border border-base-300/30 space-y-1">
                <span className="text-xs font-semibold text-base-content/60">Operating Costs</span>
                <p className="text-2xl font-extrabold font-heading text-rose-400">
                  ₹{Number(s.operatingExpenses || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <div
                className={`p-4 rounded-2xl border space-y-1 ${
                  isProfit
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : isLoss
                    ? 'bg-error/10 border-error/30'
                    : 'bg-amber-500/10 border-amber-500/30'
                }`}
              >
                <span className="text-xs font-semibold text-base-content/70">
                  Net {isLoss ? 'Loss' : 'Profit'} ({Number(s.netMarginPercent || 0).toFixed(1)}%)
                </span>
                <p
                  className={`text-2xl font-extrabold font-heading ${
                    isProfit ? 'text-emerald-400' : isLoss ? 'text-error' : 'text-amber-400'
                  }`}
                >
                  {s.netProfit > 0 ? '+' : s.netProfit < 0 ? '-' : ''}₹
                  {Math.abs(Number(s.netProfit || 0)).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Stock Replenishment Reminders Section */}
      <section className="p-6 sm:p-8 rounded-[28px] border border-amber-500/25 bg-base-200/50 shadow-lg space-y-5 glass-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${lowStockCount > 0 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
              {lowStockCount > 0 ? <AlertTriangle className="h-5 w-5" /> : <PackageCheck className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-base-content font-heading">
                Stock Replenishment Reminders
              </h2>
              <p className="text-xs text-base-content/65">
                Products with {LOW_STOCK_THRESHOLD} or fewer units remaining in nursery inventory.
              </p>
            </div>
          </div>

          <Link
            to="/admin/plants?filter=low-stock"
            className="btn btn-ghost btn-sm text-primary hover:bg-primary/10 rounded-xl font-semibold flex items-center gap-1.5 self-start sm:self-auto"
          >
            Manage Inventory <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {lowStockPlants.length === 0 ? (
          <div className="p-6 rounded-2xl bg-base-100/60 border border-base-300/30 text-center text-sm text-emerald-400 font-semibold">
            All plants are well stocked (more than {LOW_STOCK_THRESHOLD} units available).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {lowStockPlants.map((plant) => {
              const isOut = (plant.stock ?? 0) === 0;
              return (
                <div
                  key={plant._id}
                  className={`p-4 rounded-2xl bg-base-100/80 border flex items-center justify-between gap-3 transition-all ${
                    isOut ? 'border-error/40' : 'border-amber-500/35'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-base-200 border border-base-300/30 shrink-0">
                      <img
                        src={plant.image}
                        alt={plant.name}
                        onError={(e) => {
                          e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-base-content font-heading truncate">{plant.name}</p>
                      <p className="text-xs text-base-content/60 truncate">{plant.category}</p>
                      <span
                        className={`inline-block mt-1 badge border-none font-bold text-[11px] px-2 py-1 ${
                          isOut ? 'bg-error/15 text-error' : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {isOut ? 'Out of Stock (0 left)' : `Low Stock: ${plant.stock} left`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickRestock(plant, 20)}
                    disabled={restockingId === plant._id}
                    className="btn btn-primary btn-xs h-8 px-3 rounded-xl font-semibold shrink-0 flex items-center gap-1"
                    title="Add 20 units to inventory"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {restockingId === plant._id ? '...' : '+20'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Chart Section */}
      <div className="p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/50 shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-base-content font-heading">Revenue, Costs &amp; Profit Overview</h2>
          <span className="badge badge-primary border-none font-bold text-xs px-3 py-2.5">Live Data</span>
        </div>
        <div className="h-80 sm:h-96 w-full p-4 rounded-2xl bg-base-100 border border-base-300/30 overflow-hidden shadow-inner">
          <SalesChart orders={orders} monthlyTrend={financeReport?.monthlyTrend} />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
