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
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Clock,
  FolderTree,
  Handshake,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend, categoryMix as mockMix } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

function normalizeRecentOrder(o) {
  if (o.orderRef) {
    return {
      id: o.orderRef,
      customerName: o.customer?.name || "Customer",
      customerType: o.buyerRole || "guest",
      total: o.total || 0,
      status: o.status || "Pending",
    };
  }
  return o;
}

export default function AdminOverviewPage() {
  const { orders: mockOrders, customers, inventory, products } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const isContentEditor = role === "content_editor";

  const [summary, setSummary] = useState(null);
  const [contentSummary, setContentSummary] = useState(null);
  const [recentOrders, setRecentOrders] = useState(
    liveApi ? [] : mockOrders.slice(0, 5)
  );

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;

        if (isContentEditor) {
          const res = await adminApi.getContentSummary(token);
          if (active && res?.data) setContentSummary(res.data);
          return;
        }

        const [sumRes, ordersRes] = await Promise.all([
          adminApi.getDashboardSummary(token).catch(() => null),
          adminApi.getOrders(token, { limit: 5 }).catch(() => null),
        ]);
        if (!active) return;
        if (sumRes?.data) setSummary(sumRes.data);
        if (ordersRes?.data) {
          setRecentOrders(ordersRes.data.slice(0, 5).map(normalizeRecentOrder));
        }
      } catch {
        // Keep graceful empty UI if offline.
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, isContentEditor, getValidAccessToken]);

  const firstName = user?.name?.split(" ")[0] || (isContentEditor ? "Editor" : "Admin");

  /* ------------------ Dedicated Content Editor Workspace ------------------ */
  if (isContentEditor) {
    const activeCount = contentSummary ? contentSummary.activeProducts : products.length;
    const draftCount = contentSummary ? contentSummary.draftProducts : 0;
    const categoriesCount = contentSummary ? contentSummary.totalCategories : "-";
    const collectionsCount = contentSummary ? contentSummary.totalCollections : "-";
    const pendingReviewsCount = contentSummary ? contentSummary.pendingReviews : 0;
    const publishedReviewsCount = contentSummary ? contentSummary.publishedReviews : "-";

    const quickLinks = [
      {
        title: "Add New Product",
        description: "Upload photos, set pack pricing tiers, and publish straight to the storefront.",
        href: "/admin/products/new",
        icon: Plus,
      },
      {
        title: "Manage Products",
        description: "Edit descriptions, update imagery, publish drafts, or archive seasonal items.",
        href: "/admin/products",
        icon: Package,
      },
      {
        title: "Categories",
        description: "Organize navigation categories, hero visuals, and category descriptions.",
        href: "/admin/categories",
        icon: FolderTree,
      },
      {
        title: "Collections",
        description: "Curate homepage collections such as New Arrivals and Best Sellers.",
        href: "/admin/collections",
        icon: Boxes,
      },
      {
        title: "Moderate Reviews",
        description: "Approve or hide customer reviews submitted across product pages.",
        href: "/admin/reviews",
        icon: MessageSquare,
      },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
                Welcome back, {firstName}
              </h1>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                Content Editor
              </span>
            </div>
            <p className="mt-1 text-[13.5px] text-gray-500">
              Manage catalog listings, categories, collections, and customer reviews.
            </p>
          </div>
          <Button asChild size="sm" shape="rounded" className="bg-[#0D1A3D] text-white hover:bg-[#162857]">
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>

        {(pendingReviewsCount > 0 || draftCount > 0) && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-5 py-3.5 shadow-[0_1px_3px_rgba(180,83,9,0.08)]"
          >
            <div className="flex items-center gap-3 text-[13.5px] text-amber-950">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-amber-300/70">
                <Clock className="size-4" />
              </span>
              <p>
                {pendingReviewsCount > 0 && (
                  <>
                    <strong>{pendingReviewsCount}</strong>{" "}
                    {pendingReviewsCount === 1 ? "review awaiting moderation" : "reviews awaiting moderation"}
                  </>
                )}
                {pendingReviewsCount > 0 && draftCount > 0 ? " · " : ""}
                {draftCount > 0 && (
                  <>
                    <strong>{draftCount}</strong> {draftCount === 1 ? "draft product" : "draft products"}
                  </>
                )}
              </p>
            </div>
            <Button asChild size="sm" shape="rounded" className="bg-amber-700 text-white hover:bg-amber-800">
              <Link href={pendingReviewsCount > 0 ? "/admin/reviews" : "/admin/products"}>
                <span>Review now</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        )}

        {/* Unified KPI Strip (matching standard user dashboard) */}
        <div className="grid grid-cols-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            { label: "Published Products", value: activeCount, sub: `${draftCount} drafts`, icon: Package, iconBox: "bg-[#EEF1F7] text-[#0D1A3D]" },
            { label: "Categories", value: categoriesCount, sub: "Storefront navigation", icon: FolderTree, iconBox: "bg-sky-50 text-sky-700" },
            { label: "Collections", value: collectionsCount, sub: "Curated sets", icon: Boxes, iconBox: "bg-amber-50 text-amber-700" },
            { label: "Published Reviews", value: publishedReviewsCount, sub: `${pendingReviewsCount} pending review`, icon: MessageSquare, iconBox: "bg-emerald-50 text-emerald-700" },
          ].map(({ label, value, sub, icon: Icon, iconBox }) => (
            <div key={label} className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-gray-500">{label}</span>
                <span className={`flex size-8 items-center justify-center rounded-lg ${iconBox}`}>
                  <Icon className="size-4" strokeWidth={1.7} />
                </span>
              </div>
              <p className="mt-3 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
                {value}
              </p>
              <p className="mt-2 text-xs text-gray-500">{sub}</p>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
            Staff Quick Actions
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map(({ title, description, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] transition-all hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-12px_rgba(13,26,61,0.14)]"
              >
                <div>
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D] transition-colors group-hover:bg-[#0D1A3D] group-hover:text-[#EAD08B]">
                    <Icon className="size-4.5" strokeWidth={1.8} />
                  </span>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#0D1A3D]">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5d7087]">
                    {description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0D1A3D]">
                  <span>Open</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  /* ------------------------ Full Admin Dashboard ------------------------ */
  const totalRevenue = summary
    ? summary.totalRevenue
    : mockOrders
        .filter((o) => o.paymentStatus === "Paid")
        .reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = summary
    ? summary.pendingOrders
    : mockOrders.filter((o) => o.status === "Pending" || o.status === "Processing").length;
  const completedOrders = summary
    ? summary.completedOrders
    : mockOrders.filter((o) => o.status === "Delivered").length;
  const awaitingPayments = summary ? summary.awaitingPayments : 0;
  const wholesaleCount = summary
    ? summary.wholesaleCustomers
    : customers.filter((c) => c.type === "Wholesale").length;
  const totalCustomersCount = summary ? summary.totalCustomers : customers.length;
  const activeProductsCount = summary ? summary.totalProducts : products.length;
  const lowStockCount = summary
    ? summary.lowStockProducts
    : inventory.filter((i) => i.onHand <= i.reorderLevel).length;
  const lowStockItems = summary
    ? summary.lowStockItems || []
    : inventory.filter((i) => i.onHand <= i.reorderLevel);
  const totalOrdersCount = summary ? summary.totalOrders : mockOrders.length;
  const chartData = summary?.salesTrend || mockTrend;
  const mixData = summary?.categoryMix || mockMix;

  const pendingItemsCount =
    awaitingPayments +
    (summary?.pendingWholesaleApps || 0) +
    (summary?.pendingReviews || 0) +
    (summary?.newEnquiries || 0);

  return (
    <div className="space-y-6">
      {/* Header matching Standard User Dashboard */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
              Welcome back, {firstName}
            </h1>
            <span className="rounded-full bg-[#EEF1F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-[#0D1A3D]/10">
              Administrator
            </span>
          </div>
          <p className="mt-1 text-[13.5px] text-gray-500">
            {summary
              ? "Live snapshot of orders, revenue, wholesale partners, staff, and inventory."
              : "Snapshot of store performance (simulated preview data)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            asChild
            variant="outlineWhite"
            size="sm"
            shape="rounded"
          >
            <Link href="/admin/customers">
              <Users className="size-4" />
              <span>Users &amp; Roles</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            shape="rounded"
            className="bg-[#0D1A3D] text-white hover:bg-[#162857]"
          >
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Warning-Style Pending Action Banner */}
      {summary && pendingItemsCount > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-5 py-3.5 shadow-[0_1px_3px_rgba(180,83,9,0.08)]"
        >
          <div className="flex items-center gap-3 text-[13.5px] text-amber-950">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-amber-300/70">
              <Clock className="size-4" strokeWidth={1.9} />
            </span>
            <p className="flex flex-wrap gap-x-2">
              <span className="font-bold">{pendingItemsCount} pending action{pendingItemsCount === 1 ? "" : "s"}:</span>
              {awaitingPayments > 0 && <span>{awaitingPayments} payment proof(s)</span>}
              {summary.pendingWholesaleApps > 0 && (
                <span>· {summary.pendingWholesaleApps} wholesale app(s)</span>
              )}
              {summary.pendingReviews > 0 && <span>· {summary.pendingReviews} review(s)</span>}
              {summary.newEnquiries > 0 && <span>· {summary.newEnquiries} enquiry(ies)</span>}
            </p>
          </div>
          <Button
            asChild
            size="sm"
            shape="rounded"
            className="bg-amber-700 text-white hover:bg-amber-800"
          >
            <Link
              href={
                awaitingPayments > 0
                  ? "/admin/payments"
                  : summary.pendingWholesaleApps > 0
                    ? "/admin/wholesale"
                    : summary.pendingReviews > 0
                      ? "/admin/reviews"
                      : "/admin/enquiries"
              }
            >
              <span>Review now</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Unified 4-KPI Strip (matching buyer & wholesale dashboards) */}
      <div className="grid grid-cols-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {[
          {
            label: "Total Revenue",
            value: formatNaira(totalRevenue),
            sub: summary ? `${summary.paidOrders} paid orders` : "Paid simulated orders",
            icon: Wallet,
            iconBox: "bg-amber-50 text-amber-700",
            href: "/admin/payments",
          },
          {
            label: "Orders",
            value: totalOrdersCount,
            sub: `${pendingOrders} active · ${completedOrders} delivered`,
            icon: ShoppingBag,
            iconBox: "bg-[#EEF1F7] text-[#0D1A3D]",
            href: "/admin/orders",
          },
          {
            label: "Users & Partners",
            value: totalCustomersCount,
            sub: `${wholesaleCount} wholesale · ${summary?.staffCount || 0} staff`,
            icon: Handshake,
            iconBox: "bg-sky-50 text-sky-700",
            href: "/admin/customers",
          },
          {
            label: "Active Products",
            value: activeProductsCount,
            sub: `${lowStockCount} low / out of stock`,
            icon: Package,
            iconBox: "bg-emerald-50 text-emerald-700",
            href: "/admin/inventory",
          },
        ].map(({ label, value, sub, icon: Icon, iconBox, href }) => (
          <Link
            key={label}
            href={href}
            className="flex flex-col justify-between p-5 text-left transition-colors hover:bg-gray-50/70 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-medium tracking-[0.02em] text-gray-500">
                {label}
              </span>
              <span className={`flex size-8 items-center justify-center rounded-lg ${iconBox}`}>
                <Icon className="size-4" strokeWidth={1.7} />
              </span>
            </div>
            <p className="mt-3 font-display text-[1.65rem] font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-[1.8rem]">
              {value}
            </p>
            <p className="mt-2 text-xs text-gray-500">{sub}</p>
          </Link>
        ))}
      </div>

      {/* Live Charts Row */}
      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                6-Month Revenue Trend (₦)
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Standard buyers vs wholesale monthly revenue
              </p>
            </div>
            {summary && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                Live data
              </span>
            )}
          </div>
          <div className="mt-5 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={colorTokens.gray[200]} />
                <XAxis dataKey="month" fontSize={12} stroke={colorTokens.gray[500]} />
                <YAxis
                  fontSize={11}
                  stroke={colorTokens.gray[500]}
                  tickFormatter={(v) => `₦${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => formatNaira(val)} />
                <Bar
                  dataKey="wholesale"
                  name="Wholesale"
                  fill={colorTokens.primary[500]}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="retail"
                  name="Standard Buyers"
                  fill={colorTokens.accent[500]}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] sm:p-6">
          <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
            Category Mix
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">Active catalog share by category</p>
          {mixData.length === 0 ? (
            <p className="mt-6 text-xs text-gray-500">No active products yet.</p>
          ) : (
            <ul className="mt-5 space-y-3.5 text-sm">
              {mixData.map((cat) => (
                <li key={cat.name}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="truncate text-[#0D1A3D]">{cat.name}</span>
                    <span className="shrink-0 text-gray-500 tabular-nums">{cat.share}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EEF1F7]">
                    <div
                      className="h-full rounded-full bg-[#0D1A3D]"
                      style={{ width: `${cat.share}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Orders + Live Inventory Alerts */}
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
          <div className="flex items-center justify-between border-b border-[#e3eaf4] px-6 py-4">
            <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
            >
              <span>View all</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#5d7087]">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm tabular-nums">
                <thead className="border-b border-[#e3eaf4] bg-[#f4f7fc] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4a607a]">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f8]">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-[#f4f7fc]/85">
                      <td className="px-5 py-3 font-mono text-[13px] font-semibold text-[#0D1A3D]">
                        <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                          {o.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-[#334155]">{o.customerName}</td>
                      <td className="px-4 py-3 capitalize text-[#5d7087]">
                        {String(o.customerType || "guest").replaceAll("_", " ")}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0D1A3D]">
                        {formatNaira(o.total)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#DCE2EE] bg-[#F0F3F9] p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-amber-700" />
            <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
              Inventory Alerts
            </h2>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-[#526379]">
              All active products are healthy and above low-stock thresholds.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#DCE2EE] text-sm">
              {lowStockItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                      {item.productName}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[#5d7087]">
                      {item.sku}
                    </p>
                  </div>
                  <StatusBadge
                    status={item.onHand === 0 ? "Out of Stock" : `${item.onHand} left`}
                  />
                </li>
              ))}
            </ul>
          )}
          <Button
            asChild
            variant="outlineWhite"
            size="sm"
            shape="rounded"
            className="mt-4 w-full border-[#DCE2EE]"
          >
            <Link href="/admin/inventory">Manage Inventory</Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
