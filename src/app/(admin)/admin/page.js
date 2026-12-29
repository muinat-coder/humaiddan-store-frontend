"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Handshake,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingBag,
  Wallet,
  Warehouse,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { getUnitMeta } from "@/services";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { KpiCard } from "@/components/admin/AdminWidgets";
import { AdminStaffWorkspace } from "@/components/admin/AdminStaffWorkspace";
import { AdminRecentOrders } from "@/components/admin/AdminRecentOrders";
import { AdminShopPickups } from "@/components/admin/AdminShopPickups";
import { Button } from "@/components/ui/button";

function normalizeRecentOrder(o) {
  if (o.orderRef) {
    const total = Number(o.total) || 0;
    const amountPaid =
      o.paymentStatus === "Paid"
        ? total
        : Math.max(0, Number(o.amountPaid) || 0);
    const balanceDue =
      o.balanceDue !== undefined && o.balanceDue !== null
        ? Math.max(0, Number(o.balanceDue) || 0)
        : Math.max(0, total - amountPaid);
    return {
      id: o.orderRef,
      userId: o.user ? String(o.user) : "",
      source: o.source || "web",
      customerName: o.customer?.name || "Customer",
      customerEmail: o.customer?.email || "",
      customerPhone: o.customer?.phone || "",
      customerType: o.buyerRole || "guest",
      deliveryMethod: o.deliveryMethod || "",
      shippingAddress: o.shippingAddress || null,
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      amountPaid,
      balanceDue,
      receipt: o.receipt || null,
      transferReference: o.transferReference || "",
      totalBundles: Number(o.totalBundles) || 0,
      totalPieces: Number(o.totalPieces) || 0,
      activities: Array.isArray(o.activities) ? o.activities : [],
      items: Array.isArray(o.items) ? o.items : [],
      createdAt: o.createdAt || "",
      updatedAt: o.updatedAt || "",
      shippedAt: o.shippedAt || null,
      paidAt: o.paidAt || null,
      total,
      status: o.status || "Order Placed",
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
  const isStaffRole = role === "staff";

  const [summary, setSummary] = useState(null);
  const [contentSummary, setContentSummary] = useState(null);
  const [loadingLive, setLoadingLive] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [kpiRange, setKpiRange] = useState("month"); // "month" | "all"
  const [recentOrders, setRecentOrders] = useState(
    liveApi ? [] : mockOrders.slice(0, 5)
  );

  const loadDashboard = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (!liveApi) {
        setLoadingLive(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoadingLive(true);
      setLoadError("");

      try {
        const token = await getValidAccessToken();
        if (!token) {
          setLoadError("Session expired. Please sign in again.");
          return;
        }

        if (isStaffRole) {
          const res = await adminApi.getContentSummary(token);
          if (res?.data) setContentSummary(res.data);
          return;
        }

        const [sumRes, ordersRes] = await Promise.all([
          adminApi.getDashboardSummary(token),
          adminApi.getOrders(token, { limit: 5 }),
        ]);
        if (sumRes?.data) setSummary(sumRes.data);
        if (ordersRes?.data) {
          setRecentOrders(ordersRes.data.slice(0, 5).map(normalizeRecentOrder));
        }
      } catch (err) {
        setLoadError(err?.message || "Could not load live metrics. Please try again.");
      } finally {
        setLoadingLive(false);
        setRefreshing(false);
      }
    },
    [liveApi, isStaffRole, getValidAccessToken]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const firstName = user?.name?.split(" ")[0] || (isStaffRole ? "Staff" : "Admin");

  if (isStaffRole) {
    return (
      <AdminStaffWorkspace
        firstName={firstName}
        contentSummary={contentSummary}
        productsCount={products.length}
        loadingLive={loadingLive}
        refreshing={refreshing}
        loadError={loadError}
        onRefresh={() => void loadDashboard({ isRefresh: true })}
      />
    );
  }

  /* ------------------------ Full Admin Dashboard ------------------------ */
  const usingMock = !liveApi;
  const nowDate = new Date();
  const currentMonthShort = nowDate.toLocaleDateString("en-NG", { month: "short" });
  const currentMonthPrefix = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}`;
  const isMonthView = kpiRange === "month";

  const mockScopedOrders = isMonthView
    ? mockOrders.filter((o) => String(o.createdAt || "").startsWith(currentMonthPrefix))
    : mockOrders;

  const activeStats = summary
    ? isMonthView
      ? summary.thisMonth || summary
      : summary.allTime || summary
    : null;

  const totalRevenue = activeStats
    ? activeStats.totalRevenue
    : usingMock
      ? mockScopedOrders
          .filter((o) => o.paymentStatus === "Paid")
          .reduce((sum, o) => sum + o.total, 0)
      : 0;
  const paidOrdersCount = activeStats
    ? activeStats.paidOrders
    : usingMock
      ? mockScopedOrders.filter((o) => o.paymentStatus === "Paid").length
      : 0;
  const pendingOrders = activeStats
    ? activeStats.pendingOrders
    : usingMock
      ? mockScopedOrders.filter((o) => o.status === "Pending" || o.status === "Processing").length
      : 0;
  const completedOrders = activeStats
    ? activeStats.completedOrders
    : usingMock
      ? mockScopedOrders.filter((o) => o.status === "Delivered").length
      : 0;
  const awaitingPayments = summary ? summary.awaitingPayments : 0;
  const pendingRefunds = summary ? Number(summary.pendingRefunds || 0) : 0;
  const readyToNotifyWaitlist = summary ? Number(summary.readyToNotifyWaitlist || 0) : 0;
  const wholesaleCount = summary
    ? summary.wholesaleCustomers
    : usingMock
      ? customers.filter((c) => c.type === "Wholesale").length
      : 0;
  const totalCustomersCount = summary
    ? summary.totalCustomers
    : usingMock
      ? customers.length
      : 0;
  const activeProductsCount = summary
    ? summary.totalProducts
    : usingMock
      ? products.length
      : 0;
  const lowStockCount = summary
    ? summary.lowStockProducts
    : usingMock
      ? inventory.filter((i) => i.onHand <= i.reorderLevel).length
      : 0;
  const lowStockItems = summary
    ? summary.lowStockItems || []
    : usingMock
      ? inventory.filter((i) => i.onHand <= i.reorderLevel)
      : [];
  const totalOrdersCount = activeStats
    ? activeStats.totalOrders
    : usingMock
      ? mockScopedOrders.length
      : 0;
  const rangeLabel = isMonthView
    ? summary?.thisMonth?.label || currentMonthShort
    : "all time";
  const chartData = summary?.salesTrend || (usingMock ? mockTrend : []);
  const sixMonthWholesale = chartData.reduce((s, d) => s + (Number(d.wholesale) || 0), 0);
  const sixMonthRetail = chartData.reduce((s, d) => s + (Number(d.retail) || 0), 0);
  const sixMonthTotal = sixMonthWholesale + sixMonthRetail;

  const pendingItemsCount =
    awaitingPayments +
    pendingRefunds +
    readyToNotifyWaitlist +
    (summary?.pendingWholesaleApps || 0) +
    (summary?.pendingReviews || 0) +
    (summary?.newEnquiries || 0);

  const subtitleText = usingMock
    ? "Snapshot of store performance (local preview data)."
    : loadingLive && !summary
      ? "Loading live store metrics..."
      : "Live snapshot of orders, revenue, wholesale partners, staff, and inventory.";

  return (
    <div className="space-y-6">
      {/* Header */}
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
          <p className="mt-1 text-[13.5px] text-gray-500">{subtitleText}</p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {liveApi && (
            <button
              type="button"
              disabled={loadingLive || refreshing}
              onClick={() => void loadDashboard({ isRefresh: true })}
              aria-label="Refresh dashboard metrics"
              title="Refresh live metrics"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50 sm:h-9 sm:w-9"
            >
              <RefreshCw
                className={`size-4 ${loadingLive || refreshing ? "animate-spin" : ""}`}
              />
            </button>
          )}
          <Button
            asChild
            size="sm"
            shape="rounded"
            className="h-10 flex-1 justify-center border border-[#C8DCF6] bg-[#EFF6FF] text-[#1D4ED8] shadow-2xs transition-colors hover:border-[#93C5FD] hover:bg-[#DBEAFE] hover:text-[#1E40AF] sm:h-9 sm:flex-none"
          >
            <Link href="/admin/orders/shipping">
              <PackageCheck className="size-4" />
              <span>Shipping Orders</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            shape="rounded"
            className="h-10 flex-1 justify-center bg-[#0D1A3D] text-white hover:bg-[#162857] sm:h-9 sm:flex-none"
          >
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Inline error / retry notice */}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs text-rose-800"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
            <span className="font-medium">{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard({ isRefresh: true })}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-rose-300 bg-white px-3 font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw className="size-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Mobile Quick Shortcuts */}
      <div className="grid grid-cols-4 gap-2 md:hidden">
        {[
          { href: "/admin/orders", label: "Orders", icon: ShoppingBag, tone: "bg-[#EEF2FB] text-[#0D1A3D]" },
          { href: "/admin/orders/shipping", label: "Shipping", icon: PackageCheck, tone: "bg-[#FEF8EA] text-[#8E6514]" },
          { href: "/admin/payments", label: "Payments", icon: Wallet, tone: "bg-emerald-50 text-emerald-700" },
          { href: "/admin/inventory", label: "Stock", icon: Warehouse, tone: "bg-sky-50 text-sky-700" },
        ].map(({ href, label, icon: Icon, tone }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#E3EAF4] bg-white px-2 py-3 text-center shadow-[0_1px_2px_rgba(13,26,61,0.03)] active:scale-[0.97]"
          >
            <span className={`flex size-9 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="size-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="text-[11px] font-semibold leading-none text-[#0D1A3D]">
              {label}
            </span>
          </Link>
        ))}
      </div>

      {/* Pending Actions Banner */}
      {summary && pendingItemsCount > 0 && (
        <div
          role="status"
          className="flex flex-col justify-between gap-3.5 rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] p-4 shadow-[0_1px_2px_rgba(142,101,20,0.04)] sm:gap-4 sm:px-5 sm:py-4 lg:flex-row lg:items-center"
        >
          <div className="flex shrink-0 items-center gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-inset ring-[#EADCC0]">
              <Clock className="size-4" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#0D1A3D]">
                {pendingItemsCount} pending {pendingItemsCount === 1 ? "action" : "actions"}
              </p>
              <p className="mt-0.5 text-xs text-[#6B5D42]">
                Click any item to review and take action.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {[
              awaitingPayments > 0 && {
                key: "awaiting-payments",
                href:
                  awaitingPayments === 1 && summary.latestAwaitingOrderRef
                    ? `/admin/payments/${encodeURIComponent(summary.latestAwaitingOrderRef)}`
                    : "/admin/payments?status=Awaiting%20Verification",
                count: awaitingPayments,
                label: awaitingPayments === 1 ? "Payment proof" : "Payment proofs",
                refCode:
                  awaitingPayments === 1 && summary.latestAwaitingOrderRef
                    ? summary.latestAwaitingOrderRef
                    : null,
                pill: "border-[#E7D5AE] hover:border-[#D2B066] hover:bg-[#FFFBF0]",
                badge: "bg-[#FEF3D1] text-[#8E6514]",
                arrow: "text-[#A07A23]",
              },
              pendingRefunds > 0 && {
                key: "pending-refunds",
                href:
                  pendingRefunds === 1 && summary.latestPendingRefundRef
                    ? `/admin/payments/${encodeURIComponent(summary.latestPendingRefundRef)}`
                    : "/admin/payments?status=Refund%20Pending",
                count: pendingRefunds,
                label: pendingRefunds === 1 ? "Refund pending" : "Refunds pending",
                refCode:
                  pendingRefunds === 1 && summary.latestPendingRefundRef
                    ? summary.latestPendingRefundRef
                    : null,
                pill: "border-[#F2CDD3] hover:border-[#E59EA9] hover:bg-[#FFF5F6]",
                badge: "bg-[#FFE4E6] text-[#BE123C]",
                arrow: "text-[#BE123C]",
              },
              readyToNotifyWaitlist > 0 && {
                key: "waitlist-ready",
                href: "/admin/waitlist?tab=ready",
                count: readyToNotifyWaitlist,
                label: readyToNotifyWaitlist === 1 ? "Waitlist ready" : "Waitlists ready",
                pill: "border-[#C6DFF6] hover:border-[#93C5FD] hover:bg-[#F3F8FF]",
                badge: "bg-[#E0F2FE] text-[#0369A1]",
                arrow: "text-[#0369A1]",
              },
              summary.pendingWholesaleApps > 0 && {
                key: "wholesale-apps",
                href:
                  summary.pendingWholesaleApps === 1 && summary.latestPendingWholesaleId
                    ? `/admin/wholesale/${encodeURIComponent(summary.latestPendingWholesaleId)}`
                    : "/admin/wholesale?filter=applications",
                count: summary.pendingWholesaleApps,
                label:
                  summary.pendingWholesaleApps === 1
                    ? "Distributor application"
                    : "Distributor applications",
                pill: "border-[#D0D9FA] hover:border-[#A5B4FC] hover:bg-[#F4F6FF]",
                badge: "bg-[#E8EDFE] text-[#3730A3]",
                arrow: "text-[#3730A3]",
              },
              summary.pendingReviews > 0 && {
                key: "pending-reviews",
                href: "/admin/reviews?status=Pending",
                count: summary.pendingReviews,
                label: summary.pendingReviews === 1 ? "Review" : "Reviews",
                pill: "border-[#E2D0F7] hover:border-[#C4B5FD] hover:bg-[#F9F5FF]",
                badge: "bg-[#F3E8FF] text-[#6B21A8]",
                arrow: "text-[#6B21A8]",
              },
              summary.newEnquiries > 0 && {
                key: "new-enquiries",
                href: "/admin/enquiries?status=New",
                count: summary.newEnquiries,
                label: summary.newEnquiries === 1 ? "Enquiry" : "Enquiries",
                pill: "border-[#C2E7D3] hover:border-[#86EFAC] hover:bg-[#F2FDF6]",
                badge: "bg-[#DCFCE7] text-[#15803D]",
                arrow: "text-[#15803D]",
              },
            ]
              .filter(Boolean)
              .map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`group inline-flex h-9 items-center gap-2 rounded-full border bg-white px-3 text-xs font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-all active:scale-[0.98] ${item.pill}`}
                >
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${item.badge}`}
                  >
                    {item.count}
                  </span>
                  <span className="whitespace-nowrap">
                    {item.label}
                    {item.refCode && (
                      <span className="ml-1.5 font-mono text-[11px] font-medium text-[#64748B]">
                        {item.refCode}
                      </span>
                    )}
                  </span>
                  <ArrowRight
                    className={`size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 ${item.arrow}`}
                    aria-hidden="true"
                  />
                </Link>
              ))}
          </div>
        </div>
      )}

      {/* KPI Period Switch + Unified 4-KPI Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#64748B]">
            Showing{" "}
            <span className="font-semibold text-[#0D1A3D]">
              {isMonthView ? `This Month (${rangeLabel})` : "All Time"}
            </span>{" "}
            for revenue &amp; orders
          </p>

          <div
            role="group"
            aria-label="Filter KPI cards by time period"
            className="inline-flex items-center rounded-full border border-[#DCE3EE] bg-white p-1 shadow-2xs"
          >
            {[
              { id: "month", label: "This Month" },
              { id: "all", label: "All Time" },
            ].map((opt) => {
              const active = kpiRange === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setKpiRange(opt.id)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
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
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: isMonthView ? "Paid Revenue (Month)" : "Total Paid Revenue",
              value: formatNaira(totalRevenue),
              sub: `${paidOrdersCount} paid ${paidOrdersCount === 1 ? "order" : "orders"} · ${rangeLabel}`,
              icon: Wallet,
              tone: "gold",
              href: "/admin/payments?status=Paid",
            },
            {
              label: isMonthView ? "Orders (This Month)" : "Total Orders",
              value: totalOrdersCount,
              sub: `${pendingOrders} active · ${completedOrders} delivered`,
              icon: ShoppingBag,
              tone: "navy",
              href: "/admin/orders",
            },
            {
              label: "Users & Partners",
              value: totalCustomersCount,
              sub: `${wholesaleCount} wholesale · ${summary?.staffCount || 0} staff`,
              icon: Handshake,
              tone: "sky",
              href: "/admin/customers",
            },
            {
              label: "Active Products",
              value: activeProductsCount,
              sub: `${lowStockCount} low / out of stock`,
              icon: Package,
              tone: "emerald",
              href: "/admin/inventory",
            },
          ].map(({ label, value, sub, icon, tone, href }) => (
            <Link key={label} href={href} className="group block">
              <KpiCard
                label={label}
                value={value}
                hint={sub}
                icon={icon}
                tone={tone}
                loading={loadingLive && !summary}
                className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[#CFD8E6] group-hover:shadow-[0_10px_28px_-16px_rgba(13,26,61,0.18)]"
              />
            </Link>
          ))}
        </div>
      </div>

      {/* Shop Pickups: Today & Tomorrow (Africa/Lagos) */}
      {liveApi && (
        <AdminShopPickups
          shopPickups={summary?.shopPickups || null}
          loading={loadingLive && !summary}
        />
      )}

      {/* Live Charts Row */}
      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] sm:p-6">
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

            {!loadingLive && chartData.length > 0 && (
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

          {!loadingLive && chartData.length > 0 && (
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
            {loadingLive && !summary ? (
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
            ) : chartData.length === 0 ? (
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
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revWholesaleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0D1A3D" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#0D1A3D" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="revRetailGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#D9A73A" stopOpacity={0.34} />
                      <stop offset="100%" stopColor="#D9A73A" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="4 4"
                    stroke="#E8EEF5"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#64748B", fontWeight: 500 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `₦${(v / 1000000).toFixed(1)}m`
                        : v >= 1000
                          ? `₦${Math.round(v / 1000)}k`
                          : `₦${v}`
                    }
                  />
                  <Tooltip
                    cursor={{ stroke: "#CBD5E1", strokeWidth: 1, strokeDasharray: "4 4" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const total = payload.reduce(
                        (sum, entry) => sum + (Number(entry.value) || 0),
                        0
                      );
                      return (
                        <div className="min-w-[190px] rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)]">
                          <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[#64748B]">
                            {label}
                          </p>
                          <div className="mt-2 space-y-1.5">
                            {payload.map((entry) => (
                              <div
                                key={entry.dataKey}
                                className="flex items-center justify-between gap-4 text-xs"
                              >
                                <span className="flex items-center gap-1.5 text-gray-600">
                                  <span
                                    className="size-2 rounded-full"
                                    style={{ backgroundColor: entry.color }}
                                  />
                                  {entry.name}
                                </span>
                                <span className="font-semibold text-[#0D1A3D] tabular-nums">
                                  {formatNaira(entry.value || 0)}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2 text-xs font-bold text-[#0D1A3D]">
                            <span>Total</span>
                            <span className="tabular-nums">{formatNaira(total)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="wholesale"
                    name="Distributors"
                    stroke="#0D1A3D"
                    strokeWidth={2.5}
                    fill="url(#revWholesaleGrad)"
                    activeDot={{ r: 5, fill: "#0D1A3D", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="retail"
                    name="Standard Buyers"
                    stroke="#D9A73A"
                    strokeWidth={2.5}
                    fill="url(#revRetailGrad)"
                    activeDot={{ r: 5, fill: "#D9A73A", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          {/* Clean Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                  Inventory Alerts
                </h2>
                {!loadingLive && lowStockCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FEF8EA] px-1.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] tabular-nums">
                    {lowStockCount}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {loadingLive && !summary
                  ? "Checking stock levels…"
                  : lowStockCount > 0
                    ? (() => {
                        const outCount = lowStockItems.filter(
                          (i) => Math.max(0, Number(i.onHand) || 0) === 0
                        ).length;
                        const lowCount = Math.max(0, lowStockItems.length - outCount);
                        return [
                          outCount > 0 ? `${outCount} out of stock` : null,
                          lowCount > 0 ? `${lowCount} running low` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ");
                      })()
                    : "Active stock watch"}
              </p>
            </div>
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                !loadingLive && lowStockCount === 0
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
                  : "bg-[#FEF8EA] text-[#9A7218] ring-[#E9D5A1]"
              }`}
              aria-hidden="true"
            >
              {!loadingLive && lowStockCount === 0 ? (
                <CheckCircle2 className="size-4" strokeWidth={1.9} />
              ) : (
                <AlertTriangle className="size-4" strokeWidth={1.9} />
              )}
            </span>
          </div>

          {/* Body */}
          <div className="flex flex-1 flex-col">
            {loadingLive && !summary ? (
              <div className="divide-y divide-[#EEF2F7]">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-4 px-5 py-4 sm:px-6 ${
                      idx % 2 === 1 ? "bg-[#F6F8FC]" : "bg-white"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="size-2 shrink-0 animate-pulse rounded-full bg-[#E2E8F0]" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#E9EEF5]" />
                        <div className="h-2.5 w-2/5 animate-pulse rounded bg-[#F1F5F9]" />
                      </div>
                    </div>
                    <div className="space-y-1.5 text-right">
                      <div className="ml-auto h-3.5 w-14 animate-pulse rounded bg-[#E9EEF5]" />
                      <div className="ml-auto h-2.5 w-12 animate-pulse rounded bg-[#F1F5F9]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : lowStockItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                  <CheckCircle2 className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
                  Stock levels look healthy
                </p>
                <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-[#64748B]">
                  Every active product is comfortably above its alert threshold.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EDF1F7]">
                {lowStockItems.slice(0, 6).map((item, idx) => {
                  const qty = Math.max(0, Number(item.onHand) || 0);
                  const threshold = Math.max(
                    1,
                    Number(item.lowStockThreshold || item.reorderLevel) || 5
                  );
                  const isOut = qty === 0;
                  const unitMeta = getUnitMeta(item);
                  const unitWord = qty === 1 ? unitMeta.labelLower : unitMeta.pluralLower;
                  const targetHref = `/admin/products/${encodeURIComponent(item.slug || item.id)}`;
                  return (
                    <li key={item.id}>
                      <Link
                        href={targetHref}
                        className={`group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#EDF3FC] sm:px-6 ${
                          idx % 2 === 1 ? "bg-[#F6F8FC]" : "bg-white"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`size-2 shrink-0 rounded-full ${
                              isOut
                                ? "bg-rose-500 ring-4 ring-rose-50"
                                : "bg-amber-500 ring-4 ring-amber-50"
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D] transition-colors group-hover:text-[#1D4ED8]">
                              {item.productName || item.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11.5px] text-[#64748B] tabular-nums">
                              {item.sku ? `${item.sku} · ` : ""}Alert at {threshold}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <p
                            className={`text-[13px] font-bold leading-tight ${
                              isOut ? "text-rose-600" : "text-[#0D1A3D]"
                            }`}
                          >
                            {isOut ? "0 left" : `${qty} ${unitWord}`}
                          </p>
                          <p
                            className={`mt-0.5 text-[11px] font-medium leading-tight ${
                              isOut ? "text-rose-500" : "text-[#9A7218]"
                            }`}
                          >
                            {isOut ? "Out of stock" : "Low stock"}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Quiet Footer Action */}
          <Link
            href="/admin/inventory"
            className="flex items-center justify-between border-t border-[#EEF2F7] bg-[#FAFBFD] px-5 py-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F3F6FA] sm:px-6"
          >
            <span>
              {lowStockCount > 6
                ? `View all ${lowStockCount} alerts in inventory`
                : "Manage inventory"}
            </span>
            <ArrowRight className="size-3.5 text-[#64748B]" aria-hidden="true" />
          </Link>
        </section>
      </div>

      {/* Full-Width Recent Orders Table */}
      <AdminRecentOrders orders={recentOrders} loading={loadingLive} />
    </div>
  );
}
