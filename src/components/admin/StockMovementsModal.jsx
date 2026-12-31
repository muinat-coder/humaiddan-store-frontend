"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Download,
  History,
  Loader2,
  Package,
  RefreshCw,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";

const REASON_LABELS = {
  order_placed: "Order placed",
  order_cancelled: "Order cancelled (stock returned)",
  order_restored: "Cancelled order restored",
  supplier_shipment: "New supplier shipment",
  restock: "Restock from warehouse",
  customer_return: "Customer return",
  damaged_loss: "Damaged or missing stock",
  sample_giveaway: "Sample or giveaway",
  manual_sale: "Manual off-system sale",
  stocktake_count: "Physical stocktake count",
  opening_stock: "Initial stock added",
  system_correction: "System correction",
  manual_adjustment: "Manual stock edit",
  rollback: "Automatic rollback",
  other: "Other adjustment",
};

const FILTER_OPTIONS = [
  { id: "all", label: "All" },
  { id: "order_placed", label: "Orders" },
  { id: "order_cancelled", label: "Cancelled" },
  { id: "supplier_shipment", label: "Shipments" },
  { id: "restock", label: "Restocks" },
  { id: "opening_stock", label: "Initial" },
  { id: "stocktake_count", label: "Stocktake" },
  { id: "damaged_loss", label: "Damaged" },
  { id: "other", label: "Other" },
];

const AVATAR_TONES = [
  "bg-[#EEF2FA] text-[#0D1A3D] ring-[#D5DFEE]",
  "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "bg-sky-50 text-sky-800 ring-sky-200",
  "bg-amber-50 text-amber-800 ring-amber-200",
  "bg-indigo-50 text-indigo-800 ring-indigo-200",
  "bg-rose-50 text-rose-800 ring-rose-200",
];

const PAGE_SIZE = 50;

function getInitials(name = "") {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneForName(name = "") {
  const s = String(name || "");
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateOnly(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function sameCalendarDay(a, b) {
  if (!a || !b) return true;
  const da = new Date(a);
  const db = new Date(b);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return true;
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

function PersonAvatar({ name, avatarUrl, size = "sm" }) {
  const sizeCls = size === "xs" ? "size-5 text-[9.5px]" : "size-6 text-[10px]";
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || "User"}
        className={`${sizeCls} shrink-0 rounded-full object-cover ring-1 ring-[#DCE3EE]`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold ring-1 ring-inset ${getToneForName(
        name
      )}`}
    >
      {getInitials(name)}
    </span>
  );
}

export function StockMovementsModal({
  open,
  onOpenChange,
  productFilter = null,
  onClearProductFilter,
}) {
  const role = useSessionStore((state) => state.role);
  const isStaff = role === "staff";
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [movements, setMovements] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileResult, setReconcileResult] = useState(null);

  const activeFilterCount =
    (reasonFilter !== "all" ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  const loadMovements = useCallback(
    async ({ append = false, skip = 0 } = {}) => {
      if (!liveApi) return;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const token = await getValidAccessToken();
        if (!token) {
          setError("Session expired. Please sign in again.");
          return;
        }
        const params = { limit: String(PAGE_SIZE), skip: String(skip) };
        if (productFilter?.id) params.productId = productFilter.id;
        if (reasonFilter && reasonFilter !== "all") params.reason = reasonFilter;
        if (fromDate) params.from = fromDate;
        if (toDate) params.to = toDate;
        const res = await adminApi.getStockMovements(params, token);
        const rows = Array.isArray(res?.data) ? res.data : [];
        setMovements((prev) => (append ? [...prev, ...rows] : rows));
        setTotalCount(Number(res?.meta?.total ?? rows.length));
        setHasMore(Boolean(res?.meta?.hasMore));
      } catch (err) {
        setError(err?.message || "Could not load stock movement log.");
      } finally {
        if (append) setLoadingMore(false);
        else setLoading(false);
      }
    },
    [liveApi, getValidAccessToken, productFilter?.id, reasonFilter, fromDate, toDate]
  );

  useEffect(() => {
    if (open) {
      void loadMovements({ append: false, skip: 0 });
    }
  }, [open, loadMovements]);

  async function handleExportCsv() {
    if (!liveApi) return;
    setExportingCsv(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        toast.error("Session expired. Please sign in again.");
        return;
      }
      const params = {};
      if (productFilter?.id) params.productId = productFilter.id;
      if (reasonFilter && reasonFilter !== "all") params.reason = reasonFilter;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const blob = await adminApi.downloadStockMovementsCsv(params, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `stock-movement-log-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Exported stock movement log CSV.");
    } catch (err) {
      toast.error(err?.message || "Could not export stock movement log CSV.");
    } finally {
      setExportingCsv(false);
    }
  }

  async function handleReconcile() {
    if (!liveApi) return;
    setReconciling(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        toast.error("Session expired. Please sign in again.");
        return;
      }
      const res = await adminApi.reconcileInventory(token);
      setReconcileResult(res?.data || { checkedProducts: 0, driftCount: 0, items: [] });
    } catch (err) {
      toast.error(err?.message || "Could not check ledger match.");
    } finally {
      setReconciling(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter((m) => {
      const hay = `${m.productName || ""} ${m.sku || ""} ${m.orderRef || ""} ${m.customerName || ""} ${m.actorName || ""} ${m.actorEmail || ""} ${REASON_LABELS[m.reason] || m.reason || ""} ${m.note || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [movements, query]);

  const summary = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const m of filtered) {
      const d = Number(m.delta) || 0;
      if (d > 0) added += d;
      else removed += Math.abs(d);
    }
    return { added, removed, net: added - removed };
  }, [filtered]);

  const headerThumb = productFilter?.id ? movements[0]?.productImage || "" : "";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[min(95vw,780px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:shadow-[0_28px_70px_-24px_rgba(13,26,61,0.38)]">
          {/* Polished Gradient Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EBF3] bg-gradient-to-r from-[#F5F8FD] via-white to-[#F2F8F5] px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {productFilter?.id && headerThumb ? (
                <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9] ring-1 ring-[#DCE3EE] shadow-2xs">
                  <img
                    src={getCloudinaryUrl(headerThumb, "thumb")}
                    alt={productFilter.name || "Product"}
                    className="size-full object-cover object-[50%_18%]"
                  />
                </div>
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B] shadow-xs">
                  <History className="size-5" strokeWidth={2} />
                </span>
              )}
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                  Stock Movement Log
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  {productFilter?.name ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>
                        <strong className="font-semibold text-[#0D1A3D]">{productFilter.name}</strong>
                        {productFilter.sku ? ` · ${productFilter.sku}` : ""}
                      </span>
                      {onClearProductFilter && (
                        <button
                          type="button"
                          onClick={onClearProductFilter}
                          className="cursor-pointer rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] hover:border-[#0D1A3D] hover:bg-[#F4F7FC]"
                        >
                          Show all
                        </button>
                      )}
                    </span>
                  ) : (
                    "Every stock addition, sale, return, and physical count in plain view."
                  )}
                </DialogPrimitive.Description>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                disabled={exportingCsv}
                title="Download CSV"
                aria-label="Download stock movement log CSV"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#0D1A3D] disabled:opacity-45"
              >
                {exportingCsv ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void loadMovements({ append: false, skip: 0 })}
                disabled={loading}
                aria-label="Refresh log"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#526379] shadow-2xs transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-45"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange?.(false)}
                aria-label="Close"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#E8EEF5] hover:text-[#0D1A3D]"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Search + Filters + Quick Insight Strip */}
          <div className="space-y-3 border-b border-[#E8EEF5] bg-white px-5 py-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search product, customer, order number, or staff…"
                  className="h-9 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                    : "border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                }`}
              >
                <SlidersHorizontal className="size-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {filtersOpen && (
              <div className="space-y-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FILTER_OPTIONS.map((opt) => {
                    const active = reasonFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReasonFilter(opt.id)}
                        className={`inline-flex h-7 cursor-pointer items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                          active
                            ? "bg-[#0D1A3D] text-white"
                            : "border border-[#DCE3EE] bg-white text-[#526379] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[11px] font-medium text-[#64748B]">Date:</span>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    aria-label="From date"
                    className="h-8 rounded-lg border border-[#DCE3EE] bg-white px-2.5 text-xs text-[#0D1A3D]"
                  />
                  <span className="text-[#94A3B8]">to</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    aria-label="To date"
                    className="h-8 rounded-lg border border-[#DCE3EE] bg-white px-2.5 text-xs text-[#0D1A3D]"
                  />
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setReasonFilter("all");
                        setFromDate("");
                        setToDate("");
                      }}
                      className="ml-auto cursor-pointer text-[11px] font-semibold text-[#0D1A3D] underline underline-offset-2"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Compact Summary Pills */}
            {filtered.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                  <ArrowUpRight className="size-3" />
                  <span>+{summary.added} added</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/80">
                  <ArrowDownLeft className="size-3" />
                  <span>-{summary.removed} removed</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FA] px-2.5 py-0.5 font-semibold text-[#334155] ring-1 ring-inset ring-[#DCE4F0]">
                  <span>
                    Net: {summary.net > 0 ? `+${summary.net}` : summary.net}
                  </span>
                </span>
              </div>
            )}
          </div>

          {/* Reconciliation Banner */}
          {reconcileResult && (
            <div
              className={`flex items-start justify-between gap-2 border-b px-5 py-2.5 text-xs ${
                reconcileResult.driftCount === 0
                  ? "border-emerald-200 bg-emerald-50/90 text-emerald-900"
                  : "border-amber-200 bg-amber-50/90 text-amber-950"
              }`}
            >
              <div className="flex min-w-0 items-start gap-2">
                {reconcileResult.driftCount === 0 ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                )}
                <div className="min-w-0">
                  {reconcileResult.driftCount === 0 ? (
                    <p>
                      All <strong>{reconcileResult.checkedProducts}</strong> products match the log
                      perfectly.
                    </p>
                  ) : (
                    <p>
                      <strong>{reconcileResult.driftCount}</strong> product(s) differ from the log
                      sum:{" "}
                      <span className="tabular-nums">
                        {reconcileResult.items
                          .slice(0, 5)
                          .map((i) => `${i.name} (live ${i.liveStock} vs log ${i.ledgerSum})`)
                          .join(" · ")}
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReconcileResult(null)}
                aria-label="Dismiss"
                className="shrink-0 cursor-pointer rounded-full p-0.5 hover:bg-black/5"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* Soft Card Feed Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F6F8FB] p-3.5 sm:p-4">
            {loading && movements.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs text-[#64748B]">
                <Loader2 className="size-4 animate-spin" />
                <span>Loading movement log…</span>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                {error}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAF4] bg-white px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F7FC] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
                  <Package className="size-5" strokeWidth={1.6} />
                </span>
                <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                  No entries found
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {movements.length === 0
                    ? "Stock changes will appear here as orders and restocks happen."
                    : "Try clearing your search or filters."}
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filtered.map((m) => {
                  const delta = Number(m.delta) || 0;
                  const isAdded = delta > 0;
                  const label = REASON_LABELS[m.reason] || m.reason || "Stock update";
                  const showStockDate =
                    m.stockDate && !sameCalendarDay(m.stockDate, m.createdAt);
                  const displayPerson = m.actorName || "System";

                  return (
                    <li
                      key={m.id || m._id}
                      className="group relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-3.5 shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-colors hover:border-[#CBD7E8]"
                    >
                      {/* Subtle side accent strip */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${
                          isAdded ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />

                      <div className="flex items-start justify-between gap-3 pl-2">
                        {/* Left: Product Thumb with Corner Arrow + Details */}
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="relative shrink-0">
                            <div className="flex h-12 w-10 items-center justify-center overflow-hidden rounded-xl bg-[#F4F6FA] ring-1 ring-[#DCE3EE]">
                              {m.productImage ? (
                                <img
                                  src={getCloudinaryUrl(m.productImage, "thumb")}
                                  alt={m.productName || "Product"}
                                  className="size-full object-cover object-[50%_18%]"
                                />
                              ) : (
                                <Package className="size-4 text-[#94A3B8]" />
                              )}
                            </div>
                            <span
                              aria-hidden="true"
                              className={`absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border-2 border-white text-white shadow-2xs ${
                                isAdded ? "bg-emerald-600" : "bg-rose-600"
                              }`}
                            >
                              {isAdded ? (
                                <ArrowUpRight className="size-3" strokeWidth={2.5} />
                              ) : (
                                <ArrowDownLeft className="size-3" strokeWidth={2.5} />
                              )}
                            </span>
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[13px] font-semibold leading-snug text-[#0D1A3D]">
                                {label}
                              </p>
                              {m.orderRef && (
                                <Link
                                  href={`/admin/orders/${encodeURIComponent(m.orderRef)}`}
                                  onClick={() => onOpenChange?.(false)}
                                  className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200 hover:bg-sky-100"
                                >
                                  {m.orderRef}
                                </Link>
                              )}
                            </div>

                            <p className="truncate text-xs text-[#526379]">
                              {m.productName || "Product"}
                              {m.sku && (
                                <span className="ml-1.5 rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84]">
                                  {m.sku}
                                </span>
                              )}
                            </p>

                            {/* People Row: Customer Initials (for orders) + Staff/Actor Avatar */}
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {m.customerName && (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] py-0.5 pl-0.5 pr-2 text-[11px] font-medium text-[#334155] ring-1 ring-inset ring-[#E3EAF4]">
                                  <PersonAvatar name={m.customerName} size="xs" />
                                  <span className="truncate max-w-[140px]">
                                    {m.customerName}
                                  </span>
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                                <PersonAvatar
                                  name={displayPerson}
                                  avatarUrl={m.actorAvatar}
                                  size="xs"
                                />
                                <span>{displayPerson}</span>
                              </span>
                            </div>

                            {/* Optional Cost / Date / Note Chips */}
                            {(m.note || showStockDate || typeof m.unitCost === "number") && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10.5px]">
                                {showStockDate && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] px-2 py-0.5 text-[#526379] ring-1 ring-inset ring-[#DCE4F0]">
                                    <CalendarDays className="size-3" />
                                    <span>{formatDateOnly(m.stockDate)}</span>
                                  </span>
                                )}
                                {typeof m.unitCost === "number" && (
                                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 tabular-nums">
                                    Cost: {formatNaira(m.unitCost)}/unit
                                  </span>
                                )}
                                {m.note && (
                                  <span className="rounded-full bg-[#FAFBFD] px-2 py-0.5 text-[#475569] ring-1 ring-inset ring-[#E5EBF3]">
                                    “{m.note}”
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Bold Delta Badge + Stepper Pill + Timestamp */}
                        <div className="shrink-0 text-right tabular-nums">
                          <span
                            className={`inline-flex min-w-[46px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${
                              isAdded
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-rose-50 text-rose-700 ring-rose-200"
                            }`}
                          >
                            {isAdded ? `+${delta}` : delta}
                          </span>
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] px-2 py-0.5 text-[10.5px] font-medium text-[#526379] ring-1 ring-inset ring-[#E3EAF4]">
                            <span>{m.before}</span>
                            <ArrowRight className="size-2.5 text-[#94A3B8]" />
                            <strong className="font-bold text-[#0D1A3D]">{m.after}</strong>
                          </div>
                          <p className="mt-1 text-[10px] text-[#94A3B8]">
                            {formatDateTime(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Calm Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-white px-5 py-3 text-[11px] text-[#64748B] tabular-nums">
            <span>
              Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong> of{" "}
              <strong className="font-semibold text-[#0D1A3D]">{totalCount || filtered.length}</strong>{" "}
              {totalCount === 1 ? "entry" : "entries"}
            </span>
            <div className="flex items-center gap-3">
              {!isStaff && (
                <button
                  type="button"
                  disabled={reconciling}
                  onClick={() => void handleReconcile()}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#526379] transition-colors hover:text-[#0D1A3D] disabled:opacity-50"
                >
                  {reconciling ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Scale className="size-3.5" />
                  )}
                  <span>Check ledger match</span>
                </button>
              )}
              {hasMore && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void loadMovements({ append: true, skip: movements.length })}
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white hover:bg-[#162857] disabled:opacity-55"
                >
                  {loadingMore && <Loader2 className="size-3 animate-spin" />}
                  <span>Load more</span>
                </button>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
