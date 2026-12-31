"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  BarChart3,
  CalendarRange,
  Download,
  PieChart as PieChartIcon,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend, categoryMix as mockMix } from "@/mocks/dashboard";
import { normalizeOrderStatus } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";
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

const PERIOD_OPTIONS = [
  { id: "month", label: "This Month" },
  { id: "3months", label: "3 Months" },
  { id: "all", label: "All Time" },
  { id: "custom", label: "Custom" },
];

function toDateInputValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDate(str, endOfDay = false) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split("-").map(Number);
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

function formatShortRangeDate(str) {
  const d = parseLocalDate(str);
  if (!d || Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function getPeriodBounds(period, customFrom, customTo) {
  const now = new Date();
  if (period === "month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999),
    };
  }
  if (period === "3months") {
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0),
      end: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999),
    };
  }
  if (period === "custom") {
    const start = parseLocalDate(customFrom, false);
    const end = parseLocalDate(customTo, true);
    if (start && end && start > end) {
      return { start: null, end: null, invalid: true };
    }
    return { start, end, invalid: false };
  }
  return { start: null, end: null };
}

const ReportsTrendChart = dynamic(
  () => import("@/components/admin/ReportsCharts").then((m) => m.ReportsTrendChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse rounded-xl bg-[#F4F6FA]" />
    ),
  }
);

const ReportsCategoryDonut = dynamic(
  () => import("@/components/admin/ReportsCharts").then((m) => m.ReportsCategoryDonut),
  {
    ssr: false,
    loading: () => (
      <div className="size-[208px] animate-pulse rounded-full bg-[#F4F6FA]" />
    ),
  }
);

const AdminTrendChart = dynamic(
  () => import("@/components/admin/AdminTrendChart"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse rounded-xl bg-[#F4F6FA]" />
    ),
  }
);

export default function AdminReportsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [valuation, setValuation] = useState(null);
  const [loading, setLoading] = useState(liveApi);
  const [period, setPeriod] = useState("month"); // "month" | "3months" | "all" | "custom"
  const [customFrom, setCustomFrom] = useState(() => {
    const now = new Date();
    return toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [customTo, setCustomTo] = useState(() => toDateInputValue(new Date()));
  const [chartType, setChartType] = useState("area");

  const todayStr = useMemo(() => toDateInputValue(new Date()), []);
  const customInvalid =
    period === "custom" && Boolean(customFrom && customTo && customFrom > customTo);
  const customDays = useMemo(() => {
    if (period !== "custom" || customInvalid) return 0;
    const s = parseLocalDate(customFrom, false);
    const e = parseLocalDate(customTo, false);
    if (!s || !e) return 0;
    return Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
  }, [period, customFrom, customTo, customInvalid]);

  function applyCustomPreset(presetId) {
    const now = new Date();
    let start;
    let end = now;
    if (presetId === "7d") {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    } else if (presetId === "30d") {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    } else if (presetId === "lastMonth") {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
    } else {
      start = new Date(now.getFullYear(), 0, 1);
    }
    setCustomFrom(toDateInputValue(start));
    setCustomTo(toDateInputValue(end));
  }

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const [sumRes, ordersRes, prodRes, valRes] = await Promise.all([
          adminApi.getDashboardSummary(token),
          adminApi.getOrders(token, { limit: 100 }),
          adminApi.getProductsAdmin(token),
          adminApi.getInventoryValuation(token).catch(() => null),
        ]);
        if (!active) return;
        setSummary(sumRes?.data || null);
        setOrders(ordersRes?.data || []);
        setProducts(prodRes?.data || []);
        if (valRes?.data) setValuation(valRes.data);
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

  const {
    trendData,
    mixData,
    totalRevenue,
    paidRevenue,
    paidOrdersCount,
    activeOrdersCount,
    avgOrderValue,
    categoryTotal,
    scopedOrders,
    wholesaleTotal,
    retailTotal,
    isDailyBuckets,
  } = useMemo(() => {
      if (!liveApi) {
        const mockMixWithColor = mockMix.map((c, idx) => ({
          ...c,
          color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
        }));
        const totalCat = mockMixWithColor.reduce((s, c) => s + (c.revenue || 0), 0);
        const sliceCount =
          period === "month"
            ? 1
            : period === "3months"
              ? 3
              : period === "custom"
                ? Math.min(mockTrend.length, Math.max(1, Math.ceil((customDays || 30) / 30)))
                : mockTrend.length;
        const sliced = mockTrend.slice(-sliceCount).map((d) => ({
          month: d.month,
          wholesale: d.wholesale,
          retail: d.retail,
          revenue: d.wholesale + d.retail,
          orders: undefined,
        }));
        const wSum = sliced.reduce((s, d) => s + d.wholesale, 0);
        const rSum = sliced.reduce((s, d) => s + d.retail, 0);
        const revSum = wSum + rSum;
        return {
          trendData: sliced,
          mixData: mockMixWithColor,
          totalRevenue: revSum,
          paidRevenue: revSum,
          paidOrdersCount: mockMix.length * 2,
          activeOrdersCount: mockMix.length * 4,
          avgOrderValue: revSum > 0 ? Math.round(revSum / Math.max(1, mockMix.length * 4)) : 0,
          categoryTotal: totalCat,
          scopedOrders: [],
          wholesaleTotal: wSum,
          retailTotal: rSum,
          isDailyBuckets: false,
        };
      }

      const bounds = getPeriodBounds(period, customFrom, customTo);
      const inPeriod = bounds.invalid
        ? []
        : bounds.start || bounds.end
          ? orders.filter((o) => {
              if (!o.createdAt) return false;
              const dt = new Date(o.createdAt);
              if (Number.isNaN(dt.getTime())) return false;
              if (bounds.start && dt < bounds.start) return false;
              if (bounds.end && dt > bounds.end) return false;
              return true;
            })
          : orders;

      const activeOrders = inPeriod.filter((o) => o.status !== "Cancelled");
      const paidOrders = activeOrders.filter((o) =>
        ["paid", "verified", "confirmed"].includes(String(o.paymentStatus || "").toLowerCase())
      );
      const revenue = activeOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
      const confirmedRev = paidOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
      const aov = activeOrders.length > 0 ? Math.round(revenue / activeOrders.length) : 0;

      let wTotal = 0;
      let rTotal = 0;
      for (const o of activeOrders) {
        if (["wholesale", "premium_wholesale"].includes(o.buyerRole)) {
          wTotal += Number(o.total) || 0;
        } else {
          rTotal += Number(o.total) || 0;
        }
      }

      const useDaily =
        period === "month" ||
        (period === "custom" && Boolean(bounds.start && bounds.end) && customDays > 0 && customDays <= 62);

      let trend = [];
      if (useDaily) {
        const rangeStart =
          period === "month"
            ? new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            : new Date(bounds.start.getFullYear(), bounds.start.getMonth(), bounds.start.getDate());
        const rangeEnd =
          period === "month"
            ? new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
            : new Date(bounds.end.getFullYear(), bounds.end.getMonth(), bounds.end.getDate());
        const dayMap = new Map();
        const cursor = new Date(rangeStart);
        while (cursor <= rangeEnd) {
          const key = toDateInputValue(cursor);
          dayMap.set(key, {
            sortKey: key,
            month: cursor.toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
            wholesale: 0,
            retail: 0,
            revenue: 0,
            orders: 0,
          });
          cursor.setDate(cursor.getDate() + 1);
        }
        for (const o of activeOrders) {
          const d = o.createdAt ? new Date(o.createdAt) : null;
          if (!d || Number.isNaN(d.getTime())) continue;
          const key = toDateInputValue(d);
          const bucket = dayMap.get(key);
          if (!bucket) continue;
          const amt = Number(o.total) || 0;
          if (["wholesale", "premium_wholesale"].includes(o.buyerRole)) {
            bucket.wholesale += amt;
          } else {
            bucket.retail += amt;
          }
          bucket.revenue += amt;
          bucket.orders += 1;
        }
        trend = Array.from(dayMap.values());
      } else {
        const monthBuckets = new Map();
        if (period === "3months") {
          const now = new Date();
          for (let offset = 2; offset >= 0; offset -= 1) {
            const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            monthBuckets.set(sortKey, {
              sortKey,
              month: d.toLocaleDateString("en-NG", { month: "short", year: "2-digit" }),
              wholesale: 0,
              retail: 0,
              revenue: 0,
              orders: 0,
            });
          }
        } else if (period === "custom" && bounds.start && bounds.end && !bounds.invalid) {
          const cursor = new Date(bounds.start.getFullYear(), bounds.start.getMonth(), 1);
          const lastMonth = new Date(bounds.end.getFullYear(), bounds.end.getMonth(), 1);
          while (cursor <= lastMonth) {
            const sortKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
            monthBuckets.set(sortKey, {
              sortKey,
              month: cursor.toLocaleDateString("en-NG", { month: "short", year: "2-digit" }),
              wholesale: 0,
              retail: 0,
              revenue: 0,
              orders: 0,
            });
            cursor.setMonth(cursor.getMonth() + 1);
          }
        }
        for (const o of activeOrders) {
          const d = o.createdAt ? new Date(o.createdAt) : new Date();
          if (Number.isNaN(d.getTime())) continue;
          const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          const label = d.toLocaleDateString("en-NG", { month: "short", year: "2-digit" });
          const prev = monthBuckets.get(sortKey) || {
            sortKey,
            month: label,
            wholesale: 0,
            retail: 0,
            revenue: 0,
            orders: 0,
          };
          const amt = Number(o.total) || 0;
          if (["wholesale", "premium_wholesale"].includes(o.buyerRole)) {
            prev.wholesale += amt;
          } else {
            prev.retail += amt;
          }
          prev.revenue += amt;
          prev.orders += 1;
          monthBuckets.set(sortKey, prev);
        }
        trend = Array.from(monthBuckets.values()).sort((a, b) =>
          a.sortKey.localeCompare(b.sortKey)
        );
      }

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
        paidRevenue: confirmedRev,
        paidOrdersCount: paidOrders.length,
        activeOrdersCount: activeOrders.length,
        avgOrderValue: aov,
        categoryTotal: lineTotalSum,
        scopedOrders: inPeriod,
        wholesaleTotal: wTotal,
        retailTotal: rTotal,
        isDailyBuckets: useDaily,
      };
    }, [liveApi, orders, products, period, customFrom, customTo, customDays]);

  const periodLabel =
    period === "month"
      ? "This Month"
      : period === "3months"
        ? "Last 3 Months"
        : period === "custom"
          ? customFrom && customTo
            ? `${formatShortRangeDate(customFrom)} – ${formatShortRangeDate(customTo)}`
            : customFrom
              ? `From ${formatShortRangeDate(customFrom)}`
              : customTo
                ? `Up to ${formatShortRangeDate(customTo)}`
                : "Custom Range"
          : "All Time";

  function handleExportCsv() {
    if (customInvalid) {
      toast.error("Start date must be on or before the end date.");
      return;
    }
    const header = [
      "Order Ref",
      "Date",
      "Customer",
      "Delivery",
      "Payment Status",
      "Fulfillment Status",
      "Total (NGN)",
    ];
    const rows = (liveApi ? scopedOrders : orders).map((o) => {
      const esc = (v) => {
        const s = String(v ?? "");
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      return [
        esc(o.orderRef || o.id),
        esc(o.createdAt ? new Date(o.createdAt).toISOString().slice(0, 10) : ""),
        esc(o.customer?.name || ""),
        esc(o.deliveryMethod || ""),
        esc(o.paymentStatus || ""),
        esc(normalizeOrderStatus(o.status)),
        o.total || 0,
      ];
    });
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const fileSlug =
      period === "custom"
        ? `${customFrom || "start"}_to_${customTo || "end"}`
        : `${period}-${new Date().toISOString().slice(0, 10)}`;
    link.download = `humaiddan-orders-${fileSlug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${periodLabel} orders CSV exported`);
  }

  const kpis = [
    {
      label: "Verified Revenue",
      value: formatNaira(paidRevenue),
      sub: `${paidOrdersCount} confirmed ${paidOrdersCount === 1 ? "payment" : "payments"} · ${periodLabel}`,
      icon: Wallet,
      iconWrap: "bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]",
    },
    {
      label: "Active Orders",
      value: activeOrdersCount,
      sub: `Excluding cancelled · ${periodLabel}`,
      icon: ShoppingBag,
      iconWrap: "bg-[#EEF2FB] text-[#22417E] ring-1 ring-inset ring-[#D8E2F5]",
    },
    {
      label: "Avg Order Value",
      value: formatNaira(avgOrderValue),
      sub: `Per active order · ${periodLabel}`,
      icon: TrendingUp,
      iconWrap: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
    },
    {
      label: "Total Customers",
      value: summary?.totalCustomers ?? 0,
      sub: `${summary?.wholesaleCustomers ?? 0} wholesale accounts`,
      icon: Users,
      iconWrap: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-500/15",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & Analytics"
        description="Live revenue trends, average order value, and category breakdown from real orders."
        actions={
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <div
              role="group"
              aria-label="Filter reports by time period"
              className="no-scrollbar flex max-w-full items-center overflow-x-auto overscroll-x-contain rounded-full border border-[#DCE3EE] bg-white p-1 shadow-2xs"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriod(opt.id)}
                    aria-pressed={active}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] ${
                      active
                        ? "bg-[#0D1A3D] text-white shadow-2xs"
                        : "text-[#64748B] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <Button
              size="sm"
              variant="outlineWhite"
              shape="pill"
              disabled={customInvalid}
              onClick={handleExportCsv}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* Custom Date Range Panel */}
      {period === "custom" && (
        <section
          aria-label="Custom report date range"
          className="rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-end">
              <div className="min-w-0 sm:w-44">
                <label
                  htmlFor="reports-date-from"
                  className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]"
                >
                  <CalendarRange className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                  <span>From date</span>
                </label>
                <input
                  id="reports-date-from"
                  type="date"
                  value={customFrom}
                  max={customTo || todayStr}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base font-medium text-[#0D1A3D] transition-colors focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:text-xs"
                />
              </div>

              <div className="min-w-0 sm:w-44">
                <label
                  htmlFor="reports-date-to"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]"
                >
                  To date
                </label>
                <input
                  id="reports-date-to"
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  max={todayStr}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base font-medium text-[#0D1A3D] transition-colors focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:text-xs"
                />
              </div>

              {customInvalid ? (
                <p className="text-xs font-medium text-rose-600 sm:pb-2.5">
                  Start date must be on or before the end date.
                </p>
              ) : customDays > 0 ? (
                <p className="text-xs font-medium text-[#5B6C84] tabular-nums sm:pb-2.5">
                  <span className="font-semibold text-[#0D1A3D]">{customDays}</span>{" "}
                  {customDays === 1 ? "day" : "days"} ·{" "}
                  {isDailyBuckets ? "daily view" : "monthly view"}
                </p>
              ) : null}
            </div>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5">
              {[
                { id: "7d", label: "Last 7 days" },
                { id: "30d", label: "Last 30 days" },
                { id: "lastMonth", label: "Last month" },
                { id: "ytd", label: "This year" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyCustomPreset(preset.id)}
                  className="h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#475569] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] hover:bg-white hover:text-[#0D1A3D]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Consistent Elevated KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, sub, icon, iconWrap }) => (
          <KpiCard
            key={label}
            label={label}
            value={value}
            hint={sub}
            icon={icon}
            iconBox={iconWrap}
            loading={loading}
          />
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
                Order revenue trend ({periodLabel})
              </h2>
              <p className="text-[12px] text-[#64748B]">
                {isDailyBuckets
                  ? "Daily breakdown split across Distributors and Standard Buyers"
                  : "Monthly breakdown split across Distributors and Standard Buyers"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!loading && (
              <div className="hidden items-center gap-4 text-xs sm:flex">
                <span className="flex items-center gap-1.5 text-[#475569]">
                  <span className="size-2.5 rounded-full bg-[#0D1A3D]" />
                  <span>Distributors</span>
                  <span className="font-semibold text-[#0D1A3D] tabular-nums">
                    {formatNaira(wholesaleTotal)}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-[#475569]">
                  <span className="size-2.5 rounded-full bg-[#D9A73A]" />
                  <span>Standard</span>
                  <span className="font-semibold text-[#0D1A3D] tabular-nums">
                    {formatNaira(retailTotal)}
                  </span>
                </span>
              </div>
            )}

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
        </div>

        <div className="p-5 sm:p-6">
          {!loading && (
            <div className="mb-4 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
                {formatNaira(totalRevenue)}
              </span>
              <span className="text-xs font-medium text-[#64748B]">
                order value ({periodLabel.toLowerCase()})
              </span>
            </div>
          )}

          {loading ? (
            <div className="flex h-[300px] flex-col justify-end gap-3 rounded-xl bg-[#F8FAFC] p-5">
              <div className="flex h-full items-end gap-3">
                {[30, 52, 40, 68, 56, 84, 72, 92].map((h, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${h}%` }}
                    className="flex-1 animate-pulse rounded-t-lg bg-[#E9EEF5]"
                  />
                ))}
              </div>
              <div className="h-3 w-full animate-pulse rounded bg-[#E9EEF5]" />
            </div>
          ) : trendData.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#64748B]">
              No orders found for {periodLabel.toLowerCase()}.
            </p>
          ) : (
            <div className="h-[300px] w-full">
              <ReportsTrendChart trendData={trendData} chartType={chartType} />
            </div>
          )}
        </div>
      </section>

      {/* 6-Month Order Value Trend (moved from Dashboard) */}
      <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] sm:p-6">
        {(() => {
          const sixMonthChart = summary?.salesTrend || (!liveApi ? mockTrend : []);
          const sixMonthWholesale = sixMonthChart.reduce(
            (s, d) => s + (Number(d.wholesale) || 0),
            0
          );
          const sixMonthRetail = sixMonthChart.reduce(
            (s, d) => s + (Number(d.retail) || 0),
            0
          );
          const sixMonthTotal = sixMonthWholesale + sixMonthRetail;

          return (
            <>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                      6-Month Order Value Trend
                    </h2>
                    {summary && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                        Live
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-500">
                    All non-cancelled order value (incl. unpaid) split by buyer tier
                  </p>
                </div>

                {!loading && sixMonthChart.length > 0 && (
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full bg-[#0D1A3D]" aria-hidden="true" />
                      <span className="text-gray-500">Distributors</span>
                      <span className="font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(sixMonthWholesale)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full bg-[#D9A73A]" aria-hidden="true" />
                      <span className="text-gray-500">Standard Buyers</span>
                      <span className="font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(sixMonthRetail)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {!loading && sixMonthChart.length > 0 && (
                <div className="mt-4 flex items-baseline gap-2.5">
                  <span className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
                    {formatNaira(sixMonthTotal)}
                  </span>
                  <span className="text-xs font-medium text-gray-500">
                    combined over last 6 months
                  </span>
                </div>
              )}

              <div className="mt-4 h-[220px] w-full sm:mt-5 sm:h-[270px]">
                {loading && !summary ? (
                  <div className="flex h-full flex-col justify-end gap-3 rounded-xl bg-[#F8FAFC] p-5">
                    <div className="flex h-full items-end gap-4">
                      {[35, 58, 44, 72, 64, 88].map((h, idx) => (
                        <div
                          key={idx}
                          style={{ height: `${h}%` }}
                          className="flex-1 animate-pulse rounded-t-lg bg-[#E9EEF5]"
                        />
                      ))}
                    </div>
                    <div className="h-3 w-full animate-pulse rounded bg-[#E9EEF5]" />
                  </div>
                ) : sixMonthChart.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#DCE3EE] bg-[#F8FAFC] text-center">
                    <div>
                      <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                        No order data yet
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Active and completed orders from the last 6 months will chart here automatically.
                      </p>
                    </div>
                  </div>
                ) : (
                  <AdminTrendChart chartData={sixMonthChart} />
                )}
              </div>
            </>
          );
        })()}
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
              <ReportsCategoryDonut mixData={mixData} />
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

      {/* Inventory Valuation & Gross Margin (from unitCost logged in StockMovement) */}
      {valuation && (
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F8FAFC] px-5 py-4">
            <div>
              <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                Inventory Valuation &amp; Retail Margin
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Calculated from the latest recorded unit cost on restocks and supplier shipments.
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#526379] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
              {valuation.valuedProducts} / {valuation.totalProductsTracked} SKUs costed
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 border-b border-[#EDF1F7] p-4 sm:grid-cols-3 sm:p-5">
            <div className="rounded-xl border border-[#E3EAF4] bg-[#F8FAFC] p-3.5 tabular-nums">
              <p className="text-[11px] font-medium text-[#5B6C84]">Stock Value on Hand</p>
              <p className="mt-1 font-display text-lg font-bold text-[#0D1A3D]">
                {valuation.valuedProducts > 0 ? formatNaira(valuation.totalStockValue) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-[#E3EAF4] bg-[#F8FAFC] p-3.5 tabular-nums">
              <p className="text-[11px] font-medium text-[#5B6C84]">Total Units Tracked</p>
              <p className="mt-1 font-display text-lg font-bold text-[#0D1A3D]">
                {valuation.totalUnitsOnHand.toLocaleString("en-NG")}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 tabular-nums">
              <p className="text-[11px] font-medium text-emerald-800">Avg. Retail Margin</p>
              <p className="mt-1 font-display text-lg font-bold text-emerald-900">
                {valuation.avgMarginPct !== null ? `${valuation.avgMarginPct}%` : "—"}
              </p>
            </div>
          </div>

          {valuation.rows?.filter((r) => r.unitCost !== null).length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-[#64748B]">
              No unit costs recorded yet. Add a <strong>Cost per unit (₦)</strong> when logging a
              shipment or restock on <strong>Inventory</strong> to unlock valuation &amp; margin metrics.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-left text-xs tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th className="w-[34%] py-2.5 pl-5 pr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379] xl:w-auto">
                      Product
                    </th>
                    <th className="w-[12%] px-2 py-2.5 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379] xl:w-auto">
                      Stock
                    </th>
                    <th className="w-[18%] px-2 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379] xl:w-auto">
                      Unit Cost
                    </th>
                    <th className="w-[18%] px-2 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379] xl:w-auto">
                      Stock Value
                    </th>
                    <th className="w-[18%] py-2.5 pl-2 pr-5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379] xl:w-auto">
                      Margin
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {valuation.rows
                    .filter((r) => r.unitCost !== null)
                    .slice(0, 12)
                    .map((r) => (
                      <tr key={r.id} className="odd:bg-white even:bg-[#F8FAFC]">
                        <td className="truncate py-2.5 pl-5 pr-3 font-semibold text-[#0D1A3D]">
                          {r.name}
                          {r.sku && (
                            <span className="ml-1.5 hidden rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#5B6C84] sm:inline">
                              {r.sku}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2.5 text-center text-[#334155]">{r.totalStock}</td>
                        <td className="px-2 py-2.5 text-right text-[#475569]">
                          {formatNaira(r.unitCost)}
                        </td>
                        <td className="px-2 py-2.5 text-right font-semibold text-[#0D1A3D]">
                          {formatNaira(r.stockValue)}
                        </td>
                        <td className="py-2.5 pl-2 pr-5 text-right">
                          {r.marginPct !== null ? (
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${
                                r.marginPct >= 20
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : r.marginPct >= 0
                                    ? "bg-amber-50 text-amber-800 ring-amber-200"
                                    : "bg-rose-50 text-rose-700 ring-rose-200"
                              }`}
                            >
                              {r.marginPct}%
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
