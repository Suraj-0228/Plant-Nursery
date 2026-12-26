const round2 = (value) => Number((Number(value) || 0).toFixed(2));

const parseRangeDate = (value, isEnd = false) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    if (isEnd) {
      d.setHours(23, 59, 59, 999);
    } else {
      d.setHours(0, 0, 0, 0);
    }
  }
  return d;
};

const isWithinRange = (dateVal, start, end) => {
  if (!start && !end) return true;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return false;
  if (start && d < start) return false;
  if (end && d > end) return false;
  return true;
};

const getEffectiveUnitCost = (item) => {
  if (item.costPrice !== undefined && item.costPrice !== null && Number(item.costPrice) > 0) {
    return Number(item.costPrice);
  }
  if (item.plant && typeof item.plant === 'object' && Number(item.plant.costPrice) > 0) {
    return Number(item.plant.costPrice);
  }
  return 0;
};

/**
 * Computes Profit & Loss metrics across orders, expenses, and plant catalog.
 * Excludes GST from net business revenue (GST is tracked separately as taxCollected).
 */
const calculateProfitAndLoss = ({
  orders = [],
  expenses = [],
  plants = [],
  startDate = null,
  endDate = null,
  scope = 'delivered',
  now = new Date(),
} = {}) => {
  const start = parseRangeDate(startDate, false);
  const end = parseRangeDate(endDate, true);
  const useActiveScope = scope === 'active';

  const ordersInRange = orders.filter((o) => isWithinRange(o.orderDate || o.createdAt, start, end));
  const expensesInRange = expenses.filter((e) => isWithinRange(e.expenseDate || e.createdAt, start, end));

  const includedOrders = ordersInRange.filter((o) => {
    if (o.orderStatus === 'Cancelled') return false;
    return useActiveScope ? true : o.orderStatus === 'Delivered';
  });

  const pipelineOrders = ordersInRange.filter(
    (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Delivered'
  );

  let grossProductSales = 0;
  let totalDiscounts = 0;
  let codFees = 0;
  let taxCollected = 0;
  let totalCollected = 0;
  let productCostCOGS = 0;
  let totalUnitsSold = 0;

  const productMap = new Map();

  for (const order of includedOrders) {
    const items = Array.isArray(order.items) ? order.items : [];
    const orderGrossFromItems = items.reduce(
      (sum, it) => sum + Number(it.price ?? it.plant?.price ?? 0) * Number(it.quantity || 0),
      0
    );
    const orderGross = orderGrossFromItems > 0 ? orderGrossFromItems : Number(order.subtotal || 0);
    const orderDiscount = Number(order.discountAmount || 0);
    const orderNetProductSales = Math.max(0, orderGross - orderDiscount);
    const orderCodFee = Number(order.codFee || 0);
    const orderTax = Number(order.taxAmount || 0);
    const orderTotal = Number(order.totalAmount || orderNetProductSales + orderTax + orderCodFee);

    grossProductSales += orderGross;
    totalDiscounts += orderDiscount;
    codFees += orderCodFee;
    taxCollected += orderTax;
    totalCollected += orderTotal;

    for (const item of items) {
      const qty = Number(item.quantity || 0);
      if (qty <= 0) continue;

      const plantObj = item.plant && typeof item.plant === 'object' ? item.plant : null;
      const plantId = plantObj?._id ? String(plantObj._id) : item.plant ? String(item.plant) : `name:${item.name || 'unknown'}`;
      const plantName = item.name || plantObj?.name || 'Retired Plant';
      const unitPrice = Number(item.price ?? plantObj?.price ?? 0);
      const unitCost = getEffectiveUnitCost(item);

      const itemGross = unitPrice * qty;
      const itemCogs = unitCost * qty;
      const allocatedDiscount = orderGross > 0 ? orderDiscount * (itemGross / orderGross) : 0;
      const itemNetSales = Math.max(0, itemGross - allocatedDiscount);

      productCostCOGS += itemCogs;
      totalUnitsSold += qty;

      const existing = productMap.get(plantId) || {
        plantId,
        name: plantName,
        category: item.category || plantObj?.category || 'Uncategorized',
        image: item.image || plantObj?.image || '',
        currentSellingPrice: Number(plantObj?.price ?? unitPrice),
        currentCostPrice: Number(plantObj?.costPrice ?? unitCost),
        unitsSold: 0,
        grossSales: 0,
        netSales: 0,
        cogs: 0,
        profit: 0,
      };

      existing.unitsSold += qty;
      existing.grossSales += itemGross;
      existing.netSales += itemNetSales;
      existing.cogs += itemCogs;
      existing.profit = existing.netSales - existing.cogs;
      productMap.set(plantId, existing);
    }
  }

  let operatingExpenses = 0;
  const expenseCategoryMap = new Map();

  for (const exp of expensesInRange) {
    const amount = Number(exp.amount || 0);
    operatingExpenses += amount;
    const cat = exp.category || 'Other';
    const current = expenseCategoryMap.get(cat) || { category: cat, amount: 0, count: 0 };
    current.amount += amount;
    current.count += 1;
    expenseCategoryMap.set(cat, current);
  }

  const netProductSales = Math.max(0, grossProductSales - totalDiscounts);
  const netRevenueExclTax = netProductSales + codFees;
  const grossProfit = netRevenueExclTax - productCostCOGS;
  const totalCosts = productCostCOGS + operatingExpenses;
  const netProfit = grossProfit - operatingExpenses;

  const grossMarginPercent = netRevenueExclTax > 0 ? (grossProfit / netRevenueExclTax) * 100 : 0;
  const netMarginPercent = netRevenueExclTax > 0 ? (netProfit / netRevenueExclTax) * 100 : 0;
  const status = netProfit > 0.005 ? 'Profit' : netProfit < -0.005 ? 'Loss' : 'Break-Even';

  const pipelineRevenue = pipelineOrders.reduce((sum, o) => {
    const sub = Number(o.subtotal || 0);
    const disc = Number(o.discountAmount || 0);
    const cod = Number(o.codFee || 0);
    return sum + Math.max(0, sub - disc) + cod;
  }, 0);

  // Build 6-month trend ending at `end` or `now`
  const anchor = end || new Date(now);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      netRevenue: 0,
      cogs: 0,
      operatingExpenses: 0,
      totalCosts: 0,
      grossProfit: 0,
      netProfit: 0,
    });
  }
  const monthMap = new Map(months.map((m) => [m.key, m]));

  for (const order of includedOrders) {
    const d = new Date(order.orderDate || order.createdAt);
    const bucket = monthMap.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (!bucket) continue;
    const items = Array.isArray(order.items) ? order.items : [];
    const orderGrossFromItems = items.reduce(
      (sum, it) => sum + Number(it.price ?? it.plant?.price ?? 0) * Number(it.quantity || 0),
      0
    );
    const orderGross = orderGrossFromItems > 0 ? orderGrossFromItems : Number(order.subtotal || 0);
    const orderNet = Math.max(0, orderGross - Number(order.discountAmount || 0)) + Number(order.codFee || 0);
    const orderCogs = items.reduce((sum, it) => sum + getEffectiveUnitCost(it) * Number(it.quantity || 0), 0);

    bucket.netRevenue += orderNet;
    bucket.cogs += orderCogs;
  }

  for (const exp of expensesInRange) {
    const d = new Date(exp.expenseDate || exp.createdAt);
    const bucket = monthMap.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (!bucket) continue;
    bucket.operatingExpenses += Number(exp.amount || 0);
  }

  const monthlyTrend = months.map((m) => {
    const totalMonthCosts = m.cogs + m.operatingExpenses;
    const gross = m.netRevenue - m.cogs;
    const net = gross - m.operatingExpenses;
    return {
      key: m.key,
      label: m.label,
      netRevenue: round2(m.netRevenue),
      cogs: round2(m.cogs),
      operatingExpenses: round2(m.operatingExpenses),
      totalCosts: round2(totalMonthCosts),
      grossProfit: round2(gross),
      netProfit: round2(net),
    };
  });

  const productPerformance = Array.from(productMap.values())
    .map((p) => ({
      ...p,
      grossSales: round2(p.grossSales),
      netSales: round2(p.netSales),
      cogs: round2(p.cogs),
      profit: round2(p.profit),
      marginPercent: p.netSales > 0 ? round2((p.profit / p.netSales) * 100) : 0,
    }))
    .sort((a, b) => b.profit - a.profit);

  const expensesByCategory = Array.from(expenseCategoryMap.values())
    .map((c) => ({ ...c, amount: round2(c.amount) }))
    .sort((a, b) => b.amount - a.amount);

  const missingCostPlants = plants
    .filter((p) => !p.costPrice || Number(p.costPrice) <= 0)
    .map((p) => ({ _id: p._id, name: p.name, price: p.price }));

  const lossMakingCatalogPlants = plants
    .filter((p) => Number(p.costPrice || 0) > 0 && Number(p.price || 0) <= Number(p.costPrice || 0))
    .map((p) => ({ _id: p._id, name: p.name, price: p.price, costPrice: p.costPrice }));

  return {
    scope: useActiveScope ? 'active' : 'delivered',
    summary: {
      status,
      orderCount: includedOrders.length,
      totalUnitsSold,
      grossProductSales: round2(grossProductSales),
      totalDiscounts: round2(totalDiscounts),
      netProductSales: round2(netProductSales),
      codFees: round2(codFees),
      netRevenueExclTax: round2(netRevenueExclTax),
      taxCollected: round2(taxCollected),
      totalCollected: round2(totalCollected),
      productCostCOGS: round2(productCostCOGS),
      grossProfit: round2(grossProfit),
      grossMarginPercent: round2(grossMarginPercent),
      operatingExpenses: round2(operatingExpenses),
      expenseCount: expensesInRange.length,
      totalCosts: round2(totalCosts),
      netProfit: round2(netProfit),
      netMarginPercent: round2(netMarginPercent),
      pendingPipelineCount: pipelineOrders.length,
      pendingPipelineRevenue: round2(pipelineRevenue),
    },
    expensesByCategory,
    productPerformance,
    monthlyTrend,
    catalogAlerts: {
      totalPlants: plants.length,
      missingCostCount: missingCostPlants.length,
      missingCostPlants: missingCostPlants.slice(0, 10),
      lossMakingCatalogCount: lossMakingCatalogPlants.length,
      lossMakingCatalogPlants: lossMakingCatalogPlants.slice(0, 10),
    },
  };
};

module.exports = {
  calculateProfitAndLoss,
  getEffectiveUnitCost,
};
