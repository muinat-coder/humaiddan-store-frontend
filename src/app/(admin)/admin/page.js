"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend, categoryMix } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminOverviewPage() {
  const { orders, customers, inventory, products } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getDashboardSummary(token);
        if (active && res?.data) setSummary(res.data);
      } catch {
        // Keep graceful fallback UI if unauthorized or offline.
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const totalRevenue = summary
    ? summary.totalRevenue
    : orders
        .filter((o) => o.paymentStatus === "Paid")
        .reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = summary
    ? summary.pendingOrders
    : orders.filter((o) => o.status === "Pending" || o.status === "Processing").length;
  const completedOrders = summary
    ? summary.completedOrders
    : orders.filter((o) => o.status === "Delivered").length;
  const wholesaleCount = summary
    ? summary.wholesaleCustomers
    : customers.filter((c) => c.type === "Wholesale").length;
  const lowStock = inventory.filter((i) => i.onHand <= i.reorderLevel);
  const activeProductsCount = summary ? summary.totalProducts : products.length;
  const lowStockCount = summary ? summary.lowStockProducts : lowStock.length;
  const totalOrdersCount = summary
    ? summary.paidOrders + summary.pendingOrders + summary.completedOrders
    : orders.length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Dashboard Overview"
        description={
          summary
            ? "Live snapshot of orders, revenue, wholesale buyers, and inventory."
            : "Snapshot of wholesale and distributor performance (simulated mock data)."
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm" shape="rounded">
              <Link href="/admin/orders">View Orders</Link>
            </Button>
            <Button asChild size="sm" shape="rounded">
              <Link href="/admin/products/new">Add Product</Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <KpiCard label="Total Revenue" value={formatNaira(totalRevenue)} hint={summary ? `${summary.paidOrders} paid orders` : "Paid simulated orders"} />
        <KpiCard label="Total Orders" value={totalOrdersCount} hint={`${pendingOrders} active / pending`} />
        <KpiCard label="Completed Orders" value={completedOrders} hint="Delivered successfully" />
        <KpiCard label="Total Customers" value={summary ? `${summary.newEnquiries} new` : customers.length} hint={summary ? "Open contact enquiries" : "Wholesale & distributor accounts"} />
        <KpiCard label="Wholesale Buyers" value={wholesaleCount} hint={summary ? `${summary.pendingWholesaleApps} pending apps` : "Approved trade partners"} />
        <KpiCard label="Active Products" value={activeProductsCount} hint={`${lowStockCount} low-stock SKU alerts`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="rounded-xl border border-gray-300 bg-white p-5">
          <h2 className="font-display text-base font-bold text-primary-500">Sales Trend (₦)</h2>
          <p className="text-xs text-gray-600">Standard bundles vs distributor monthly revenue</p>
          <div className="mt-5 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke={colorTokens.gray[300]} />
                <XAxis dataKey="month" fontSize={12} stroke={colorTokens.gray[600]} />
                <YAxis fontSize={11} stroke={colorTokens.gray[600]} tickFormatter={(v) => `₦${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatNaira(val)} />
                <Bar dataKey="wholesale" name="Wholesale" fill={colorTokens.primary[500]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="retail" name="Bundles" fill={colorTokens.accent[500]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-gray-300 bg-white p-5">
          <h2 className="font-display text-base font-bold text-primary-500">Category Mix</h2>
          <ul className="mt-5 space-y-3.5 text-sm">
            {categoryMix.map((cat) => (
              <li key={cat.name}>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-900">{cat.name}</span>
                  <span className="text-gray-600 tabular-nums">{cat.share}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-primary-500" style={{ width: `${cat.share}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="overflow-hidden rounded-xl border border-gray-300 bg-white">
          <div className="flex items-center justify-between border-b border-gray-300 p-5">
            <h2 className="font-display text-base font-bold text-primary-500">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-bold text-primary-500 underline">See all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id} className="hover:bg-primary-50/60">
                    <td className="px-5 py-3 font-semibold text-primary-500">
                      <Link href={`/admin/orders/${o.id}`} className="hover:underline">{o.id}</Link>
                    </td>
                    <td className="px-5 py-3">{o.customerName}</td>
                    <td className="px-5 py-3 text-gray-600">{o.customerType}</td>
                    <td className="px-5 py-3 font-semibold">{formatNaira(o.total)}</td>
                    <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-gray-300 bg-white p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning-600" />
            <h2 className="font-display text-base font-bold text-primary-500">Inventory Alerts</h2>
          </div>
          <ul className="mt-4 divide-y divide-gray-300 text-sm">
            {lowStock.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-gray-900">{item.productName}</p>
                  <p className="text-xs text-gray-600">{item.sku} · {item.variant}</p>
                </div>
                <StatusBadge status={item.onHand === 0 ? "Out of Stock" : `${item.onHand} left`} />
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" size="sm" shape="rounded" className="mt-4 w-full">
            <Link href="/admin/inventory">Manage Inventory</Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
