"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { salesTrend as mockTrend } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { colorTokens } from "@/styles/colors";
import { StatusBadge } from "@/components/admin/AdminWidgets";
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
  const withImages = (Array.isArray(items) ? items : []).filter((i) => i?.image);
  const totalCount = Array.isArray(items) ? items.length : 0;

  if (withImages.length === 0) {
    return (
      <span className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
        <Package className="size-4" strokeWidth={1.6} aria-hidden="true" />
      </span>
    );
  }
  if (withImages.length === 1) {
    return (
      <span className="relative h-11 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
        <Image
          src={withImages[0].image}
          alt={withImages[0].name || "Order item"}
          fill
          sizes="40px"
          className="object-cover object-[50%_18%]"
        />
      </span>
    );
  }
  const visible = withImages.slice(0, 3);
  const overflow = Math.max(0, totalCount - visible.length);
  return (
    <div className="flex shrink-0 items-center -space-x-3.5 pr-1">
      {visible.map((item, idx) => (
        <span
          key={`${item.productId || item.sku || item.name || "item"}-${idx}`}
          style={{ zIndex: visible.length - idx }}
          className="relative h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] shadow-xs ring-2 ring-white"
        >
          <Image
            src={item.image}
            alt={item.name || "Order item"}
            fill
            sizes="36px"
            className="object-cover object-[50%_18%]"
          />
        </span>
      ))}
      {overflow > 0 && (
        <span className="relative z-0 flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] px-1.5 text-[10px] font-semibold text-white ring-2 ring-white tabular-nums">
          +{overflow}
        </span>
      )}
    </div>
  );
}

function AdminDeliveryCell({ order }) {
  const method = order?.deliveryMethod;
  const city = order?.shippingAddress?.city || order?.shippingAddress?.state || "";
  let Icon = MapPin;
  let iconClass = "bg-emerald-50 text-emerald-700";
  let title = "Shop pickup";
  let subtitle = "Abulegba";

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
        description: "Check live bundles on hand, bundle sizes, and low-stock products.",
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

        {/* Colorful 4-Card Staff KPI Strip */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: "Published Products", value: activeCount, sub: `${draftCount} drafts`, icon: Package, bar: "bg-[#0D1A3D]", iconBox: "bg-[#EEF1F7] text-[#0D1A3D]" },
            { label: "Categories", value: categoriesCount, sub: "Storefront navigation", icon: FolderTree, bar: "bg-sky-500", iconBox: "bg-sky-50 text-sky-700" },
            { label: "Published Reviews", value: publishedReviewsCount, sub: `${pendingReviewsCount} pending approval`, icon: MessageSquare, bar: "bg-emerald-500", iconBox: "bg-emerald-50 text-emerald-700" },
            { label: "Pending Tasks", value: pendingTotal, sub: "Drafts & reviews", icon: Clock, bar: "bg-amber-500", iconBox: "bg-[#FEF8EA] text-[#8E6514]" },
          ].map(({ label, value, sub, icon: Icon, bar, iconBox }) => (
            <div key={label} className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] ${bar}`} />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[#5B6C84]">{label}</span>
                <span className={`flex size-9 items-center justify-center rounded-xl ${iconBox}`}>
                  <Icon className="size-4" strokeWidth={1.8} />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
                {value}
              </p>
              <p className="mt-1.5 text-xs text-[#64748B]">{sub}</p>
            </div>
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

      {/* Pending Actions Banner (each action links directly to its page) */}
      {summary && pendingItemsCount > 0 && (
        <div
          role="status"
          className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] py-4 pl-6 pr-5 lg:flex-row lg:items-center"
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

        <section className="flex flex-col justify-between rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]">
                  <AlertTriangle className="size-4" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                    Inventory Alerts
                  </h2>
                  <p className="text-[11.5px] text-[#64748B]">
                    Low &amp; out-of-stock products
                  </p>
                </div>
              </div>
              {lowStockItems.length > 0 && (
                <span className="rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] tabular-nums">
                  {lowStockItems.length}
                </span>
              )}
            </div>

            {lowStockItems.length === 0 ? (
              <div className="mt-6 rounded-xl border border-[#DCE4DF] bg-[#F4F7F5] px-4 py-5 text-center">
                <p className="text-xs font-semibold text-[#1D5438]">
                  Inventory looks healthy
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#4A6356]">
                  All active products are above low-stock thresholds.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#EDF1F7] text-sm">
                {lowStockItems.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                        {item.productName || item.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#64748B]">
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
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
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
                <tbody className="divide-y divide-[#EDF1F7]">
                  {recentOrders.map((o) => {
                    const items = Array.isArray(o.items) ? o.items : [];
                    const totalPcs = items.reduce(
                      (sum, item) =>
                        sum +
                        Number(
                          item.totalPieces ||
                            (item.quantity || 1) * (item.bundleSize || 10)
                        ),
                      0
                    );
                    const typeLabel =
                      BUYER_ROLE_LABELS[o.customerType] ||
                      String(o.customerType || "Guest").replaceAll("_", " ");
                    return (
                      <tr
                        key={o.id}
                        className="group bg-white transition-colors duration-150 hover:bg-[#F7FAFE]"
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
                                {o.createdAt ? `${formatShortDate(o.createdAt)} · ` : ""}
                                {items.length} {items.length === 1 ? "product" : "products"}
                                {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                              </p>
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
                        </p>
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
                        className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#0D1A3D]"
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
