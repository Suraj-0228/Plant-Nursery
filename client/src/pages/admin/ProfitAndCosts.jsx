import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Receipt,
  Package,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Sparkles,
  Calendar,
  ArrowRight,
  Wallet,
  Scale,
  X,
} from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { useModal } from '../../context/contexts';
import { apiFetch, PLANT_FALLBACK_IMAGE } from '../../utils/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const EXPENSE_CATEGORIES = [
  'Inventory & Supplies',
  'Packaging & Shipping',
  'Rent & Utilities',
  'Salaries & Labor',
  'Marketing',
  'Plant Loss & Wastage',
  'Other',
];

const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const toDateInput = (d) => {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getPresetDates = (preset) => {
  const now = new Date();
  if (preset === 'this-month') {
    return {
      startDate: toDateInput(new Date(now.getFullYear(), now.getMonth(), 1)),
      endDate: toDateInput(now),
    };
  }
  if (preset === 'last-30') {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    return { startDate: toDateInput(start), endDate: toDateInput(now) };
  }
  if (preset === 'last-6m') {
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    return { startDate: toDateInput(start), endDate: toDateInput(now) };
  }
  return { startDate: '', endDate: '' };
};

const EMPTY_EXPENSE = {
  title: '',
  category: 'Inventory & Supplies',
  amount: '',
  expenseDate: toDateInput(new Date()),
  notes: '',
};

const ProfitAndCosts = () => {
  const [periodPreset, setPeriodPreset] = useState('all');
  const [customRange, setCustomRange] = useState({ startDate: '', endDate: '' });
  const [orderScope, setOrderScope] = useState('delivered');
  const [activeTab, setActiveTab] = useState('overview');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('All');

  const [report, setReport] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingExpense, setSavingExpense] = useState(false);

  const [expenseForm, setExpenseForm] = useState(EMPTY_EXPENSE);
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const { showPopup, showToast } = useModal();

  const effectiveRange = useMemo(() => {
    if (periodPreset === 'custom') return customRange;
    return getPresetDates(periodPreset);
  }, [periodPreset, customRange]);

  const fetchFinanceData = useCallback(async () => {
    try {
      setLoading(true);
      const summaryParams = new URLSearchParams({ scope: orderScope });
      const expenseParams = new URLSearchParams();

      if (effectiveRange.startDate) {
        summaryParams.set('startDate', effectiveRange.startDate);
        expenseParams.set('startDate', effectiveRange.startDate);
      }
      if (effectiveRange.endDate) {
        summaryParams.set('endDate', effectiveRange.endDate);
        expenseParams.set('endDate', effectiveRange.endDate);
      }

      const [summaryRes, expensesRes] = await Promise.all([
        apiFetch(`/api/finance/summary?${summaryParams.toString()}`),
        apiFetch(`/api/finance/expenses?${expenseParams.toString()}`),
      ]);

      setReport(summaryRes);
      setExpenses(Array.isArray(expensesRes) ? expensesRes : []);
    } catch (err) {
      showPopup({
        title: 'Load Error',
        message: err.message || 'Failed to load profit and cost data.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [orderScope, effectiveRange, showPopup]);

  useEffect(() => {
    fetchFinanceData();
  }, [fetchFinanceData]);

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    const numericAmount = Number(expenseForm.amount);
    if (!expenseForm.title.trim()) {
      showPopup({ title: 'Validation Error', message: 'Please enter a cost/expense title.', type: 'error' });
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showPopup({ title: 'Validation Error', message: 'Amount must be greater than 0.', type: 'error' });
      return;
    }

    try {
      setSavingExpense(true);
      const payload = {
        title: expenseForm.title.trim(),
        category: expenseForm.category,
        amount: numericAmount,
        expenseDate: expenseForm.expenseDate || toDateInput(new Date()),
        notes: expenseForm.notes.trim(),
      };

      if (editingExpenseId) {
        await apiFetch(`/api/finance/expenses/${editingExpenseId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast({ title: 'Cost Updated', message: 'Business cost updated.', type: 'success' });
      } else {
        await apiFetch('/api/finance/expenses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast({ title: 'Cost Recorded', message: 'Expense added to P&L ledger.', type: 'success' });
      }

      setExpenseForm({ ...EMPTY_EXPENSE, expenseDate: toDateInput(new Date()) });
      setEditingExpenseId(null);
      fetchFinanceData();
    } catch (err) {
      showPopup({
        title: 'Save Failed',
        message: err.message || 'Could not save expense.',
        type: 'error',
      });
    } finally {
      setSavingExpense(false);
    }
  };

  const handleEditExpense = (exp) => {
    setEditingExpenseId(exp._id);
    setExpenseForm({
      title: exp.title || '',
      category: exp.category || 'Other',
      amount: String(exp.amount ?? ''),
      expenseDate: toDateInput(exp.expenseDate || new Date()),
      notes: exp.notes || '',
    });
    setActiveTab('expenses');
  };

  const handleDeleteExpense = (id) => {
    showPopup({
      title: 'Delete Business Cost',
      message: 'Are you sure you want to remove this expense entry? Profit & Loss totals will recalculate immediately.',
      type: 'confirm',
      onConfirm: async () => {
        try {
          await apiFetch(`/api/finance/expenses/${id}`, { method: 'DELETE' });
          showToast({ title: 'Deleted', message: 'Expense entry removed.', type: 'info' });
          if (editingExpenseId === id) {
            setEditingExpenseId(null);
            setExpenseForm({ ...EMPTY_EXPENSE, expenseDate: toDateInput(new Date()) });
          }
          fetchFinanceData();
        } catch (err) {
          showPopup({ title: 'Delete Failed', message: err.message || 'Could not delete expense.', type: 'error' });
        }
      },
    });
  };

  const summary = report?.summary || {};
  const catalogAlerts = report?.catalogAlerts || {};
  const productPerformance = report?.productPerformance || [];
  const expensesByCategory = report?.expensesByCategory || [];
  const monthlyTrend = useMemo(() => report?.monthlyTrend || [], [report]);

  const filteredExpenses = useMemo(() => {
    if (expenseCategoryFilter === 'All') return expenses;
    return expenses.filter((e) => e.category === expenseCategoryFilter);
  }, [expenses, expenseCategoryFilter]);

  const chartData = useMemo(
    () => ({
      labels: monthlyTrend.map((m) => m.label),
      datasets: [
        {
          label: 'Net Revenue (₹)',
          data: monthlyTrend.map((m) => m.netRevenue),
          backgroundColor: 'rgba(16, 185, 129, 0.78)',
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: 8,
        },
        {
          label: 'Total Costs (COGS + Expenses ₹)',
          data: monthlyTrend.map((m) => m.totalCosts),
          backgroundColor: 'rgba(245, 158, 11, 0.78)',
          borderColor: '#f59e0b',
          borderWidth: 1,
          borderRadius: 8,
        },
        {
          label: 'Net Profit / Loss (₹)',
          data: monthlyTrend.map((m) => m.netProfit),
          backgroundColor: monthlyTrend.map((m) =>
            m.netProfit >= 0 ? 'rgba(52, 211, 153, 0.9)' : 'rgba(244, 63, 94, 0.85)'
          ),
          borderColor: monthlyTrend.map((m) => (m.netProfit >= 0 ? '#34d399' : '#f43f5e')),
          borderWidth: 1,
          borderRadius: 8,
        },
      ],
    }),
    [monthlyTrend]
  );

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#d1fae5',
          font: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: '600' },
        },
      },
      title: {
        display: true,
        text: '6-Month Revenue vs Total Costs vs Net Profit (INR)',
        color: '#f0f7f3',
        font: { family: "'Outfit', sans-serif", size: 14, weight: '700' },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ₹${Number(ctx.raw).toLocaleString()}`,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(255, 255, 255, 0.06)' },
      },
      y: {
        ticks: {
          color: '#9ca3af',
          callback: (val) => `₹${val}`,
        },
        grid: { color: 'rgba(255, 255, 255, 0.06)' },
      },
    },
  };

  const isProfit = summary.status === 'Profit';
  const isLoss = summary.status === 'Loss';

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-base-200/50 p-6 rounded-3xl border border-base-300/40 glass-card">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-heading text-base-content flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" /> Profit, Costs &amp; P&amp;L Ledger
          </h1>
          <p className="text-base-content/70 text-sm">
            Track product cost (COGS), operating expenses, and net profit or loss across your nursery business.
          </p>
        </div>

        {/* Scope Toggle */}
        <div className="flex flex-wrap items-center gap-2 bg-base-100/80 p-1.5 rounded-2xl border border-base-300/40">
          <button
            type="button"
            onClick={() => setOrderScope('delivered')}
            className={`btn btn-xs h-9 px-3 rounded-xl font-semibold ${
              orderScope === 'delivered' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            Delivered (Realized)
          </button>
          <button
            type="button"
            onClick={() => setOrderScope('active')}
            className={`btn btn-xs h-9 px-3 rounded-xl font-semibold ${
              orderScope === 'active' ? 'btn-primary' : 'btn-ghost text-base-content/75'
            }`}
          >
            All Active Orders
          </button>
        </div>
      </div>

      {/* Period Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-base-200/40 p-4 rounded-2xl border border-base-300/30">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-base-content/70 uppercase tracking-wider px-2 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary" /> Period:
          </span>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'this-month', label: 'This Month' },
            { id: 'last-30', label: 'Last 30 Days' },
            { id: 'last-6m', label: 'Last 6 Months' },
            { id: 'custom', label: 'Custom Range' },
          ].map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setPeriodPreset(preset.id)}
              className={`btn btn-xs h-8 px-3 rounded-xl font-semibold ${
                periodPreset === preset.id ? 'btn-primary' : 'btn-ghost text-base-content/75'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {periodPreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              className="input input-bordered input-sm rounded-xl glass-input text-xs h-9"
              value={customRange.startDate}
              onChange={(e) => setCustomRange((prev) => ({ ...prev, startDate: e.target.value }))}
            />
            <span className="text-xs text-base-content/60">to</span>
            <input
              type="date"
              className="input input-bordered input-sm rounded-xl glass-input text-xs h-9"
              value={customRange.endDate}
              onChange={(e) => setCustomRange((prev) => ({ ...prev, endDate: e.target.value }))}
            />
          </div>
        )}
      </div>

      {/* Catalog Cost Alerts */}
      {(catalogAlerts.missingCostCount > 0 || catalogAlerts.lossMakingCatalogCount > 0) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              {catalogAlerts.missingCostCount > 0 && (
                <p className="text-base-content font-semibold">
                  {catalogAlerts.missingCostCount} plant(s) do not have a cost price set yet (e.g.{' '}
                  {catalogAlerts.missingCostPlants.slice(0, 3).map((p) => p.name).join(', ')}). Set their cost price so
                  COGS and profit are accurate.
                </p>
              )}
              {catalogAlerts.lossMakingCatalogCount > 0 && (
                <p className="text-error font-semibold">
                  {catalogAlerts.lossMakingCatalogCount} plant(s) have a selling price at or below their cost price!
                </p>
              )}
            </div>
          </div>
          <Link
            to="/admin/plants"
            className="btn btn-sm bg-amber-500 hover:bg-amber-400 text-black border-none rounded-xl font-bold shrink-0 flex items-center gap-1"
          >
            Update Plant Costs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      ) : (
        <>
          {/* Verdict Banner */}
          <div
            className={`p-5 sm:p-6 rounded-[26px] border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md ${
              isProfit
                ? 'bg-emerald-500/10 border-emerald-500/35'
                : isLoss
                ? 'bg-error/10 border-error/35'
                : 'bg-amber-500/10 border-amber-500/35'
            }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`p-3.5 rounded-2xl ${
                  isProfit
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isLoss
                    ? 'bg-error/20 text-error'
                    : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                {isProfit ? (
                  <TrendingUp className="h-7 w-7" />
                ) : isLoss ? (
                  <TrendingDown className="h-7 w-7" />
                ) : (
                  <Scale className="h-7 w-7" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge border-none font-extrabold text-xs px-3 py-1 ${
                      isProfit
                        ? 'bg-emerald-500 text-black'
                        : isLoss
                        ? 'bg-error text-white'
                        : 'bg-amber-500 text-black'
                    }`}
                  >
                    BUSINESS STATUS: {summary.status?.toUpperCase() || 'BREAK-EVEN'}
                  </span>
                  <span className="text-xs text-base-content/60 font-semibold">
                    ({summary.orderCount || 0} orders • {summary.totalUnitsSold || 0} units sold)
                  </span>
                </div>
                <p className="text-sm text-base-content/85 mt-1.5">
                  {isProfit
                    ? `After paying ${formatCurrency(summary.productCostCOGS)} for product costs and ${formatCurrency(summary.operatingExpenses)} in operating expenses, the business generated a net profit of ${formatCurrency(summary.netProfit)}.`
                    : isLoss
                    ? `Total costs (${formatCurrency(summary.totalCosts)}) exceed net revenue (${formatCurrency(summary.netRevenueExclTax)}), resulting in a net loss of ${formatCurrency(Math.abs(summary.netProfit || 0))}.`
                    : 'Net revenue currently equals total product and operating costs.'}
                </p>
              </div>
            </div>

            <div className="text-left md:text-right shrink-0">
              <p className="text-xs uppercase font-bold tracking-wider text-base-content/60">Net Profit / Loss</p>
              <p
                className={`text-3xl font-extrabold font-heading ${
                  isProfit ? 'text-emerald-400' : isLoss ? 'text-error' : 'text-amber-400'
                }`}
              >
                {summary.netProfit > 0 ? '+' : summary.netProfit < 0 ? '-' : ''}
                {formatCurrency(Math.abs(summary.netProfit || 0))}
              </p>
              <p className="text-xs font-semibold text-base-content/65">
                Net Margin: {(summary.netMarginPercent || 0).toFixed(1)}%
              </p>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            <div className="p-6 rounded-[26px] border border-base-300/40 bg-base-200/50 glass-card space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">Net Revenue (Excl. GST)</span>
                <IndianRupee className="h-5 w-5 text-primary" />
              </div>
              <p className="text-3xl font-extrabold font-heading text-base-content">
                {formatCurrency(summary.netRevenueExclTax)}
              </p>
              <p className="text-xs text-base-content/65">
                Gross: {formatCurrency(summary.grossProductSales)} • Disc: -{formatCurrency(summary.totalDiscounts)}
              </p>
            </div>

            <div className="p-6 rounded-[26px] border border-base-300/40 bg-base-200/50 glass-card space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Product Cost (COGS)</span>
                <Package className="h-5 w-5 text-amber-400" />
              </div>
              <p className="text-3xl font-extrabold font-heading text-base-content">
                {formatCurrency(summary.productCostCOGS)}
              </p>
              <p className="text-xs text-base-content/65">
                Gross Profit: {formatCurrency(summary.grossProfit)} ({(summary.grossMarginPercent || 0).toFixed(1)}%)
              </p>
            </div>

            <div className="p-6 rounded-[26px] border border-base-300/40 bg-base-200/50 glass-card space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-400">Operating Costs</span>
                <Receipt className="h-5 w-5 text-rose-400" />
              </div>
              <p className="text-3xl font-extrabold font-heading text-base-content">
                {formatCurrency(summary.operatingExpenses)}
              </p>
              <p className="text-xs text-base-content/65">
                {summary.expenseCount || 0} recorded expense entries
              </p>
            </div>

            <div
              className={`p-6 rounded-[26px] border glass-card space-y-2 ${
                isProfit
                  ? 'border-emerald-500/35 bg-emerald-500/5'
                  : isLoss
                  ? 'border-error/35 bg-error/5'
                  : 'border-amber-500/35 bg-amber-500/5'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isProfit ? 'text-emerald-400' : isLoss ? 'text-error' : 'text-amber-400'
                  }`}
                >
                  Total Costs Paid
                </span>
                <Wallet className="h-5 w-5 text-base-content/70" />
              </div>
              <p className="text-3xl font-extrabold font-heading text-base-content">
                {formatCurrency(summary.totalCosts)}
              </p>
              <p className="text-xs text-base-content/65">
                Pending Pipeline: {summary.pendingPipelineCount || 0} orders ({formatCurrency(summary.pendingPipelineRevenue)})
              </p>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap gap-2 bg-base-200/40 p-2 rounded-2xl border border-base-300/30 w-fit">
            {[
              { id: 'overview', label: 'P&L Statement & Chart' },
              { id: 'expenses', label: `Operating Costs (${expenses.length})` },
              { id: 'products', label: `Product Profitability (${productPerformance.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`btn btn-sm h-9 px-4 rounded-xl font-semibold ${
                  activeTab === tab.id ? 'btn-primary' : 'btn-ghost text-base-content/75'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Income / P&L Statement */}
              <div className="lg:col-span-5 p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-5">
                <h2 className="text-xl font-bold font-heading text-base-content">Profit &amp; Loss Statement</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-base-content/85">
                    <span>Gross Product Sales</span>
                    <span className="font-semibold">{formatCurrency(summary.grossProductSales)}</span>
                  </div>
                  <div className="flex justify-between text-amber-400">
                    <span>Less: Coupon Discounts</span>
                    <span className="font-semibold">-{formatCurrency(summary.totalDiscounts)}</span>
                  </div>
                  <div className="flex justify-between text-base-content/85">
                    <span>Plus: COD Handling Fees</span>
                    <span className="font-semibold">+{formatCurrency(summary.codFees)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base-content pt-2 border-t border-base-300/40">
                    <span>Net Business Revenue (Excl. GST)</span>
                    <span className="text-primary">{formatCurrency(summary.netRevenueExclTax)}</span>
                  </div>
                  <div className="flex justify-between text-rose-400">
                    <span>Less: Product Cost (COGS)</span>
                    <span className="font-semibold">-{formatCurrency(summary.productCostCOGS)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base-content pt-2 border-t border-base-300/40">
                    <span>Gross Profit ({(summary.grossMarginPercent || 0).toFixed(1)}%)</span>
                    <span>{formatCurrency(summary.grossProfit)}</span>
                  </div>
                  <div className="flex justify-between text-rose-400">
                    <span>Less: Operating Expenses</span>
                    <span className="font-semibold">-{formatCurrency(summary.operatingExpenses)}</span>
                  </div>
                  <div className="flex justify-between items-baseline font-extrabold text-lg pt-3 border-t-2 border-base-300/60 font-heading">
                    <span>Net {isLoss ? 'Loss' : 'Profit'}</span>
                    <span className={isProfit ? 'text-emerald-400' : isLoss ? 'text-error' : 'text-amber-400'}>
                      {summary.netProfit > 0 ? '+' : summary.netProfit < 0 ? '-' : ''}
                      {formatCurrency(Math.abs(summary.netProfit || 0))}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-base-100/70 border border-base-300/30 space-y-1.5 text-xs text-base-content/70">
                  <div className="flex justify-between">
                    <span>GST Collected (Pass-through Tax)</span>
                    <span className="font-semibold text-base-content">{formatCurrency(summary.taxCollected)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Collected From Customers</span>
                    <span className="font-semibold text-base-content">{formatCurrency(summary.totalCollected)}</span>
                  </div>
                </div>
              </div>

              {/* Monthly Trend Chart */}
              <div className="lg:col-span-7 p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold font-heading text-base-content">Revenue, Costs &amp; Profit Trend</h2>
                  <span className="badge badge-primary border-none font-bold text-xs">6 Months</span>
                </div>
                <div className="h-80 sm:h-96 w-full p-4 rounded-2xl bg-base-100 border border-base-300/30">
                  <Bar data={chartData} options={chartOptions} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Record Expense Form */}
              <form
                onSubmit={handleSaveExpense}
                className="lg:col-span-4 p-6 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold font-heading text-base-content flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-primary" />
                    {editingExpenseId ? 'Edit Business Cost' : 'Record Business Cost'}
                  </h2>
                  {editingExpenseId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpenseId(null);
                        setExpenseForm({ ...EMPTY_EXPENSE, expenseDate: toDateInput(new Date()) });
                      }}
                      className="btn btn-ghost btn-circle btn-xs"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="form-control space-y-1.5">
                  <label className="text-xs font-semibold text-base-content/80">Expense Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Greenhouse Rent, Packaging Boxes"
                    className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </div>

                <div className="form-control space-y-1.5">
                  <label className="text-xs font-semibold text-base-content/80">Cost Category</label>
                  <select
                    className="select select-bordered w-full rounded-xl glass-input text-sm h-11"
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm((prev) => ({ ...prev, category: e.target.value }))}
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="form-control space-y-1.5">
                    <label className="text-xs font-semibold text-base-content/80">Amount (₹)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="0.00"
                      className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
                      value={expenseForm.amount}
                      onChange={(e) => setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))}
                    />
                  </div>
                  <div className="form-control space-y-1.5">
                    <label className="text-xs font-semibold text-base-content/80">Date</label>
                    <input
                      type="date"
                      required
                      className="input input-bordered w-full rounded-xl glass-input text-sm h-11"
                      value={expenseForm.expenseDate}
                      onChange={(e) => setExpenseForm((prev) => ({ ...prev, expenseDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-control space-y-1.5">
                  <label className="text-xs font-semibold text-base-content/80">Notes (Optional)</label>
                  <textarea
                    placeholder="Vendor, invoice #, or details..."
                    className="textarea textarea-bordered w-full rounded-xl glass-input text-sm h-20"
                    value={expenseForm.notes}
                    onChange={(e) => setExpenseForm((prev) => ({ ...prev, notes: e.target.value }))}
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingExpense}
                  className="btn btn-primary w-full h-11 rounded-xl btn-premium text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  {savingExpense ? 'Saving...' : editingExpenseId ? 'Update Expense' : 'Add Expense'}
                </button>
              </form>

              {/* Expenses List + Breakdown */}
              <div className="lg:col-span-8 space-y-6">
                {expensesByCategory.length > 0 && (
                  <div className="p-5 rounded-[24px] border border-base-300/40 bg-base-200/50 glass-card space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-base-content/70">
                      Expenses by Category
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {expensesByCategory.map((item) => (
                        <div
                          key={item.category}
                          className="px-3.5 py-2 rounded-xl bg-base-100/80 border border-base-300/40 text-xs flex items-center gap-2"
                        >
                          <span className="font-semibold text-base-content/80">{item.category}:</span>
                          <span className="font-bold text-rose-400">{formatCurrency(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-6 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-lg font-bold font-heading text-base-content">Recorded Business Costs</h3>
                    <select
                      className="select select-bordered select-sm rounded-xl glass-input text-xs h-9"
                      value={expenseCategoryFilter}
                      onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                    >
                      <option value="All">All Categories</option>
                      {EXPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredExpenses.length === 0 ? (
                    <p className="text-center py-10 text-base-content/60 text-sm">
                      No operating expenses recorded for this period yet. Add nursery costs like rent, packaging, shipping, or staff wages on the left.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table w-full text-base-content">
                        <thead>
                          <tr className="border-b border-base-300/60 text-xs font-bold uppercase text-base-content/70">
                            <th>Date</th>
                            <th>Title</th>
                            <th>Category</th>
                            <th>Amount</th>
                            <th className="text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-base-300/30 text-sm">
                          {filteredExpenses.map((exp) => (
                            <tr key={exp._id} className="hover:bg-primary/5">
                              <td className="text-xs text-base-content/75 whitespace-nowrap">
                                {new Date(exp.expenseDate).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </td>
                              <td>
                                <p className="font-bold text-base-content font-heading">{exp.title}</p>
                                {exp.notes && <p className="text-xs text-base-content/60">{exp.notes}</p>}
                              </td>
                              <td>
                                <span className="badge bg-primary/10 text-primary border-none text-xs font-semibold">
                                  {exp.category}
                                </span>
                              </td>
                              <td className="font-bold text-rose-400 whitespace-nowrap">
                                {formatCurrency(exp.amount)}
                              </td>
                              <td className="text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleEditExpense(exp)}
                                  className="btn btn-ghost btn-circle btn-sm hover:bg-primary/10 hover:text-primary"
                                  aria-label={`Edit ${exp.title}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(exp._id)}
                                  className="btn btn-ghost btn-circle btn-sm hover:bg-error/10 hover:text-error"
                                  aria-label={`Delete ${exp.title}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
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
          )}

          {activeTab === 'products' && (
            <div className="p-6 rounded-[28px] border border-base-300/40 bg-base-200/50 glass-card space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold font-heading text-base-content">Product-wise Profit &amp; Loss</h2>
                  <p className="text-xs text-base-content/65">
                    Profit per plant = Net Sales (after allocated discounts) minus Product Cost (COGS).
                  </p>
                </div>
              </div>

              {productPerformance.length === 0 ? (
                <p className="text-center py-10 text-base-content/60 text-sm">
                  No product sales found in the selected period and order scope.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table w-full text-base-content">
                    <thead>
                      <tr className="border-b border-base-300/60 text-xs font-bold uppercase text-base-content/70">
                        <th>Plant</th>
                        <th>Units Sold</th>
                        <th>Selling / Cost</th>
                        <th>Net Sales</th>
                        <th>Total COGS</th>
                        <th>Product Profit</th>
                        <th>Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-300/30 text-sm">
                      {productPerformance.map((item) => {
                        const positive = item.profit >= 0;
                        return (
                          <tr key={item.plantId} className="hover:bg-primary/5">
                            <td>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-base-100 border border-base-300/30 overflow-hidden shrink-0">
                                  <img
                                    src={item.image || PLANT_FALLBACK_IMAGE}
                                    alt={item.name}
                                    onError={(e) => {
                                      e.currentTarget.src = PLANT_FALLBACK_IMAGE;
                                    }}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div>
                                  <p className="font-bold font-heading text-base-content">{item.name}</p>
                                  <p className="text-xs text-base-content/60">{item.category}</p>
                                </div>
                              </div>
                            </td>
                            <td className="font-bold">{item.unitsSold}</td>
                            <td className="text-xs text-base-content/80">
                              ₹{Number(item.currentSellingPrice || 0).toFixed(2)} / ₹
                              {Number(item.currentCostPrice || 0).toFixed(2)}
                            </td>
                            <td className="font-semibold">{formatCurrency(item.netSales)}</td>
                            <td className="font-semibold text-amber-400">{formatCurrency(item.cogs)}</td>
                            <td className={`font-bold ${positive ? 'text-emerald-400' : 'text-error'}`}>
                              {positive ? '+' : '-'}
                              {formatCurrency(Math.abs(item.profit))}
                            </td>
                            <td>
                              <span
                                className={`badge border-none font-bold text-xs ${
                                  positive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-error/15 text-error'
                                }`}
                              >
                                {item.marginPercent.toFixed(1)}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ProfitAndCosts;
