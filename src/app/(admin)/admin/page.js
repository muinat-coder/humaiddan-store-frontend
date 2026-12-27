"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
  Bike,
  ChevronRight,
  Clock,
  Eye,
  FolderTree,
  Handshake,
  MapPin,
  MessageSquare,
  Package,
  Percent,
  Plus,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { getUnitMeta } from "@/services";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend } from "@/mocks/dashboard";
import { formatNaira, formatRelativeTime } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { KpiCard } from "@/components/admin/AdminWidgets";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { Button } from "@/components/ui/button";

const BUYER_ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Distributor Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
  admin: "Admin",
  guest: "Guest",
};

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  verified: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30",
  pending: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
  refunded: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  confirmed: "bg-emerald-500",
  verified: "bg-emerald-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  rejected: "bg-rose-500",
  refunded: "bg-rose-500",
};

const FULFILLMENT_STEPS = [
  { key: "Order Placed", step: 1, color: "bg-amber-500", text: "text-[#8E6514]" },
  { key: "Confirmed", step: 2, color: "bg-[#0D1A3D]", text: "text-[#0D1A3D]" },
  { key: "Packing", step: 3, color: "bg-[#3B5BA9]", text: "text-[#22417E]" },
  { key: "Dispatched", step: 4, color: "bg-sky-500", text: "text-sky-700" },
  { key: "Delivered", step: 5, color: "bg-emerald-500", text: "text-emerald-700" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function AdminOrderThumb({ items = [] }) {
  return <OrderThumbStack items={items} size="md" fixedWidth />;
}

function AdminDeliveryCell({ order }) {
  const method = order?.deliveryMethod;
  const city = order?.shippingAddress?.city || order?.shippingAddress?.state || "";
  let Icon = MapPin;
  let iconClass = "bg-emerald-50 text-emerald-700";
  let title = "Shop pickup";
  let subtitle = "Abule Egba";

  if (method === "park") {
    Icon = Truck;
    iconClass = "bg-[#FEF8EA] text-[#9A7218]";
    title = "Park delivery";
    subtitle = city || "Tue & Fri";
  } else if (method === "dispatch") {
    Icon = Bike;
    iconClass = "bg-sky-50 text-sky-700";
    title = "Lagos rider";
    subtitle = city || "Doorstep";
  } else if (order?.shippingZone) {
    Icon = Truck;
    iconClass = "bg-[#EEF2F7] text-[#5B6C84]";
    title = order.shippingZone;
    subtitle = "";
  }

  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[13px] font-medium text-[#0D1A3D]">{title}</p>
        {subtitle && <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{subtitle}</p>}
      </div>
    </div>
  );
}

function AdminFulfillmentCell({ status }) {
  const normalized = normalizeOrderStatus(status);
  if (normalized.toLowerCase() === "cancelled") {
    return (
      <div className="min-w-[100px]">
        <p className="text-[12.5px] font-semibold text-rose-600">Cancelled</p>
        <div className="mt-1.5 h-1 w-full rounded-full bg-rose-200/80" aria-hidden="true" />
      </div>
    );
  }
  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === normalized.toLowerCase()) ||
    FULFILLMENT_STEPS[0];
  return (
    <div className="min-w-[104px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-[12.5px] font-semibold leading-none ${meta.text}`}>
          {meta.key}
        </span>
        <span className="text-[10px] font-medium text-[#94A3B8] tabular-nums">
          {meta.step}/5
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-1 rounded-full ${n <= meta.step ? meta.color : "bg-[#E2E8F0]"}`}
          />
        ))}
      </div>
    </div>
  );
}

function PaymentStatusPill({ status }) {
  const label = status || "Awaiting Verification";
  const key = String(label).toLowerCase();
  const pill = PAYMENT_PILL[key] || "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/15";
  const dot = PAYMENT_DOT[key] || "bg-gray-400";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none ${pill}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function normalizeRecentOrder(o) {
  if (o.orderRef) {
    return {
      id: o.orderRef,
      customerName: o.customer?.name || "Customer",
      customerEmail: o.customer?.email || "",
      customerType: o.buyerRole || "guest",
      deliveryMethod: o.deliveryMethod || "",
      shippingAddress: o.shippingAddress || null,
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      items: Array.isArray(o.items) ? o.items : [],
      createdAt: o.createdAt || "",
      total: o.total || 0,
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
  const [kpiRange, setKpiRange] = useState("month"); // "month" | "all"
  const [recentOrders, setRecentOrders] = useState(
    liveApi ? [] : mockOrders.slice(0, 5)
  );

  useEffect(() => {
    if (!liveApi) {
      setLoadingLive(false);
      return;
    }
    let active = true;
    setLoadingLive(true);
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;

        if (isStaffRole) {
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
      } finally {
        if (active) setLoadingLive(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, isStaffRole, getValidAccessToken]);

  const firstName = user?.name?.split(" ")[0] || (isStaffRole ? "Staff" : "Admin");

  /* ------------------------ Dedicated Staff Workspace ------------------------ */
  if (isStaffRole) {
    const activeCount = contentSummary ? contentSummary.activeProducts : products.length;
    const draftCount = contentSummary ? contentSummary.draftProducts : 0;
    const categoriesCount = contentSummary ? contentSummary.totalCategories : "-";
    const pendingReviewsCount = contentSummary ? contentSummary.pendingReviews : 0;
    const publishedReviewsCount = contentSummary ? contentSummary.publishedReviews : "-";

    const manageLinks = [
      {
        title: "Add New Product",
        description: "Upload multiple photos, drag to reorder, and publish straight to the storefront.",
        href: "/admin/products/new",
        icon: Plus,
        iconBox: "bg-[#EEF2FA] text-[#0D1A3D]",
      },
      {
        title: "Manage Products",
        description: "Edit descriptions, galleries, publish drafts, or update sizing details.",
        href: "/admin/products",
        icon: Package,
        iconBox: "bg-sky-50 text-sky-700",
      },
      {
        title: "Categories",
        description: "Organize the 10 storefront categories, cover photos, and subcategories.",
        href: "/admin/categories",
        icon: FolderTree,
        iconBox: "bg-emerald-50 text-emerald-700",
      },
      {
        title: "Moderate Reviews",
        description: "Approve or hide customer reviews submitted by verified buyers.",
        href: "/admin/reviews",
        icon: MessageSquare,
        iconBox: "bg-[#FEF8EA] text-[#8E6514]",
      },
    ];

    const referenceLinks = [
      {
        title: "Inventory Stock",
        description: "Check live stock on hand, pack sizes, and low-stock products.",
        href: "/admin/inventory",
        icon: Warehouse,
      },
      {
        title: "Pricing & Tiers",
        description: "View Bundle Base, Distributor, and Distributor Premium (-8%) rates.",
        href: "/admin/pricing",
        icon: Tag,
      },
      {
        title: "Active Promotions",
        description: "Check active discount codes, audience roles, and expiry dates.",
        href: "/admin/promotions",
        icon: Percent,
      },
    ];

    const pendingTotal = Number(pendingReviewsCount || 0) + Number(draftCount || 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
                Welcome back, {firstName}
              </h1>
              <span className="rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                Staff Workspace
              </span>
            </div>
            <p className="mt-1 text-[13.5px] text-gray-500">
              Manage catalog products, categories, and reviews - plus read-only access to inventory, pricing, and promotions.
            </p>
          </div>
          <Button asChild size="sm" shape="pill" className="h-10 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]">
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>

        {(pendingReviewsCount > 0 || draftCount > 0) && (
          <div
            role="status"
            className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] py-4 pl-6 pr-5 sm:flex-row sm:items-center"
          >
            <span
              aria-hidden="true"
              className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
            />
            <div className="flex items-start gap-3.5 sm:items-center">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
                <Clock className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-[#0D1A3D]">
                  Pending tasks
                </p>
                <p className="mt-0.5 text-xs text-[#6B5D42]">
                  Select an item below to open it directly.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {pendingReviewsCount > 0 && (
                <Link
                  href="/admin/reviews"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DFCFA8] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#8E6514] hover:bg-[#FFF9EA]"
                >
                  <span className="rounded-full bg-[#FEF3D1] px-2 py-0.5 text-[11px] font-bold text-[#8E6514] tabular-nums">
                    {pendingReviewsCount}
                  </span>
                  <span>{pendingReviewsCount === 1 ? "Review" : "Reviews"}</span>
                  <ArrowRight className="size-3.5 text-[#9A7A2E]" aria-hidden="true" />
                </Link>
              )}
              {draftCount > 0 && (
                <Link
                  href="/admin/products"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DFCFA8] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#8E6514] hover:bg-[#FFF9EA]"
                >
                  <span className="rounded-full bg-[#FEF3D1] px-2 py-0.5 text-[11px] font-bold text-[#8E6514] tabular-nums">
                    {draftCount}
                  </span>
                  <span>{draftCount === 1 ? "Draft product" : "Draft products"}</span>
                  <ArrowRight className="size-3.5 text-[#9A7A2E]" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Consistent 4-Card Staff KPI Strip */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {[
            { label: "Published Products", value: activeCount, sub: `${draftCount} drafts`, icon: Package, tone: "navy" },
            { label: "Categories", value: categoriesCount, sub: "Storefront navigation", icon: FolderTree, tone: "sky" },
            { label: "Published Reviews", value: publishedReviewsCount, sub: `${pendingReviewsCount} pending approval`, icon: MessageSquare, tone: "emerald" },
            { label: "Pending Tasks", value: pendingTotal, sub: "Drafts & reviews", icon: Clock, tone: "gold" },
          ].map(({ label, value, sub, icon, tone }) => (
            <KpiCard
              key={label}
              label={label}
              value={value}
              hint={sub}
              icon={icon}
              tone={tone}
              loading={loadingLive && !contentSummary}
            />
          ))}
        </div>

        {/* Manage Section */}
        <section>
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
            Manage Content & Catalog
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {manageLinks.map(({ title, description, href, icon: Icon, iconBox }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] transition-all hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-12px_rgba(13,26,61,0.14)]"
              >
                <div>
                  <span className={`flex size-10 items-center justify-center rounded-xl ${iconBox}`}>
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
                  <span>Manage</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* View Only Reference Section */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
              Reference (View Only)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              <Eye className="size-3" aria-hidden="true" />
              Read-only
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {referenceLinks.map(({ title, description, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-[#F9FBFD] p-5 transition-all hover:border-[#CFD8E6] hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#5B6C84] ring-1 ring-inset ring-[#DCE3EE]">
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#64748B] ring-1 ring-inset ring-[#E2E8F0]">
                      View only
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-sm font-semibold text-[#0D1A3D]">
                    {title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {description}
                  </p>
                </div>
                <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#475569] group-hover:text-[#0D1A3D]">
                  <span>View</span>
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

        <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button
            asChild
            variant="outlineWhite"
            size="sm"
            shape="rounded"
            className="h-10 justify-center sm:h-9"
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
            className="h-10 justify-center bg-[#0D1A3D] text-white hover:bg-[#162857] sm:h-9"
          >
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Mobile Quick Shortcuts (1-tap access without opening the menu) */}
      <div className="grid grid-cols-4 gap-2 md:hidden">
        {[
          { href: "/admin/orders", label: "Orders", icon: ShoppingBag, tone: "bg-[#EEF2FB] text-[#0D1A3D]" },
          { href: "/admin/pricing", label: "Pricing", icon: Tag, tone: "bg-[#FEF8EA] text-[#8E6514]" },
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

      {/* Pending Actions Banner (each action links directly to its page) */}
      {summary && pendingItemsCount > 0 && (
        <div
          role="status"
          className="relative flex flex-col justify-between gap-3.5 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] p-4 pl-5 sm:gap-4 sm:py-4 sm:pl-6 sm:pr-5 lg:flex-row lg:items-center"
        >
          <span
            aria-hidden="true"
            className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
          />
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
              <Clock className="size-4" strokeWidth={1.8} aria-hidden="true" />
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
          <div className="flex flex-wrap items-center gap-2">
            {[
              awaitingPayments > 0 && {
                href: "/admin/payments",
                count: awaitingPayments,
                label: awaitingPayments === 1 ? "Payment proof" : "Payment proofs",
              },
              summary.pendingWholesaleApps > 0 && {
                href: "/admin/wholesale",
                count: summary.pendingWholesaleApps,
                label:
                  summary.pendingWholesaleApps === 1
                    ? "Distributor application"
                    : "Distributor applications",
              },
              summary.pendingReviews > 0 && {
                href: "/admin/reviews",
                count: summary.pendingReviews,
                label: summary.pendingReviews === 1 ? "Review" : "Reviews",
              },
              summary.newEnquiries > 0 && {
                href: "/admin/enquiries",
                count: summary.newEnquiries,
                label: summary.newEnquiries === 1 ? "Enquiry" : "Enquiries",
              },
            ]
              .filter(Boolean)
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DFCFA8] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#8E6514] hover:bg-[#FFF9EA]"
                >
                  <span className="rounded-full bg-[#FEF3D1] px-2 py-0.5 text-[11px] font-bold text-[#8E6514] tabular-nums">
                    {item.count}
                  </span>
                  <span>{item.label}</span>
                  <ArrowRight className="size-3.5 text-[#9A7A2E]" aria-hidden="true" />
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
              label: isMonthView ? "Revenue (This Month)" : "Total Revenue",
              value: formatNaira(totalRevenue),
              sub: `${paidOrdersCount} paid ${paidOrdersCount === 1 ? "order" : "orders"} · ${rangeLabel}`,
              icon: Wallet,
              tone: "gold",
              href: "/admin/payments",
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

      {/* Live Charts Row */}
      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,38,0.04)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                  6-Month Revenue Trend
                </h2>
                {summary && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                    Live
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                Monthly order volume split across Distributors and Standard Buyers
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
                    No revenue data yet
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Completed and active orders from the last 6 months will chart here automatically.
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
                          <div className="mt-2 space-y-1.5 text-xs">
                            {payload.map((entry) => (
                              <div
                                key={entry.dataKey}
                                className="flex items-center justify-between gap-4"
                              >
                                <span className="flex items-center gap-1.5 text-[#475569]">
                                  <span
                                    className="size-2 rounded-full"
                                    style={{ backgroundColor: entry.color }}
                                  />
                                  <span>{entry.name}</span>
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

        <section className="flex flex-col justify-between rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]">
                  <AlertTriangle className="size-4" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                    Inventory Alerts
                  </h2>
                  <p className="text-[11.5px] text-[#64748B]">
                    Live low &amp; out-of-stock count
                  </p>
                </div>
              </div>
              {!loadingLive && lowStockCount > 0 && (
                <span className="rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[11px] font-bold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] tabular-nums">
                  {lowStockCount}
                </span>
              )}
            </div>

            {loadingLive && !summary ? (
              <div className="mt-4 space-y-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="space-y-1.5 py-1">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#E9EEF5]" />
                    <div className="h-2 w-full animate-pulse rounded-full bg-[#F1F5F9]" />
                  </div>
                ))}
              </div>
            ) : lowStockItems.length === 0 ? (
              <div className="mt-6 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] px-4 py-6 text-center">
                <p className="text-xs font-semibold text-[#1D5438]">
                  Inventory looks healthy
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#4A6356]">
                  All active products are above the 20-bundle alert threshold.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#EDF1F7]">
                {lowStockItems.slice(0, 6).map((item) => {
                  const qty = Math.max(0, Number(item.onHand) || 0);
                  const isOut = qty === 0;
                  const pct = Math.min(100, Math.round((qty / 20) * 100));
                  return (
                    <li key={item.id} className="py-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                            {item.productName || item.name}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10.5px] text-[#64748B]">
                            {item.sku}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ring-1 ring-inset ${
                              isOut
                                ? "bg-rose-50 text-rose-700 ring-rose-200"
                                : "bg-[#FEF8EA] text-[#8E6514] ring-[#E9D5A1]"
                            }`}
                          >
                            {isOut ? "Out of stock" : "Low inventory"}
                          </span>
                          <p className="mt-1 text-[11px] font-bold text-[#0D1A3D] tabular-nums">
                            {qty}{" "}
                            {qty === 1
                              ? getUnitMeta(item).labelLower
                              : getUnitMeta(item).pluralLower}{" "}
                            left
                          </p>
                        </div>
                      </div>
                      <div
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
                      >
                        <div
                          className={`h-full rounded-full ${
                            isOut ? "bg-rose-500" : "bg-amber-500"
                          }`}
                          style={{ width: `${isOut ? 0 : Math.max(8, pct)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Button
            asChild
            variant="outlineWhite"
            size="sm"
            shape="pill"
            className="mt-5 h-9 w-full border-[#DCE3EE] text-xs font-semibold normal-case tracking-normal"
          >
            <Link href="/admin/inventory">
              <span>Manage inventory</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </section>
      </div>

      {/* Full-Width Recent Orders Table (aligned with buyer dashboard) */}
      <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDF1F7] px-5 py-4.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
              <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[16.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                Recent orders
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                Latest orders placed across Standard Buyers and Distributors
              </p>
            </div>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
          >
            <span>View all orders</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-[#64748B]">
            No orders placed yet.
          </p>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[880px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th className="whitespace-nowrap py-3.5 pl-6 pr-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Order
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Customer
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Delivery
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Payment
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Fulfillment
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Total
                    </th>
                    <th className="py-3.5 pl-3 pr-6 text-right">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {recentOrders.map((o) => {
                    const items = Array.isArray(o.items) ? o.items : [];
                    const totalPcs = items.reduce((sum, item) => {
                      const uType = String(item.unitType || "bundle").toLowerCase();
                      if (uType === "bale") return sum;
                      const bSize = uType === "piece" ? 1 : item.bundleSize || 10;
                      return sum + Number(item.totalPieces || (item.quantity || 1) * bSize);
                    }, 0);
                    const typeLabel =
                      BUYER_ROLE_LABELS[o.customerType] ||
                      String(o.customerType || "Guest").replaceAll("_", " ");
                    return (
                      <tr
                        key={o.id}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-4 pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            <AdminOrderThumb items={items} />
                            <div className="min-w-0">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(o.id)}`}
                                className="font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D] hover:underline"
                              >
                                {o.id}
                              </Link>
                              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                                {items.length} {items.length === 1 ? "product" : "products"}
                                {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                              </p>
                              {o.createdAt && (
                                <p className="mt-0.5 truncate text-[11px] font-medium text-[#64748B]">
                                  <span>{formatShortDate(o.createdAt)}</span>
                                  <span className="mx-1 text-[#CBD5E1]">·</span>
                                  <span className="font-semibold text-[#8C6A1D]">
                                    {formatRelativeTime(o.createdAt)}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] font-display text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-[#DCE3EE]">
                              {getInitials(o.customerName)}
                            </span>
                            <div className="min-w-0 leading-tight">
                              <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                                {o.customerName}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                                {typeLabel}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <AdminDeliveryCell order={o} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <PaymentStatusPill status={o.paymentStatus} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <AdminFulfillmentCell status={o.status} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 text-right align-middle font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                          {formatNaira(o.total || 0)}
                        </td>
                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(o.id)}`}
                            aria-label={`View order ${o.id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors duration-150 group-hover:border-[#0D1A3D] group-hover:bg-[#0D1A3D] group-hover:text-white"
                          >
                            <span>View</span>
                            <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {recentOrders.map((o) => {
                const items = Array.isArray(o.items) ? o.items : [];
                return (
                  <li key={o.id} className="space-y-3 bg-white px-4 py-4">
                    <div className="flex items-start gap-3">
                      <AdminOrderThumb items={items} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-mono text-[13px] font-semibold text-[#0D1A3D]">
                            {o.id}
                          </p>
                          <p className="font-display text-[14.5px] font-semibold text-[#0D1A3D] tabular-nums">
                            {formatNaira(o.total || 0)}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {o.customerName}
                          {o.createdAt ? ` · ${formatShortDate(o.createdAt)}` : ""}
                        </p>
                        {o.createdAt && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#8C6A1D]">
                            {formatRelativeTime(o.createdAt)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
                      <AdminDeliveryCell order={o} />
                      <PaymentStatusPill status={o.paymentStatus} />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <AdminFulfillmentCell status={o.status} />
                      <Link
                        href={`/admin/orders/${encodeURIComponent(o.id)}`}
                        className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D]"
                      >
                        <span>View</span>
                        <ChevronRight className="size-3.5" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
