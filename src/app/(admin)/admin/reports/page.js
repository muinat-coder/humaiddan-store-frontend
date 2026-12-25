"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend, categoryMix as mockMix } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminReportsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(liveApi);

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

  const { trendData, mixData, totalRevenue, avgOrderValue } = useMemo(() => {
    if (!liveApi) {
      return {
        trendData: mockTrend.map((d) => ({ month: d.month, revenue: d.wholesale + d.retail })),
        mixData: mockMix,
        totalRevenue: mockMix.reduce((s, c) => s + c.revenue, 0),
        avgOrderValue: 0,
      };
    }

    const activeOrders = orders.filter((o) => o.status !== "Cancelled");
    const revenue = activeOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const aov = activeOrders.length > 0 ? Math.round(revenue / activeOrders.length) : 0;

    // Group revenue by month.
    const monthBuckets = new Map();
    for (const o of activeOrders) {
      const d = o.createdAt ? new Date(o.createdAt) : new Date();
      const label = d.toLocaleDateString("en-NG", { month: "short", year: "2-digit" });
      monthBuckets.set(label, (monthBuckets.get(label) || 0) + (Number(o.total) || 0));
    }
    const trend = Array.from(monthBuckets.entries()).map(([month, rev]) => ({
      month,
      revenue: rev,
    }));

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
      .sort((a, b) => b.revenue - a.revenue);

    return { trendData: trend, mixData: mix, totalRevenue: revenue, avgOrderValue: aov };
  }, [liveApi, orders, products]);

  function handleExportCsv() {
    const header = ["Order Ref", "Date", "Customer", "Delivery", "Payment Status", "Order Status", "Total (NGN)"];
    const rows = orders.map((o) => [
      o.orderRef || o.id,
      o.createdAt ? new Date(o.createdAt).toISOString().slice(0, 10) : "",
      `"${String(o.customer?.name || "").replace(/"/g, '""')}"`,
      o.deliveryMethod || "",
      o.paymentStatus || "",
      o.status || "",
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

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & Analytics"
        description="Live revenue breakdown, average order value, and category share computed from real orders."
        actions={
          <Button size="sm" variant="outline" shape="rounded" onClick={handleExportCsv}>
            <Download className="size-4" />
            <span>Export CSV</span>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <KpiCard label="Verified Revenue" value={formatNaira(summary?.totalRevenue ?? totalRevenue)} />
        <KpiCard label="All Active Orders" value={orders.filter((o) => o.status !== "Cancelled").length} />
        <KpiCard label="Avg Order Value" value={formatNaira(avgOrderValue)} />
        <KpiCard label="Newsletter Reach" value={summary?.newsletterCount ?? 0} />
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Order Revenue Trend</h2>
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading chart…</p>
        ) : trendData.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">No orders yet to graph.</p>
        ) : (
          <div className="mt-5 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={colorTokens.gray[200]} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v) => `₦${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatNaira(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke={colorTokens.primary[500]}
                  fill={colorTokens.primary[500]}
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Revenue by Category</h2>
        {mixData.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">No category revenue recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm tabular-nums">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-600">
                <tr>
                  <th className="py-2">Category</th>
                  <th className="py-2">Share</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mixData.map((c) => (
                  <tr key={c.name}>
                    <td className="py-3 font-semibold text-primary-950">{c.name}</td>
                    <td className="py-3 text-gray-600">{c.share}%</td>
                    <td className="py-3 text-right font-bold text-primary-950">{formatNaira(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
