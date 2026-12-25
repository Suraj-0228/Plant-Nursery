import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const SalesChart = ({ orders = [] }) => {
  const chartData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
        deliveredRevenue: 0,
        pipelineRevenue: 0,
      });
    }

    const monthMap = new Map(months.map((m) => [m.key, m]));

    orders.forEach((order) => {
      if (order.orderStatus === 'Cancelled') return;
      const d = new Date(order.orderDate || order.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = monthMap.get(key);
      if (!bucket) return;

      const amount = order.totalAmount || 0;
      bucket.pipelineRevenue += amount;
      if (order.orderStatus === 'Delivered') {
        bucket.deliveredRevenue += amount;
      }
    });

    return {
      labels: months.map((m) => m.label),
      datasets: [
        {
          label: 'Total Order Value (₹)',
          data: months.map((m) => Number(m.pipelineRevenue.toFixed(2))),
          backgroundColor: 'rgba(16, 185, 129, 0.75)',
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: 8,
        },
        {
          label: 'Realized Revenue (Delivered ₹)',
          data: months.map((m) => Number(m.deliveredRevenue.toFixed(2))),
          backgroundColor: 'rgba(212, 175, 55, 0.85)',
          borderColor: '#d4af37',
          borderWidth: 1,
          borderRadius: 8,
        },
      ],
    };
  }, [orders]);

  const options = {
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
        text: '6-Month Revenue & Order Pipeline (INR)',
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
        beginAtZero: true,
        ticks: {
          color: '#9ca3af',
          callback: (val) => `₹${val}`,
        },
        grid: { color: 'rgba(255, 255, 255, 0.06)' },
      },
    },
  };

  return <Bar data={chartData} options={options} />;
};

export default SalesChart;
