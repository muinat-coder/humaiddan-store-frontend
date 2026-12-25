"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
  Search,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { ORDER_STATUSES, normalizeOrderStatus } from "@/lib/constants";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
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

function formatDateLabel(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function OrderThumbStack({ items = [] }) {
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

function DeliveryCell({ order }) {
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

function FulfillmentCell({ status }) {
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
    <div className="min-w-[106px]">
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

function PaymentPill({ status }) {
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

function normalizeOrder(o) {
  if (o.orderRef) {
    return {
      ...o,
      id: o.orderRef,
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

export default function AdminOrdersPage() {
  const mockOrders = useAdminStore((state) => state.orders);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockOrders.map(normalizeOrder));
  const [loading, setLoading] = useState(liveApi);
  const [statusFilter, setStatusFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [busyId, setBusyId] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 12;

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

  const readyToShipOrders = useMemo(
    () => orders.filter(isReadyToShip),
    [orders]
  );

  const readySummary = useMemo(() => {
    const productMap = new Map();
    let totalBundles = 0;
    let totalPieces = 0;
    for (const o of readyToShipOrders) {
      for (const item of o.items || []) {
        const qty = Number(item.quantity) || 1;
        const bundleSize = Number(item.bundleSize) || 10;
        totalBundles += qty;
        totalPieces += Number(item.totalPieces || qty * bundleSize);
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
        existing.pieces += Number(item.totalPieces || qty * bundleSize);
        existing.ordersCount += 1;
        productMap.set(key, existing);
      }
    }
    return {
      totalBundles,
      totalPieces,
      products: Array.from(productMap.values()).sort((a, b) => b.bundles - a.bundles),
    };
  }, [readyToShipOrders]);

  const filtered = useMemo(() => {
    const list = orders.filter((o) => {
      if (statusFilter === READY_TO_SHIP_TAB) {
        if (!isReadyToShip(o)) return false;
      } else if (statusFilter !== "All" && o.status !== statusFilter) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${o.id} ${o.customerName} ${o.customerEmail || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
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
  }, [orders, statusFilter, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AdminPageHeader
          title="Orders"
          description="Verify bank transfers, track fulfillment stages, and manage customer orders."
        />
        <div className="flex flex-wrap items-center gap-2.5">
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => downloadOrdersCsv(filtered)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search order ID or customer…"
              className="h-10 w-full rounded-xl border border-[#E3EAF4] bg-white pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-slate-400 shadow-2xs focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
            />
          </div>
        </div>
      </div>

      {/* Ready to Ship Highlight Strip */}
      {readyToShipOrders.length > 0 && (
        <div className="relative overflow-hidden rounded-2xl border border-sky-200 bg-sky-50/75 p-4 sm:p-5">
          <span
            aria-hidden="true"
            className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-sky-500"
          />
          <div className="flex flex-col justify-between gap-4 pl-2 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700 ring-1 ring-inset ring-sky-200">
                <PackageCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                  {readyToShipOrders.length}{" "}
                  {readyToShipOrders.length === 1 ? "order is" : "orders are"} ready to ship
                </p>
                <p className="mt-0.5 text-xs text-sky-900/80 tabular-nums">
                  {readySummary.totalBundles} bundles ({readySummary.totalPieces} pcs) across{" "}
                  {readySummary.products.length} products have verified or paid transfers and are awaiting dispatch.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStatusFilter(
                  statusFilter === READY_TO_SHIP_TAB ? "All" : READY_TO_SHIP_TAB
                );
                setPage(1);
              }}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-sky-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-800"
            >
              <Truck className="size-3.5" aria-hidden="true" />
              <span>
                {statusFilter === READY_TO_SHIP_TAB
                  ? "Show all orders"
                  : "View Ready to Ship"}
              </span>
            </button>
          </div>

          {statusFilter === READY_TO_SHIP_TAB && readySummary.products.length > 0 && (
            <div className="mt-4 border-t border-sky-200/80 pt-3.5 pl-2">
              <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-sky-800">
                Products Ready To Pack &amp; Ship
              </p>
              <div className="flex flex-wrap gap-2">
                {readySummary.products.map((prod) => (
                  <span
                    key={prod.key}
                    className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3 py-1 text-xs text-[#0D1A3D] tabular-nums"
                  >
                    <span className="font-semibold">{prod.name}</span>
                    <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[10.5px] font-bold text-sky-800">
                      {prod.bundles} {prod.bundles === 1 ? "bundle" : "bundles"}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((st) => {
            const count =
              st === "All"
                ? orders.length
                : st === READY_TO_SHIP_TAB
                  ? readyToShipOrders.length
                  : orders.filter((o) => o.status === st).length;
            const active = statusFilter === st;
            const isReadyTab = st === READY_TO_SHIP_TAB;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? isReadyTab
                      ? "bg-sky-700 text-white"
                      : "bg-[#0D1A3D] text-white"
                    : isReadyTab
                      ? "border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
                      : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                }`}
              >
                <span>{st}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : isReadyTab
                        ? "bg-white text-sky-800"
                        : "bg-[#F4F7FC] text-[#4A607A]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {(statusFilter !== "All" || query.trim()) && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter("All");
              setQuery("");
              setPage(1);
            }}
            className="cursor-pointer text-xs font-semibold text-[#5B6C84] underline underline-offset-4 hover:text-[#0D1A3D]"
          >
            Clear filters
          </button>
        )}
      </div>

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
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                    <th scope="col" className="whitespace-nowrap py-3.5 pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("id")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Order</span>
                        <SortIndicator column="id" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("customer")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Customer</span>
                        <SortIndicator column="customer" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("date")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Date</span>
                        <SortIndicator column="date" />
                      </button>
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Delivery
                    </th>
                    <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Payment
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Fulfillment</span>
                        <SortIndicator column="status" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("shippedAt")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Shipped</span>
                        <SortIndicator column="shippedAt" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3.5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("total")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Total</span>
                        <SortIndicator column="total" />
                      </button>
                    </th>
                    <th scope="col" className="py-3.5 pl-3 pr-6 text-right">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {visible.map((o) => {
                    const totalPcs = o.items.reduce(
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
                            <OrderThumbStack items={o.items} />
                            <div className="min-w-0">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(o.id)}`}
                                className="font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D] hover:underline"
                              >
                                {o.id}
                              </Link>
                              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                                {o.itemCount} {o.itemCount === 1 ? "product" : "products"}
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
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle text-[13px] text-[#475569]">
                          {formatDateLabel(o.createdAt || o.date)}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <DeliveryCell order={o} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <PaymentPill status={o.paymentStatus} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                          <FulfillmentCell status={o.status} />
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 align-middle text-xs">
                          {o.shippedAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-800 ring-1 ring-inset ring-sky-200 tabular-nums">
                              <Truck className="size-3" aria-hidden="true" />
                              {formatDateLabel(o.shippedAt)}
                            </span>
                          ) : isReadyToShip(o) ? (
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleMarkShipped(o)}
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-sky-700 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-sky-800 disabled:opacity-50"
                            >
                              <Truck className="size-3" aria-hidden="true" />
                              <span>{busyId === o.id ? "Saving..." : "Mark Shipped"}</span>
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">-</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-4 text-right align-middle font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                          {formatNaira(o.total || 0)}
                        </td>
                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(o.id)}`}
                            aria-label={`Manage order ${o.id}`}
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

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {visible.map((o) => (
                <li key={o.id} className="space-y-3 bg-white px-4 py-4">
                  <div className="flex items-start gap-3">
                    <OrderThumbStack items={o.items} />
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
                        {o.customerName} · {formatDateLabel(o.createdAt || o.date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
                    <DeliveryCell order={o} />
                    <PaymentPill status={o.paymentStatus} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <FulfillmentCell status={o.status} />
                    <div className="flex items-center gap-2">
                      {isReadyToShip(o) && (
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={() => handleMarkShipped(o)}
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-sky-700 px-3 text-[11px] font-semibold text-white"
                        >
                          <Truck className="size-3" />
                          <span>Mark Shipped</span>
                        </button>
                      )}
                      <Link
                        href={`/admin/orders/${encodeURIComponent(o.id)}`}
                        className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#0D1A3D]"
                      >
                        <span>View</span>
                        <ChevronRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                  {o.shippedAt && (
                    <p className="text-[11px] font-medium text-sky-800">
                      Shipped on {formatDateLabel(o.shippedAt)}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {(safePage - 1) * pageSize + 1}-
                  {Math.min(filtered.length, safePage * pageSize)}
                </strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                orders
              </span>
              {filtered.length > pageSize && (
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPage(n)}
                      className={`inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums transition-colors ${
                        n === safePage
                          ? "bg-[#0D1A3D] text-white"
                          : "text-[#5B6C84] hover:bg-[#E7ECF4] hover:text-[#0D1A3D]"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
