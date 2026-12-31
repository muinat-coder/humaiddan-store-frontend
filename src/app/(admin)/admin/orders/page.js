"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { matchesSmartSearch } from "@/lib/smart-search";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bike,
  ChevronRight,
  Download,
  MapPin,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Truck,
  CheckCircle2,
  ShoppingBag,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, formatRelativeTime } from "@/lib/format";
import { ORDER_STATUSES, getOrderStatusLabel, normalizeOrderStatus } from "@/lib/constants";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { MobileRowActions, TableRowActions } from "@/components/admin/RowActions";

const QuickWhatsAppOrderModal = dynamic(
  () =>
    import("@/components/admin/QuickWhatsAppOrderModal").then(
      (m) => m.QuickWhatsAppOrderModal
    ),
  { ssr: false }
);
const OrderDocumentModal = dynamic(
  () =>
    import("@/components/admin/OrderDocumentModal").then(
      (m) => m.OrderDocumentModal
    ),
  { ssr: false }
);
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { OrderSourceBadge } from "@/components/shared/OrderSourceBadge";
import { Select } from "@/components/ui/select";
import { downloadOrdersCsv } from "@/components/dashboard/DistributorTabs";

const READY_TO_SHIP_TAB = "Ready to Ship";
const STATUS_TABS = ["All", READY_TO_SHIP_TAB, ...ORDER_STATUSES];

function isReadyToShip(order) {
  const payment = String(order?.paymentStatus || "").toLowerCase();
  const status = normalizeOrderStatus(order?.status);
  return (
    ["paid", "verified", "confirmed"].includes(payment) &&
    ["Confirmed", "Packing"].includes(status)
  );
}

const BUYER_ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Distributor Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
  admin: "Admin",
  guest: "Guest",
};

const PAYMENT_TEXT = {
  paid: "text-emerald-700",
  confirmed: "text-emerald-700",
  verified: "text-emerald-700",
  "part payment": "text-[#9A6B16]",
  "part paid": "text-[#9A6B16]",
  "awaiting verification": "text-[#9A6B16]",
  pending: "text-[#9A6B16]",
  rejected: "text-rose-700",
  refunded: "text-rose-700",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  confirmed: "bg-emerald-500",
  verified: "bg-emerald-500",
  "part payment": "bg-amber-500",
  "part paid": "bg-amber-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  rejected: "bg-rose-500",
  refunded: "bg-rose-500",
};

const CHANNEL_LEGEND = [
  { id: "web", label: "Website", dot: "bg-[#CBD5E1]" },
  { id: "whatsapp", label: "WhatsApp", dot: "bg-emerald-500" },
  { id: "walkin", label: "Walk-in", dot: "bg-amber-500" },
  { id: "phone", label: "Phone", dot: "bg-sky-500" },
  { id: "admin", label: "Manual", dot: "bg-slate-400" },
];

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

function formatDateLabel(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function DeliveryCell({ order, compact = false }) {
  const method = order?.deliveryMethod;
  const city = order?.shippingAddress?.city || order?.shippingAddress?.state || "";
  let Icon = MapPin;
  let title = "Shop pickup";
  let subtitle = "Abule Egba";

  if (method === "park") {
    Icon = Truck;
    title = "Park delivery";
    subtitle = city || "Tue & Fri";
  } else if (method === "dispatch") {
    Icon = Bike;
    title = "Lagos rider";
    subtitle = city || "Doorstep";
  } else if (order?.shippingZone) {
    Icon = Truck;
    title = order.shippingZone;
    subtitle = "";
  }

  return (
    <div className={`flex min-w-0 items-center ${compact ? "gap-1.5" : "gap-2.5"}`}>
      <span
        className={`flex shrink-0 items-center justify-center rounded-lg bg-[#F5F7FB] text-[#526379] ring-1 ring-inset ring-[#E6ECF4] ${
          compact ? "size-6" : "hidden size-7 xl:flex"
        }`}
      >
        <Icon className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[12px] font-medium text-[#0D1A3D] xl:text-[12.5px]">{title}</p>
        {subtitle && (
          <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-[11px]">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function FulfillmentCell({ status, order, busy, onMarkShipped }) {
  const normalized = normalizeOrderStatus(status);
  if (normalized.toLowerCase() === "cancelled") {
    return (
      <div className="min-w-0 xl:min-w-[116px]">
        <p className="text-[12px] font-semibold leading-none text-rose-600 xl:text-[12.5px]">Cancelled</p>
        <div className="mt-2 h-[3px] w-full max-w-[100px] rounded-full bg-rose-200/80 xl:max-w-[112px]" aria-hidden="true" />
      </div>
    );
  }
  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === normalized.toLowerCase()) ||
    FULFILLMENT_STEPS[0];
  const canShip = order && isReadyToShip(order) && !order.shippedAt;
  return (
    <div className="min-w-0 xl:min-w-[116px]">
      <p className={`truncate text-[12px] font-semibold leading-none xl:text-[12.5px] ${meta.text}`}>
        {getOrderStatusLabel(meta.key)}
      </p>
      <div className="mt-2 grid max-w-[100px] grid-cols-5 gap-1 xl:max-w-[112px]" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-[3px] rounded-full ${n <= meta.step ? meta.color : "bg-[#E2E8F0]"}`}
          />
        ))}
      </div>
      {order?.shippedAt ? (
        <p className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate text-[10.5px] font-medium text-sky-700 tabular-nums xl:text-[11px]">
          <Truck className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">Shipped {formatDateLabel(order.shippedAt)}</span>
        </p>
      ) : canShip && onMarkShipped ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onMarkShipped(order)}
          className="mt-1.5 inline-flex h-6 max-w-full cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2 text-[10px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200/90 transition-colors hover:bg-sky-700 hover:text-white hover:ring-sky-700 active:scale-[0.97] disabled:opacity-50 xl:px-2.5 xl:text-[10.5px]"
        >
          <Truck className="size-2.5 shrink-0" aria-hidden="true" />
          <span>{busy ? "Saving..." : "Mark shipped"}</span>
        </button>
      ) : null}
    </div>
  );
}

function PaymentInline({ status, balanceDue, align = "right" }) {
  const label = status || "Awaiting Verification";
  const key = String(label).toLowerCase();
  const textClass = PAYMENT_TEXT[key] || "text-[#64748B]";
  const dot = PAYMENT_DOT[key] || "bg-slate-400";
  const displayLabel =
    key === "awaiting verification" ? (
      <>
        Awaiting<span className="hidden xl:inline"> verification</span>
      </>
    ) : key === "part payment" ? (
      "Part paid"
    ) : (
      label
    );
  return (
    <div className={`flex flex-col ${align === "right" ? "items-end" : "items-start"}`}>
      <span
        className={`inline-flex items-center gap-1 whitespace-nowrap text-[10.5px] font-medium leading-none xl:gap-1.5 xl:text-[11px] ${textClass}`}
      >
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span>{displayLabel}</span>
      </span>
      {key === "part payment" && Number(balanceDue) > 0 && (
        <span className="mt-0.5 text-[10.5px] font-medium text-[#94A3B8] tabular-nums">
          {formatNaira(balanceDue)} due
        </span>
      )}
    </div>
  );
}

function normalizeOrder(o) {
  if (o.orderRef) {
    return {
      ...o,
      id: o.orderRef,
      userId: o.user ? String(o.user) : "",
      customerName: o.customer?.name || "Customer",
      customerEmail: o.customer?.email || "",
      customerType: o.buyerRole || "guest",
      date: o.createdAt ? String(o.createdAt) : "",
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      status: normalizeOrderStatus(o.status),
      total: o.total || 0,
      items: Array.isArray(o.items) ? o.items : [],
      itemCount: Array.isArray(o.items) ? o.items.length : 0,
    };
  }
  return {
    ...o,
    status: normalizeOrderStatus(o.status),
    items: Array.isArray(o.items) ? o.items : [],
    itemCount: Array.isArray(o.items) ? o.items.length : 0,
  };
}

const ORDER_STATUS_DOT = {
  [READY_TO_SHIP_TAB]: "bg-sky-500",
  "Order Placed": "bg-amber-500",
  Confirmed: "bg-[#0D1A3D]",
  Packing: "bg-blue-600",
  Dispatched: "bg-sky-500",
  Delivered: "bg-emerald-500",
  Cancelled: "bg-rose-500",
};

const CHANNEL_OPTIONS = [
  { value: "all", label: "All channels" },
  { value: "web", label: "Website", dot: "bg-[#0D1A3D]" },
  { value: "whatsapp", label: "WhatsApp", dot: "bg-emerald-500" },
  { value: "walkin", label: "Walk-in", dot: "bg-amber-500" },
  { value: "phone", label: "Phone call", dot: "bg-sky-500" },
  { value: "admin", label: "Other admin", dot: "bg-slate-500" },
];

const DATE_FILTER_OPTIONS = [
  { id: "all", label: "All time", short: "All time" },
  { id: "today", label: "Today", short: "Today" },
  { id: "week", label: "This week", short: "Week" },
  { id: "month", label: "This month", short: "Month" },
  { id: "3months", label: "Last 3 months", short: "3 months" },
];

function getOrderDateCutoff(range) {
  const now = new Date();
  if (range === "today") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  }
  if (range === "week") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const day = start.getDay(); // 0 = Sun, 1 = Mon
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    return start;
  }
  if (range === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  }
  if (range === "3months") {
    return new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
  }
  return null;
}

export default function AdminOrdersPage() {
  const mockOrders = useAdminStore((state) => state.orders);
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockOrders.map(normalizeOrder));
  const [loading, setLoading] = useState(liveApi);
  const [dateFilter, setDateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [busyId, setBusyId] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [docModal, setDocModal] = useState({ open: false, order: null, mode: "print" });
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    function onKeyDown(e) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        !document.activeElement?.isContentEditable
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (["whatsapp", "order", "walkin", "phone"].includes(sp.get("new"))) {
        setWaModalOpen(true);
      }
    }
  }, []);

  async function refreshOrders(silent = false) {
    if (!liveApi) return;
    if (silent) setRefreshing(true);
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getOrders(token, { limit: 100 });
      setOrders((res?.data || []).map(normalizeOrder));
    } catch (err) {
      toast.error(err?.message || "Could not refresh orders.");
    } finally {
      if (silent) setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrders(token, { limit: 100 });
        if (active) setOrders((res?.data || []).map(normalizeOrder));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  function handleSort(key) {
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "id" || key === "customer" ? "asc" : "desc");
    }
  }

  async function handleMarkShipped(order) {
    const id = order.id;
    const nowIso = new Date().toISOString();
    setBusyId(id);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        const res = await adminApi.updateOrder(id, { status: "Dispatched" }, token);
        const updated = res?.data;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === id
              ? normalizeOrder({
                  ...o,
                  ...(updated || { status: "Dispatched", shippedAt: nowIso }),
                })
              : o
          )
        );
        const shippedLabel = formatDateLabel(updated?.shippedAt || nowIso);
        toast.success(`${id} marked as shipped on ${shippedLabel}`);
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === id
              ? { ...o, status: "Dispatched", shippedAt: o.shippedAt || nowIso }
              : o
          )
        );
        toast.success(`${id} marked as shipped on ${formatDateLabel(nowIso)}`);
      }
    } catch (err) {
      toast.error(err.message || "Could not mark order as shipped.");
    } finally {
      setBusyId("");
    }
  }

  const dateScopedOrders = useMemo(() => {
    const cutoff = getOrderDateCutoff(dateFilter);
    if (!cutoff) return orders;
    return orders.filter((o) => {
      const raw = o.createdAt || o.date;
      if (!raw) return false;
      const dt = new Date(raw);
      return !Number.isNaN(dt.getTime()) && dt >= cutoff;
    });
  }, [orders, dateFilter]);

  const dateScopedTotal = useMemo(
    () =>
      dateScopedOrders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [dateScopedOrders]
  );

  const orderMetrics = useMemo(() => {
    const active = dateScopedOrders.filter((o) => o.status !== "Cancelled");
    const ready = dateScopedOrders.filter(isReadyToShip);
    const shipping = dateScopedOrders.filter((o) => o.status === "Dispatched");
    const delivered = dateScopedOrders.filter((o) => o.status === "Delivered");
    const sum = (arr) => arr.reduce((s, o) => s + (Number(o.total) || 0), 0);
    return {
      allCount: dateScopedOrders.length,
      allSum: sum(active),
      readyCount: ready.length,
      readySum: sum(ready),
      shippingCount: shipping.length,
      shippingSum: sum(shipping),
      deliveredCount: delivered.length,
      deliveredSum: sum(delivered),
    };
  }, [dateScopedOrders]);

  const filtered = useMemo(() => {
    const list = dateScopedOrders.filter((o) => {
      if (statusFilter === READY_TO_SHIP_TAB) {
        if (!isReadyToShip(o)) return false;
      } else if (statusFilter !== "All" && o.status !== statusFilter) {
        return false;
      }
      if (sourceFilter !== "all") {
        const orderSrc = String(o.source || "web").toLowerCase();
        if (orderSrc !== sourceFilter) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${o.id} ${o.customerName} ${o.customerEmail || ""}`.toLowerCase();
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "id") {
        cmp = String(a.id || "").localeCompare(String(b.id || ""));
      } else if (sortKey === "customer") {
        cmp = String(a.customerName || "").localeCompare(String(b.customerName || ""));
      } else if (sortKey === "status") {
        cmp = String(a.status || "").localeCompare(String(b.status || ""));
      } else if (sortKey === "shippedAt") {
        cmp =
          (a.shippedAt ? new Date(a.shippedAt).getTime() : 0) -
          (b.shippedAt ? new Date(b.shippedAt).getTime() : 0);
      } else if (sortKey === "total") {
        cmp = Number(a.total || 0) - Number(b.total || 0);
      } else {
        const da = new Date(a.createdAt || a.date || 0).getTime() || 0;
        const db = new Date(b.createdAt || b.date || 0).getTime() || 0;
        cmp = da - db;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [dateScopedOrders, statusFilter, sourceFilter, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const showPackingSummary =
    statusFilter === READY_TO_SHIP_TAB ||
    statusFilter === "Packing" ||
    statusFilter === "Dispatched";

  const packingSummary = useMemo(() => {
    if (!showPackingSummary) {
      return { totalBundles: 0, totalPieces: 0, products: [] };
    }
    const productMap = new Map();
    let totalBundles = 0;
    let totalPieces = 0;
    for (const o of filtered) {
      for (const item of o.items || []) {
        const qty = Number(item.quantity) || 1;
        const uType = String(item.unitType || "bundle").toLowerCase();
        const bundleSize = uType === "bundle" ? Number(item.bundleSize) || 10 : 1;
        const itemPieces = uType === "bale" ? 0 : Number(item.totalPieces || qty * bundleSize);
        totalBundles += qty;
        totalPieces += itemPieces;
        const key = item.sku || item.productId || item.name;
        const existing = productMap.get(key) || {
          key,
          name: item.name || "Product",
          sku: item.sku || "",
          bundles: 0,
          pieces: 0,
          ordersCount: 0,
        };
        existing.bundles += qty;
        existing.pieces += itemPieces;
        existing.ordersCount += 1;
        productMap.set(key, existing);
      }
    }
    return {
      totalBundles,
      totalPieces,
      products: Array.from(productMap.values()).sort((a, b) => b.bundles - a.bundles),
    };
  }, [filtered, showPackingSummary]);

  const filteredUnits = useMemo(() => {
    let bundles = 0;
    let bales = 0;
    let pieces = 0;
    for (const o of filtered) {
      if (o.status === "Cancelled") continue;
      for (const item of o.items || []) {
        const qty = Number(item.quantity) || 1;
        const uType = String(item.unitType || "bundle").toLowerCase();
        if (uType === "bale") {
          bales += qty;
        } else if (uType === "piece" || uType === "single") {
          pieces += qty;
        } else {
          bundles += qty;
        }
      }
    }
    return [
      bundles > 0 && { value: bundles, label: bundles === 1 ? "bundle" : "bundles" },
      bales > 0 && { value: bales, label: bales === 1 ? "bale" : "bales" },
      pieces > 0 && { value: pieces, label: pieces === 1 ? "piece" : "pieces" },
    ].filter(Boolean);
  }, [filtered]);

  const statusCounts = useMemo(() => {
    const counts = { All: dateScopedOrders.length, [READY_TO_SHIP_TAB]: 0 };
    for (const o of dateScopedOrders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
      if (isReadyToShip(o)) counts[READY_TO_SHIP_TAB] += 1;
    }
    return counts;
  }, [dateScopedOrders]);

  const railTabs = useMemo(
    () =>
      STATUS_TABS.filter(
        (st) => st === "All" || (statusCounts[st] || 0) > 0 || statusFilter === st
      ).map((st) => ({
        id: st,
        label:
          st === "All"
            ? "All"
            : st === READY_TO_SHIP_TAB
              ? READY_TO_SHIP_TAB
              : getOrderStatusLabel(st),
        count: statusCounts[st] || 0,
        dot: st === "All" ? null : ORDER_STATUS_DOT[st] || "bg-slate-400",
      })),
    [statusCounts, statusFilter]
  );

  const activeChips = [
    statusFilter !== "All" && {
      key: "status",
      label:
        statusFilter === READY_TO_SHIP_TAB
          ? statusFilter
          : getOrderStatusLabel(statusFilter),
      clear: () => {
        setStatusFilter("All");
        setPage(1);
      },
    },
    dateFilter !== "all" && {
      key: "date",
      label: DATE_FILTER_OPTIONS.find((o) => o.id === dateFilter)?.label || dateFilter,
      clear: () => {
        setDateFilter("all");
        setPage(1);
      },
    },
    sourceFilter !== "all" && {
      key: "source",
      label: CHANNEL_OPTIONS.find((c) => c.value === sourceFilter)?.label || sourceFilter,
      clear: () => {
        setSourceFilter("all");
        setPage(1);
      },
    },
    query.trim() && {
      key: "query",
      label: `“${query.trim()}”`,
      clear: () => {
        setQuery("");
        setPage(1);
      },
    },
  ].filter(Boolean);

  function clearAllFilters() {
    setDateFilter("all");
    setStatusFilter("All");
    setSourceFilter("all");
    setQuery("");
    setPage(1);
  }

  function SortIndicator({ column }) {
    if (sortKey !== column) {
      return (
        <ArrowUpDown
          className="size-3 shrink-0 text-[#9AA8BC] opacity-70 transition-opacity group-hover/th:opacity-100"
          aria-hidden="true"
        />
      );
    }
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Orders"
        description="Track fulfillment, verify transfers, and add WhatsApp, walk-in, or phone orders."
        actions={
          <>
            <button
              type="button"
              disabled={refreshing || !liveApi}
              onClick={() => void refreshOrders(true)}
              title="Refresh orders"
              aria-label="Refresh orders"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#526379] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] hover:text-[#0D1A3D] disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
            <Link
              href="/admin/orders/shipping"
              className="inline-flex h-10 touch-manipulation select-none items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] hover:bg-[#F7F9FC] sm:px-4"
            >
              <PackageCheck className="size-3.5" aria-hidden="true" />
              <span className="sm:hidden">Shipping</span>
              <span className="hidden sm:inline">Shipping Orders</span>
            </Link>
            {!isStaff && orders.length > 0 && (
              <button
                type="button"
                onClick={() => downloadOrdersCsv(filtered)}
                className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] sm:inline-flex"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setWaModalOpen(true)}
              className="inline-flex h-10 touch-manipulation select-none cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors active:scale-[0.98] hover:bg-[#162857] sm:px-5"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">Add New Order</span>
            </button>
          </>
        }
      />

      {/* 4 Interactive KPI Cards Aligned with /admin/payments */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("All");
            setPage(1);
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#0D1A3D]/40 sm:p-5 ${
            statusFilter === "All"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/12"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              All Orders
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FB] text-[#22417E] ring-1 ring-inset ring-[#D8E2F5] sm:size-9">
              <ShoppingBag className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(orderMetrics.allSum)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${orderMetrics.allCount} ${orderMetrics.allCount === 1 ? "order" : "orders"} in period`
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === READY_TO_SHIP_TAB ? "All" : READY_TO_SHIP_TAB);
            setPage(1);
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-sky-400 sm:p-5 ${
            statusFilter === READY_TO_SHIP_TAB
              ? "border-sky-600 ring-2 ring-sky-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Ready to Ship
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/15 sm:size-9">
              <PackageCheck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : (
              orderMetrics.readyCount
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] tabular-nums sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : orderMetrics.readyCount > 0 ? (
              formatNaira(orderMetrics.readySum)
            ) : (
              "All packed orders out"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "Dispatched" ? "All" : "Dispatched");
            setPage(1);
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-amber-400 sm:p-5 ${
            statusFilter === "Dispatched"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Shipping
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] sm:size-9">
              <Truck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : (
              orderMetrics.shippingCount
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] tabular-nums sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : orderMetrics.shippingCount > 0 ? (
              formatNaira(orderMetrics.shippingSum)
            ) : (
              "None in transit"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "Delivered" ? "All" : "Delivered");
            setPage(1);
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-emerald-400 sm:p-5 ${
            statusFilter === "Delivered"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Delivered
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(orderMetrics.deliveredSum)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${orderMetrics.deliveredCount} completed ${orderMetrics.deliveredCount === 1 ? "order" : "orders"}`
            )}
          </p>
        </button>
      </div>

      {/* Unified Filter Panel: connected status tabs, controls, summary strip */}
      <section
        aria-label="Filter orders"
        className="min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
      >
        <div className="relative border-b border-[#E3EAF4] bg-[#F8FAFC]">
          <div
            role="tablist"
            aria-label="Order status"
            className="flex snap-x items-end gap-1 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 pt-2 touch-pan-x [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
          >
            {railTabs.map((tab) => {
              const selected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`relative -mb-px flex h-10 shrink-0 snap-start cursor-pointer touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-t-xl border px-3 text-[12px] transition-colors active:scale-[0.98] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0D1A3D]/40 sm:h-9 sm:px-3.5 ${
                    selected
                      ? "z-10 border-[#E3EAF4] border-b-white bg-white font-semibold text-[#0D1A3D]"
                      : "border-transparent bg-transparent font-medium text-[#64748B] hover:text-[#0D1A3D]"
                  }`}
                >
                  {tab.dot && (
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${tab.dot} ${
                        selected ? "opacity-100" : "opacity-75"
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${
                      selected
                        ? "bg-[#0D1A3D] text-white"
                        : "bg-[#E6ECF5] text-[#526379]"
                    }`}
                  >
                    {loading ? "–" : tab.count}
                  </span>
                </button>
              );
            })}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#F8FAFC] to-transparent sm:hidden"
          />
        </div>

        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="group/search relative flex min-w-0 flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-3.5 size-4 text-[#94A3B8] transition-colors group-focus-within/search:text-[#0D1A3D]"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              enterKeyHint="search"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Search orders"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  setPage(1);
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search order ID or customer"
              className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-11 text-base text-[#0D1A3D] transition-colors placeholder:text-[#94A3B8] hover:border-[#C9D4E3] focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:pr-12 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#94A3B8] transition-colors active:scale-95 hover:bg-[#EEF2F7] hover:text-[#0D1A3D] sm:right-2.5 sm:size-6 sm:rounded-md"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 hidden h-5 min-w-5 items-center justify-center rounded border border-[#DCE3EE] bg-white px-1.5 font-mono text-[11px] text-[#64748B] shadow-[0_1px_0_#DCE3EE] sm:inline-flex"
              >
                /
              </kbd>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
            <div
              role="radiogroup"
              aria-label="Date range"
              className="flex min-w-0 items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-xl bg-[#F1F4F9] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {DATE_FILTER_OPTIONS.map((range) => {
                const selected = dateFilter === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={range.label}
                    onClick={() => {
                      setDateFilter(range.id);
                      setPage(1);
                    }}
                    className={`inline-flex h-8 flex-1 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 sm:px-3 focus-visible:outline-[#0D1A3D]/40 sm:flex-none ${
                      selected
                        ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08),0_0_0_1px_rgba(13,26,61,0.06)]"
                        : "font-medium text-[#5B6C84] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {range.short}
                  </button>
                );
              })}
            </div>

            <Select
              value={sourceFilter}
              onValueChange={(v) => {
                setSourceFilter(v);
                setPage(1);
              }}
              aria-label="Filter by order channel"
              size="sm"
              popoverWidth="auto"
              active={sourceFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[152px]"
              options={CHANNEL_OPTIONS}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#EEF2F7] bg-[#FAFBFD] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[13px] text-[#5B6C84] tabular-nums" aria-live="polite">
              {loading ? (
                "Loading orders…"
              ) : (
                <>
                  <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "order" : "orders"}
                  {filteredUnits.map((unit) => (
                    <span key={unit.label}>
                      <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      <span className="font-semibold text-[#0D1A3D]">{unit.value}</span>{" "}
                      {unit.label}
                    </span>
                  ))}
                </>
              )}
            </p>

            {activeChips.length > 0 && (
              <>
                <span aria-hidden="true" className="hidden h-4 w-px bg-[#E3EAF4] sm:block" />
                <ul className="flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={`Remove filter ${chip.label}`}
                        className="inline-flex h-7 max-w-[220px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3EAF4] bg-white pl-2.5 pr-1.5 text-xs font-medium text-[#0D1A3D] transition-colors hover:border-[#C9D4E3] hover:bg-[#F7F9FC]"
                      >
                        <span className="truncate">{chip.label}</span>
                        <X className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {activeChips.length > 1 && (
                    <li>
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="inline-flex h-7 cursor-pointer items-center px-1.5 text-xs font-semibold text-[#8E6514] underline-offset-4 transition-colors hover:text-[#0D1A3D] hover:underline"
                      >
                        Clear all
                      </button>
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>
        </div>

        {/* Inline Packing Summary when Ready to Ship, Packing, or Shipping is selected */}
        {showPackingSummary && packingSummary.products.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-sky-100 bg-sky-50/60 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-900">
              <PackageCheck className="size-4 text-sky-700" aria-hidden="true" />
              <span>
                To pack ({packingSummary.totalBundles}{" "}
                {packingSummary.totalBundles === 1 ? "item" : "items"}
                {packingSummary.totalPieces > 0 ? ` / ${packingSummary.totalPieces} pcs` : ""}):
              </span>
            </span>
            {packingSummary.products.map((prod) => (
              <span
                key={prod.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] text-[#0D1A3D] tabular-nums"
              >
                <span className="font-medium">{prod.name}</span>
                <span className="font-bold text-sky-800">{prod.bundles}x</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Unified Orders Table Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <p className="p-10 text-center text-sm text-[#64748B]">Loading orders…</p>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
              <Package className="size-5" strokeWidth={1.6} />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No orders found
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try clearing your search or switching fulfillment filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="w-[23%] whitespace-nowrap py-3 pl-3.5 pr-1.5 xl:w-auto xl:pl-6 xl:pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("id")}
                        className="group/th inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.08em]"
                      >
                        <span>Order</span>
                        <SortIndicator column="id" />
                      </button>
                    </th>
                    <th scope="col" className="w-[18%] whitespace-nowrap px-1.5 py-3 xl:w-auto xl:px-4">
                      <button
                        type="button"
                        onClick={() => handleSort("customer")}
                        className="group/th inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.08em]"
                      >
                        <span>Customer</span>
                        <SortIndicator column="customer" />
                      </button>
                    </th>
                    <th scope="col" className="hidden whitespace-nowrap px-4 py-3 xl:table-cell">
                      <button
                        type="button"
                        onClick={() => handleSort("date")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] transition-colors hover:text-[#0D1A3D]"
                      >
                        <span>Placed</span>
                        <SortIndicator column="date" />
                      </button>
                    </th>
                    <th className="w-[15%] whitespace-nowrap px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:px-4 xl:text-[11px] xl:tracking-[0.08em]">
                      Delivery
                    </th>
                    <th scope="col" className="w-[15%] whitespace-nowrap px-1.5 py-3 xl:w-auto xl:px-4">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="group/th inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.08em]"
                      >
                        <span>Status</span>
                        <SortIndicator column="status" />
                      </button>
                    </th>
                    <th scope="col" className="w-[17%] whitespace-nowrap px-1.5 py-3 text-right xl:w-auto xl:px-4">
                      <button
                        type="button"
                        onClick={() => handleSort("total")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.08em]"
                      >
                        <span>Total</span>
                        <SortIndicator column="total" />
                      </button>
                    </th>
                    <th scope="col" className="w-[12%] py-3 pl-1 pr-3 text-right xl:w-auto xl:pl-2 xl:pr-5">
                      <span className="sr-only">Open order</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {visible.map((o) => {
                    const totalPcs = o.items.reduce((sum, item) => {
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
                        <td className="py-2.5 pl-3.5 pr-1.5 align-middle xl:py-4 xl:pl-6 xl:pr-3">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div className="hidden xl:block">
                              <OrderThumbStack items={o.items} size="md" fixedWidth />
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(o.id)}`}
                                className="block truncate font-mono text-[12px] font-semibold tracking-[-0.01em] text-[#0D1A3D] transition-colors hover:text-[#22417E] hover:underline xl:whitespace-nowrap xl:text-[13px]"
                              >
                                {o.id}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[10px] text-[#64748B] xl:mt-1 xl:flex-nowrap xl:gap-x-1.5 xl:whitespace-nowrap xl:text-[11px]">
                                <OrderSourceBadge source={o.source} variant="inline" showWeb />
                                <span aria-hidden="true" className="text-[#CBD5E1]">
                                  ·
                                </span>
                                <span className="whitespace-nowrap">
                                  {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                                  <span className="hidden xl:inline">
                                    {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                                  </span>
                                </span>
                                {(o.createdAt || o.date) && (
                                  <span className="whitespace-nowrap text-[#94A3B8] xl:hidden">
                                    · {formatRelativeTime(o.createdAt || o.date)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-1.5 py-2.5 align-middle xl:whitespace-nowrap xl:px-4 xl:py-4">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5FA] font-display text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#E2E8F0] xl:flex">
                              {getInitials(o.customerName)}
                            </span>
                            <div className="min-w-0 leading-tight">
                              {o.userId ? (
                                <Link
                                  href={`/admin/customers/${encodeURIComponent(o.userId)}`}
                                  title={`View ${o.customerName}'s profile`}
                                  className="block truncate text-[12px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline xl:text-[13px]"
                                >
                                  {o.customerName}
                                </Link>
                              ) : (
                                <p className="truncate text-[12px] font-semibold text-[#0D1A3D] xl:text-[13px]">
                                  {o.customerName}
                                </p>
                              )}
                              <p className="mt-0.5 truncate text-[10px] text-[#64748B] xl:text-[11px]">
                                {typeLabel}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-4 align-middle xl:table-cell">
                          <p className="text-[12.5px] font-medium text-[#0D1A3D]">
                            {formatDateLabel(o.createdAt || o.date)}
                          </p>
                          {(o.createdAt || o.date) && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {formatRelativeTime(o.createdAt || o.date)}
                            </p>
                          )}
                        </td>
                        <td className="px-1.5 py-2.5 align-middle xl:whitespace-nowrap xl:px-4 xl:py-4">
                          <DeliveryCell order={o} />
                        </td>
                        <td className="px-1.5 py-2.5 align-middle xl:whitespace-nowrap xl:px-4 xl:py-4">
                          <FulfillmentCell
                            status={o.status}
                            order={o}
                            busy={busyId === o.id}
                            onMarkShipped={handleMarkShipped}
                          />
                        </td>
                        <td className="whitespace-nowrap px-1.5 py-2.5 text-right align-middle xl:px-4 xl:py-4">
                          <p className="font-display text-[13px] font-semibold leading-tight tracking-[-0.015em] text-[#0D1A3D] xl:text-[15px]">
                            {formatNaira(o.total || 0)}
                          </p>
                          <div className="mt-1 flex justify-end">
                            <Link
                              href={`/admin/payments/${encodeURIComponent(o.id)}`}
                              title={`Open payment details for ${o.id}`}
                              className="transition-opacity hover:opacity-80"
                            >
                              <PaymentInline
                                status={o.paymentStatus}
                                balanceDue={o.balanceDue}
                                align="right"
                              />
                            </Link>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pl-1 pr-3 text-right align-middle xl:py-4 xl:pl-2 xl:pr-5">
                          <TableRowActions
                            href={`/admin/orders/${encodeURIComponent(o.id)}`}
                            primaryLabel="View"
                            printTitle={`Print, download or share for ${o.id}`}
                            openAriaLabel={`Manage order ${o.id}`}
                            onPrint={() => setDocModal({ open: true, order: o, mode: "print" })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List — Focused, Scannable & Direct Links */}
            <ul className="divide-y divide-[#E8EEF5] md:hidden">
              {visible.map((o) => {
                const dateShort = formatDateLabel(o.createdAt || o.date);
                return (
                  <li
                    key={o.id}
                    className="space-y-2.5 px-3.5 py-3.5 odd:bg-white even:bg-[#F8FAFC]"
                  >
                    {/* Row 1: Order ID + Customer | Total + Payment Status */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(o.id)}`}
                          className="inline-flex items-center gap-1.5 font-mono text-[13.5px] font-bold text-[#0D1A3D]"
                        >
                          <span>{o.id}</span>
                        </Link>
                        {o.userId ? (
                          <Link
                            href={`/admin/customers/${encodeURIComponent(o.userId)}`}
                            className="mt-0.5 block truncate text-[12.5px] font-medium text-[#334155] underline-offset-2 hover:underline"
                          >
                            {o.customerName}
                          </Link>
                        ) : (
                          <p className="mt-0.5 truncate text-[12.5px] font-medium text-[#334155]">
                            {o.customerName}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-display text-[15px] font-bold leading-tight text-[#0D1A3D] tabular-nums">
                          {formatNaira(o.total || 0)}
                        </p>
                        <div className="mt-1">
                          <PaymentInline
                            status={o.paymentStatus}
                            balanceDue={o.balanceDue}
                            align="right"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Key Meta + Fulfillment */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#475569]">
                          {getOrderStatusLabel(o.status)}
                        </span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span className="tabular-nums">
                          {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                        </span>
                        {dateShort && (
                          <>
                            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                            <span className="tabular-nums">{dateShort}</span>
                          </>
                        )}
                      </div>
                      <DeliveryCell order={o} compact />
                    </div>

                    {/* Row 3: Unified Thumb-Friendly Actions + Secondary Links */}
                    <div className="space-y-2 pt-0.5">
                      <MobileRowActions
                        href={`/admin/orders/${encodeURIComponent(o.id)}`}
                        primaryLabel="View"
                        shareAriaLabel={`Share ${o.id}`}
                        onShare={() => setDocModal({ open: true, order: o, mode: "share" })}
                      />
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <Link
                          href={`/admin/payments/${encodeURIComponent(o.id)}`}
                          className="inline-flex touch-manipulation select-none items-center gap-1 font-semibold text-[#235E42] hover:underline"
                        >
                          <Wallet className="size-3.5" />
                          <span>View payment</span>
                        </Link>
                        {normalizeOrderStatus(o.status) === "Packing" && (
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => void handleMarkShipped(o)}
                            className="inline-flex h-8 touch-manipulation select-none cursor-pointer items-center gap-1 rounded-lg border border-[#D9BE7F]/70 bg-[#FBF8F2] px-2.5 text-[11.5px] font-semibold text-[#7F6122] active:scale-[0.97] disabled:opacity-50"
                          >
                            <Truck className="size-3.5" />
                            <span>{busyId === o.id ? "Saving..." : "Mark shipped"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pagination & Channel Legend Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-xs text-[#64748B] tabular-nums sm:px-6 sm:pb-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span>
                  Showing{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {(safePage - 1) * pageSize + 1}-
                    {Math.min(filtered.length, safePage * pageSize)}
                  </strong>{" "}
                  of <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                  orders
                </span>
                <span aria-hidden="true" className="hidden h-3 w-px bg-[#DCE3EE] sm:inline-block" />
                <div
                  role="group"
                  aria-label="Filter quickly by channel"
                  className="hidden flex-wrap items-center gap-1 sm:flex"
                >
                  {CHANNEL_LEGEND.map((ch) => {
                    const active = sourceFilter === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setSourceFilter((prev) => (prev === ch.id ? "all" : ch.id));
                          setPage(1);
                        }}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          active
                            ? "bg-[#0D1A3D] text-white"
                            : "text-[#64748B] hover:bg-[#E9EFF7] hover:text-[#0D1A3D]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${active ? "bg-white" : ch.dot}`}
                        />
                        <span>{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {filtered.length > pageSize && (
                <AdminPagination
                  page={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
            </div>
          </>
        )}
      </div>

      {waModalOpen && (
        <QuickWhatsAppOrderModal
          open={waModalOpen}
          onClose={() => setWaModalOpen(false)}
          onCreated={() => void refreshOrders()}
        />
      )}

      {docModal.open && (
        <OrderDocumentModal
          open={docModal.open}
          onOpenChange={(open) => setDocModal((prev) => ({ ...prev, open }))}
          orders={docModal.order ? [docModal.order] : []}
          defaultTab={
            String(docModal.order?.paymentStatus || "").toLowerCase() === "paid"
              ? "receipt"
              : "invoice"
          }
          defaultMode={docModal.mode}
          defaultFormat="80mm"
        />
      )}
    </div>
  );
}
