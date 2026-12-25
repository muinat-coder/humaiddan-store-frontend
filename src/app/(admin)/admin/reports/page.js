"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Download,
  Mail,
  PieChart as PieChartIcon,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend, categoryMix as mockMix } from "@/mocks/dashboard";
import { normalizeOrderStatus } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

const CATEGORY_COLORS = [
  "#0D1A3D", // Midnight navy
  "#C9A24B", // Burnished gold
  "#0F766E", // Deep teal
  "#3B5BA9", // Slate blue
  "#B45309", // Warm amber
  "#BE123C", // Muted rose
  "#6366F1", // Indigo
  "#475569", // Cool slate
];

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload || {};
  return (
    <div className="min-w-[170px] overflow-hidden rounded-xl border border-[#DCE3EE] bg-white shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)]">
      <div className="bg-[#0D1A3D] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EAD08B]">
        {label}
      </div>
      <div className="space-y-1.5 px-3.5 py-2.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#64748B]">Revenue</span>
          <span className="font-display font-semibold text-[#0D1A3D]">
            {formatNaira(point.revenue || 0)}
          </span>
        </div>
        {point.orders !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#64748B]">Orders</span>
            <span className="font-semibold text-[#0D1A3D]">{point.orders}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload || {};
  return (
    <div className="rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 text-xs shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)] tabular-nums">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color || "#0D1A3D" }}
        />
        <span className="font-semibold text-[#0D1A3D]">{item.name}</span>
      </div>
      <p className="mt-1 font-display text-sm font-semibold text-[#0D1A3D]">
        {formatNaira(item.revenue || 0)}{" "}
        <span className="font-sans text-xs font-medium text-[#64748B]">
          ({item.share || 0}%)
        </span>
      </p>
    </div>
  );
}

export default function AdminReportsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(liveApi);
  const [chartType, setChartType] = useState("area");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const [sumRes, ordersRes, prodRes] = await Promise.all([
          adminApi.getDashboardSummary(token),
          adminApi.getOrders(token, { limit: 100 }),
          adminApi.getProductsAdmin(token),
        ]);
        if (!active) return;
        setSummary(sumRes?.data || null);
        setOrders(ordersRes?.data || []);
        setProducts(prodRes?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load reports.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const { trendData, mixData, totalRevenue, activeOrdersCount, avgOrderValue, categoryTotal } =
    useMemo(() => {
      if (!liveApi) {
        const mockMixWithColor = mockMix.map((c, idx) => ({
          ...c,
          color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
        }));
        const totalCat = mockMixWithColor.reduce((s, c) => s + (c.revenue || 0), 0);
        return {
          trendData: mockTrend.map((d) => ({
            month: d.month,
            revenue: d.wholesale + d.retail,
            orders: undefined,
          })),
          mixData: mockMixWithColor,
          totalRevenue: totalCat,
          activeOrdersCount: mockMix.length * 4,
          avgOrderValue: totalCat > 0 ? Math.round(totalCat / (mockMix.length * 4)) : 0,
          categoryTotal: totalCat,
        };
      }

      const activeOrders = orders.filter((o) => o.status !== "Cancelled");
      const revenue = activeOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
      const aov = activeOrders.length > 0 ? Math.round(revenue / activeOrders.length) : 0;

      // Chronological month buckets.
      const monthBuckets = new Map();
      for (const o of activeOrders) {
        const d = o.createdAt ? new Date(o.createdAt) : new Date();
        const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-NG", { month: "short", year: "2-digit" });
        const prev = monthBuckets.get(sortKey) || { sortKey, month: label, revenue: 0, orders: 0 };
        prev.revenue += Number(o.total) || 0;
        prev.orders += 1;
        monthBuckets.set(sortKey, prev);
      }
      const trend = Array.from(monthBuckets.values()).sort((a, b) =>
        a.sortKey.localeCompare(b.sortKey)
      );

      // Map SKU/slug/id to category name for revenue mix.
      const prodCategory = new Map();
      for (const p of products) {
        if (p.sku) prodCategory.set(p.sku, p.categoryName);
        if (p.slug) prodCategory.set(p.slug, p.categoryName);
        if (p.id) prodCategory.set(p.id, p.categoryName);
        if (p._id) prodCategory.set(p._id, p.categoryName);
      }

      const catTotals = new Map();
      let lineTotalSum = 0;
      for (const o of activeOrders) {
        for (const item of o.items || []) {
          const cat =
            prodCategory.get(item.productId) ||
            prodCategory.get(item.slug) ||
            prodCategory.get(item.sku) ||
            "Other";
          const val = Number(item.lineTotal ?? item.unitPrice * (item.quantity || 1)) || 0;
          catTotals.set(cat, (catTotals.get(cat) || 0) + val);
          lineTotalSum += val;
        }
      }

      const mix = Array.from(catTotals.entries())
        .map(([name, rev]) => ({
          name,
          revenue: rev,
          share: lineTotalSum > 0 ? Math.round((rev / lineTotalSum) * 100) : 0,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .map((item, idx) => ({
          ...item,
          color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
        }));

      return {
        trendData: trend,
        mixData: mix,
        totalRevenue: revenue,
        activeOrdersCount: activeOrders.length,
        avgOrderValue: aov,
        categoryTotal: lineTotalSum,
      };
    }, [liveApi, orders, products]);

  function handleExportCsv() {
    const header = [
      "Order Ref",
      "Date",
      "Customer",
      "Delivery",
      "Payment Status",
      "Fulfillment Status",
      "Total (NGN)",
    ];
    const rows = orders.map((o) => [
      o.orderRef || o.id,
      o.createdAt ? new Date(o.createdAt).toISOString().slice(0, 10) : "",
      `"${String(o.customer?.name || "").replace(/"/g, '""')}"`,
      o.deliveryMethod || "",
      o.paymentStatus || "",
      normalizeOrderStatus(o.status),
      o.total || 0,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `humaiddan-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Orders CSV exported");
  }

  const kpis = [
    {
      label: "Verified Revenue",
      value: formatNaira(summary?.totalRevenue ?? totalRevenue),
      sub: summary ? `${summary.paidOrders || 0} confirmed payments` : "Across all orders",
      icon: Wallet,
      iconWrap: "bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]",
    },
    {
      label: "Active Orders",
      value: activeOrdersCount,
      sub: "Excluding cancelled",
      icon: ShoppingBag,
      iconWrap: "bg-[#EEF2FB] text-[#22417E] ring-1 ring-inset ring-[#D8E2F5]",
    },
    {
      label: "Avg Order Value",
      value: formatNaira(avgOrderValue),
      sub: "Per active order",
      icon: TrendingUp,
      iconWrap: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
    },
    {
      label: "Newsletter Reach",
      value: summary?.newsletterCount ?? 0,
      sub: "Active subscribers",
      icon: Mail,
      iconWrap: "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/15",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & Analytics"
        description="Live revenue trends, average order value, and category breakdown from real orders."
        actions={
          <Button
            size="sm"
            variant="outlineWhite"
            shape="pill"
            onClick={handleExportCsv}
            className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
          >
            <Download className="size-3.5" />
            <span>Export CSV</span>
          </Button>
        }
      />

      {/* Colorful Elevated KPI Cards (matching buyer dashboard) */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, iconWrap }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[12.5px] font-medium text-[#5B6C84]">
                {label}
              </span>
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconWrap}`}
              >
                <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
              {value}
            </p>
            <p className="mt-2.5 text-xs text-[#64748B]">{sub}</p>
          </div>
        ))}
      </div>

      {/* Upgraded Revenue Trend Graph */}
      <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDF1F7] bg-[#F7F9FC] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
              <BarChart3 className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                Order revenue trend
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Monthly total across all non-cancelled orders
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Chart view"
            className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-white p-1"
          >
            {[
              { id: "area", label: "Area" },
              { id: "bar", label: "Bar" },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={chartType === mode.id}
                onClick={() => setChartType(mode.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  chartType === mode.id
                    ? "bg-[#0D1A3D] text-white"
                    : "text-[#5B6C84] hover:text-[#0D1A3D]"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <p className="py-16 text-center text-sm text-[#64748B]">Loading chart…</p>
          ) : trendData.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#64748B]">
              No orders yet to graph.
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "area" ? (
                  <AreaChart
                    data={trendData}
                    margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="revenueAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0D1A3D" stopOpacity={0.22} />
                        <stop offset="55%" stopColor="#3B5BA9" stopOpacity={0.08} />
                        <stop offset="95%" stopColor="#C9A24B" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 4"
                      vertical={false}
                      stroke="#E5EBF3"
                    />
                    <XAxis
                      dataKey="month"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748B" }}
                    />
                    <YAxis
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748B" }}
                      tickFormatter={(v) =>
                        v >= 1000000
                          ? `₦${(v / 1000000).toFixed(1)}m`
                          : `₦${Math.round(v / 1000)}k`
                      }
                    />
                    <Tooltip content={<RevenueTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0D1A3D"
                      strokeWidth={2.5}
                      fill="url(#revenueAreaFill)"
                      dot={{ r: 4, fill: "#FFFFFF", stroke: "#C9A24B", strokeWidth: 2.5 }}
                      activeDot={{ r: 6, fill: "#C9A24B", stroke: "#0D1A3D", strokeWidth: 2 }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={trendData}
                    margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 4"
                      vertical={false}
                      stroke="#E5EBF3"
                    />
                    <XAxis
                      dataKey="month"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748B" }}
                    />
                    <YAxis
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#64748B" }}
                      tickFormatter={(v) =>
                        v >= 1000000
                          ? `₦${(v / 1000000).toFixed(1)}m`
                          : `₦${Math.round(v / 1000)}k`
                      }
                    />
                    <Tooltip
                      content={<RevenueTooltip />}
                      cursor={{ fill: "#F4F7FC" }}
                    />
                    <Bar
                      dataKey="revenue"
                      radius={[8, 8, 2, 2]}
                      maxBarSize={48}
                    >
                      {trendData.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={idx === trendData.length - 1 ? "#C9A24B" : "#0D1A3D"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Revenue by Category: Donut Visual + Ranked Breakdown */}
      <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F7] bg-[#F7F9FC] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7218] ring-1 ring-[#E9D5A1]">
              <PieChartIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                Revenue by category
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Share of product revenue across your active catalog
              </p>
            </div>
          </div>
          {mixData.length > 0 && (
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0D1A3D] ring-1 ring-[#DCE3EE] tabular-nums">
              {mixData.length} {mixData.length === 1 ? "category" : "categories"}
            </span>
          )}
        </div>

        {loading ? (
          <p className="px-6 py-12 text-center text-sm text-[#64748B]">
            Loading category breakdown…
          </p>
        ) : mixData.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-[#64748B]">
            No category revenue recorded yet.
          </p>
        ) : (
          <div className="grid items-center gap-6 p-5 sm:p-6 lg:grid-cols-12">
            {/* Donut Chart */}
            <div className="relative flex h-[260px] items-center justify-center lg:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mixData}
                    dataKey="revenue"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={104}
                    paddingAngle={2.5}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {mixData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CategoryTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                  Total
                </span>
                <span className="mt-0.5 font-display text-lg font-semibold text-[#0D1A3D] tabular-nums">
                  {categoryTotal >= 1000000
                    ? `₦${(categoryTotal / 1000000).toFixed(2)}m`
                    : formatNaira(categoryTotal)}
                </span>
              </div>
            </div>

            {/* Ranked Color-Coded Breakdown */}
            <div className="overflow-hidden rounded-xl border border-[#EDF1F7] lg:col-span-7">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] sm:grid-cols-[minmax(0,1.3fr)_minmax(120px,1fr)_auto]">
                <span>Category</span>
                <span className="hidden sm:block">Share</span>
                <span className="text-right">Revenue</span>
              </div>
              <ul className="divide-y divide-[#EDF1F7]">
                {mixData.map((c) => (
                  <li
                    key={c.name}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 bg-white px-4 py-3.5 transition-colors hover:bg-[#F7FAFE] sm:grid-cols-[minmax(0,1.3fr)_minmax(120px,1fr)_auto]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full ring-2 ring-white shadow-xs"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                        {c.name}
                      </span>
                    </div>

                    <div className="hidden items-center gap-2.5 sm:flex">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EEF1F7]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(4, c.share)}%`,
                            backgroundColor: c.color,
                          }}
                        />
                      </div>
                      <span className="w-9 text-right text-xs font-semibold text-[#475569] tabular-nums">
                        {c.share}%
                      </span>
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                        {formatNaira(c.revenue)}
                      </p>
                      <p className="text-[11px] font-medium text-[#64748B] sm:hidden">
                        {c.share}% share
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
