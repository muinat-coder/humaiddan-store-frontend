"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Landmark,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { STORE_INFO, normalizeOrderStatus } from "@/lib/constants";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Awaiting Verification", label: "Awaiting", activeClass: "bg-amber-600 text-white" },
  { id: "Verified", label: "Verified", activeClass: "bg-sky-700 text-white" },
  { id: "Paid", label: "Paid", activeClass: "bg-emerald-700 text-white" },
  { id: "Rejected", label: "Rejected", activeClass: "bg-rose-700 text-white" },
  { id: "Refunded", label: "Refunded", activeClass: "bg-slate-700 text-white" },
];

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  verified: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20",
  confirmed: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35",
  pending: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
  refunded: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-400/30",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  verified: "bg-sky-500",
  confirmed: "bg-sky-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  rejected: "bg-rose-500",
  refunded: "bg-slate-500",
};

const BUYER_ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
  admin: "Admin",
  guest: "Guest",
};

function getOrderId(order) {
  return order?.orderRef || order?.orderId || order?._id || order?.id || "";
}

function getPaymentStatus(order) {
  const raw = String(order?.paymentStatus || order?.status || "Awaiting Verification").trim();
  if (raw === "Pending") return "Awaiting Verification";
  return raw;
}

function getAmount(order) {
  return Number(order?.total ?? order?.amount ?? 0);
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(value, withTime = false) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  if (withTime) {
    return d.toLocaleString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PaymentBadge({ status }) {
  const key = String(status || "Awaiting Verification").toLowerCase();
  const pill = PAYMENT_PILL[key] || "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300";
  const dot = PAYMENT_DOT[key] || "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      <span>{status || "Awaiting Verification"}</span>
    </span>
  );
}

function csvCell(value) {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function exportPaymentsCsv(rows) {
  const headers = [
    "Order Ref",
    "Date",
    "Customer",
    "Email",
    "Phone",
    "Buyer Role",
    "Payment Method",
    "Transfer Reference",
    "Payment Status",
    "Fulfillment Status",
    "Subtotal",
    "Discount",
    "Total",
    "Receipt Attached",
    "Admin Note",
  ];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((o) =>
      [
        getOrderId(o),
        o.createdAt ? new Date(o.createdAt).toISOString().slice(0, 10) : o.date || "",
        o.customer?.name || o.customerName || "",
        o.customer?.email || "",
        o.customer?.phone || "",
        BUYER_ROLE_LABELS[o.buyerRole] || o.buyerRole || "",
        o.paymentMethod || "Bank Transfer",
        o.transferReference || o.reference || "",
        getPaymentStatus(o),
        normalizeOrderStatus(o.status),
        o.subtotal ?? getAmount(o),
        o.discount ?? 0,
        getAmount(o),
        o.receipt?.publicId ? "Yes" : "No",
        o.adminNote || "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `humaiddan-payments-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminPaymentsPage() {
  const mockPayments = useAdminStore((state) => state.payments);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockPayments);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [receiptFilter, setReceiptFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [copiedKey, setCopiedKey] = useState("");

  // Review / Receipt modal state
  const [activeOrder, setActiveOrder] = useState(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [alsoConfirmOrder, setAlsoConfirmOrder] = useState(true);

  const fetchPayments = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrders(token, { limit: 100 });
        setOrders(res?.data || []);
      } catch (err) {
        toast.error(err.message || "Could not load payments.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, getValidAccessToken]
  );

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  async function copyText(text, key) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedKey((k) => (k === key ? "" : k)), 1600);
    } catch {
      toast.error("Could not copy text.");
    }
  }

  async function openReviewModal(order) {
    setActiveOrder(order);
    setAdminNote(order.adminNote || "");
    const normalized = normalizeOrderStatus(order.status);
    setAlsoConfirmOrder(normalized === "Order Placed");
    setReceiptUrl("");

    if (liveApi && order.receipt?.publicId) {
      setLoadingReceipt(true);
      try {
        const token = await getValidAccessToken();
        const res = await adminApi.getReceiptUrl(order.receipt, token);
        if (res?.url) setReceiptUrl(res.url);
      } catch (err) {
        toast.error(err.message || "Could not load receipt preview.");
      } finally {
        setLoadingReceipt(false);
      }
    }
  }

  async function handlePaymentUpdate(order, nextPaymentStatus, options = {}) {
    const id = getOrderId(order);
    if (!id) return;
    const patch = { paymentStatus: nextPaymentStatus };
    if (options.adminNote !== undefined) patch.adminNote = options.adminNote.trim();
    if (
      options.confirmOrder &&
      ["Paid", "Verified"].includes(nextPaymentStatus) &&
      normalizeOrderStatus(order.status) === "Order Placed"
    ) {
      patch.status = "Confirmed";
    }

    setBusyId(id);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        const res = await adminApi.updateOrder(id, patch, token);
        const updated = res?.data;
        setOrders((prev) =>
          prev.map((o) =>
            getOrderId(o) === id ? { ...o, ...(updated || patch) } : o
          )
        );
        if (activeOrder && getOrderId(activeOrder) === id) {
          setActiveOrder((prev) => (prev ? { ...prev, ...(updated || patch) } : null));
        }
      } else {
        setOrders((prev) =>
          prev.map((o) => (getOrderId(o) === id ? { ...o, ...patch } : o))
        );
        if (activeOrder && getOrderId(activeOrder) === id) {
          setActiveOrder((prev) => (prev ? { ...prev, ...patch } : null));
        }
      }
      const confirmNote = patch.status === "Confirmed" ? " and order confirmed" : "";
      toast.success(`${id} marked as ${nextPaymentStatus}${confirmNote}`);
      if (options.closeModal) setActiveOrder(null);
    } catch (err) {
      toast.error(err.message || "Could not update payment status.");
    } finally {
      setBusyId("");
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "order" || key === "customer" || key === "status" ? "asc" : "desc");
    }
  }

  const metrics = useMemo(() => {
    let paidSum = 0;
    let paidCount = 0;
    let verifiedSum = 0;
    let verifiedCount = 0;
    let awaitingSum = 0;
    let awaitingCount = 0;
    let issueSum = 0;
    let issueCount = 0;

    for (const o of orders) {
      const st = getPaymentStatus(o);
      const amt = getAmount(o);
      if (st === "Paid") {
        paidSum += amt;
        paidCount += 1;
      } else if (st === "Verified") {
        verifiedSum += amt;
        verifiedCount += 1;
      } else if (st === "Awaiting Verification") {
        awaitingSum += amt;
        awaitingCount += 1;
      } else if (st === "Rejected" || st === "Refunded") {
        issueSum += amt;
        issueCount += 1;
      }
    }
    return {
      paidSum,
      paidCount,
      verifiedSum,
      verifiedCount,
      awaitingSum,
      awaitingCount,
      issueSum,
      issueCount,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = orders.filter((o) => {
      const st = getPaymentStatus(o);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (receiptFilter === "with" && !o.receipt?.publicId) return false;
      if (receiptFilter === "without" && o.receipt?.publicId) return false;
      if (q) {
        const hay = [
          getOrderId(o),
          o.customer?.name || o.customerName,
          o.customer?.email,
          o.customer?.phone,
          o.customer?.businessName,
          o.transferReference || o.reference,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "order") {
        cmp = getOrderId(a).localeCompare(getOrderId(b));
      } else if (sortKey === "customer") {
        cmp = String(a.customer?.name || a.customerName || "").localeCompare(
          String(b.customer?.name || b.customerName || "")
        );
      } else if (sortKey === "amount") {
        cmp = getAmount(a) - getAmount(b);
      } else if (sortKey === "status") {
        cmp = getPaymentStatus(a).localeCompare(getPaymentStatus(b));
      } else {
        cmp =
          new Date(a.createdAt || a.date || 0).getTime() -
          new Date(b.createdAt || b.date || 0).getTime();
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [orders, statusFilter, receiptFilter, query, sortKey, sortDir]);

  const filteredAmount = useMemo(
    () => filtered.reduce((sum, o) => sum + getAmount(o), 0),
    [filtered]
  );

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

  const hasFilters = statusFilter !== "all" || receiptFilter !== "all" || Boolean(query.trim());

  const activeIsPdf =
    activeOrder?.receipt?.resourceType === "raw" ||
    String(activeOrder?.receipt?.format || "").toLowerCase() === "pdf" ||
    /\.pdf(\?|$)/i.test(receiptUrl);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Payments & Bank Transfers"
        description="Verify incoming MoniePoint transfers, inspect private receipts, and mark payments as verified or paid."
        actions={
          <>
            <button
              type="button"
              onClick={() => copyText(STORE_INFO.bankAccount.accountNumber, "acct")}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:bg-[#F6F8FB]"
              title="Copy MoniePoint account number"
            >
              <Landmark className="size-3.5 text-[#8E6514]" aria-hidden="true" />
              <span className="hidden sm:inline">{STORE_INFO.bankAccount.bankName}:</span>
              <span className="font-mono tabular-nums">{STORE_INFO.bankAccount.accountNumber}</span>
              {copiedKey === "acct" ? (
                <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="size-3 text-[#94A3B8]" aria-hidden="true" />
              )}
            </button>

            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={refreshing || !liveApi}
              onClick={() => fetchPayments({ silent: true })}
              className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
            >
              <RefreshCw
                className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>

            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={filtered.length === 0}
              onClick={() => exportPaymentsCsv(filtered)}
              className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </>
        }
      />

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Paid Revenue</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.paidSum)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {metrics.paidCount} settled {metrics.paidCount === 1 ? "payment" : "payments"}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-sky-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Verified Transfers</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <BadgeCheck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.verifiedSum)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {metrics.verifiedCount} verified, ready to mark paid
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Awaiting Review</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.awaitingSum)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {metrics.awaitingCount} pending {metrics.awaitingCount === 1 ? "transfer" : "transfers"}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-rose-400" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Rejected & Refunded</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.issueSum)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            {metrics.issueCount} flagged {metrics.issueCount === 1 ? "record" : "records"}
          </p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab.id === "all"
                  ? orders.length
                  : orders.filter((o) => getPaymentStatus(o) === tab.id).length;
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? tab.activeClass
                      : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-[#F4F7FC] text-[#4A607A]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order, name, phone, reference…"
              className="h-10 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-9 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-3">
          <div className="inline-flex items-center rounded-full border border-[#E3EAF4] bg-[#F8FAFC] p-0.5">
            {[
              { id: "all", label: "All receipts" },
              { id: "with", label: "Has receipt" },
              { id: "without", label: "No receipt" },
            ].map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setReceiptFilter(rf.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  receiptFilter === rf.id
                    ? "bg-[#0D1A3D] text-white"
                    : "text-[#5B6C84] hover:text-[#0D1A3D]"
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#64748B]">
            <span>
              Tip: click <strong className="text-sky-700">Verify</strong> once confirmed on MoniePoint, or <strong className="text-emerald-700">Mark Paid</strong> to settle immediately.
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setReceiptFilter("all");
                  setQuery("");
                }}
                className="cursor-pointer font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified Payments Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Landmark className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching transfers
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your payment status, receipt filter, or search term.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[960px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                    <th scope="col" className="whitespace-nowrap py-3.5 pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("order")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Order</span>
                        <SortIndicator column="order" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("customer")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Customer</span>
                        <SortIndicator column="customer" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                    >
                      Transfer & Receipt
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("date")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Date</span>
                        <SortIndicator column="date" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("amount")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Amount</span>
                        <SortIndicator column="amount" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("status")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Payment Status</span>
                        <SortIndicator column="status" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filtered.map((pay) => {
                    const id = getOrderId(pay);
                    const status = getPaymentStatus(pay);
                    const amount = getAmount(pay);
                    const customerName = pay.customer?.name || pay.customerName || "Customer";
                    const reference = pay.transferReference || pay.reference || "";
                    const hasReceipt = Boolean(pay.receipt?.publicId);
                    const isBusy = busyId === id;
                    const roleLabel = BUYER_ROLE_LABELS[pay.buyerRole] || "";

                    return (
                      <tr
                        key={id}
                        className="group bg-white transition-colors duration-150 hover:bg-[#F7FAFE]"
                      >
                        <td className="py-4 pl-6 pr-3 align-middle">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(id)}`}
                            className="font-display text-[13.5px] font-semibold text-[#0D1A3D] hover:underline"
                          >
                            {id}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {pay.totalBundles ? `${pay.totalBundles} bundles · ` : ""}
                            {normalizeOrderStatus(pay.status)}
                          </p>
                        </td>

                        <td className="px-3 py-4 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2FA] font-display text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]">
                              {getInitials(customerName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                                {customerName}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {[pay.customer?.phone, roleLabel].filter(Boolean).join(" · ") ||
                                  pay.customer?.email ||
                                  "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-4 align-middle">
                          <div className="flex flex-col items-start gap-1.5">
                            {reference ? (
                              <button
                                type="button"
                                onClick={() => copyText(reference, `ref-${id}`)}
                                className="inline-flex max-w-[190px] cursor-pointer items-center gap-1.5 rounded-md bg-[#F4F6FA] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[#334155] ring-1 ring-inset ring-[#E2E8F0] hover:bg-[#E9EEF5]"
                                title="Click to copy reference"
                              >
                                <span className="truncate">{reference}</span>
                                {copiedKey === `ref-${id}` ? (
                                  <Check className="size-3 shrink-0 text-emerald-600" />
                                ) : (
                                  <Copy className="size-2.5 shrink-0 text-[#94A3B8]" />
                                )}
                              </button>
                            ) : (
                              <span className="text-xs text-[#94A3B8]">No reference</span>
                            )}

                            {hasReceipt ? (
                              <button
                                type="button"
                                onClick={() => openReviewModal(pay)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10.5px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100"
                              >
                                <Paperclip className="size-2.5" aria-hidden="true" />
                                <span>View receipt</span>
                              </button>
                            ) : (
                              <span className="text-[10.5px] text-[#94A3B8]">No receipt uploaded</span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 align-middle text-[12.5px] text-[#475569]">
                          {formatDate(pay.createdAt || pay.date)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle">
                          <p className="font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                            {formatNaira(amount)}
                          </p>
                          {Number(pay.discount) > 0 && (
                            <p className="mt-0.5 text-[10.5px] font-medium text-emerald-700">
                              -{formatNaira(pay.discount)} promo
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <PaymentBadge status={status} />
                          {pay.adminNote && (
                            <p
                              className="mt-1 max-w-[160px] truncate text-[10.5px] text-[#64748B]"
                              title={pay.adminNote}
                            >
                              Note: {pay.adminNote}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {(status === "Awaiting Verification" ||
                              status === "Rejected" ||
                              status === "Refunded") && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handlePaymentUpdate(pay, "Verified", { confirmOrder: true })
                                }
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 text-[11.5px] font-semibold text-sky-800 transition-colors hover:bg-sky-600 hover:text-white disabled:opacity-50"
                              >
                                <BadgeCheck className="size-3.5" aria-hidden="true" />
                                <span>Verify</span>
                              </button>
                            )}

                            {status !== "Paid" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handlePaymentUpdate(pay, "Paid", { confirmOrder: true })
                                }
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <Check className="size-3.5" aria-hidden="true" />
                                <span>{isBusy ? "Saving…" : "Mark Paid"}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openReviewModal(pay)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              <span>Review</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((pay) => {
                const id = getOrderId(pay);
                const status = getPaymentStatus(pay);
                const amount = getAmount(pay);
                const customerName = pay.customer?.name || pay.customerName || "Customer";
                const reference = pay.transferReference || pay.reference || "";
                const isBusy = busyId === id;

                return (
                  <li key={id} className="space-y-3 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(id)}`}
                          className="font-display text-sm font-semibold text-[#0D1A3D]"
                        >
                          {id}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {customerName} · {formatDate(pay.createdAt || pay.date)}
                        </p>
                      </div>
                      <p className="shrink-0 font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(amount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <PaymentBadge status={status} />
                      {reference && (
                        <span className="truncate rounded bg-[#F4F6FA] px-2 py-0.5 font-mono text-[11px] text-[#475569]">
                          {reference}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {status !== "Verified" && status !== "Paid" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handlePaymentUpdate(pay, "Verified", { confirmOrder: true })
                          }
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-800"
                        >
                          <BadgeCheck className="size-3.5" />
                          <span>Verify</span>
                        </button>
                      )}
                      {status !== "Paid" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handlePaymentUpdate(pay, "Paid", { confirmOrder: true })
                          }
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white"
                        >
                          <Check className="size-3.5" />
                          <span>Mark Paid</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openReviewModal(pay)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D]"
                      >
                        <Eye className="size-3.5" />
                        <span>{pay.receipt?.publicId ? "Receipt & Review" : "Review"}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{orders.length}</strong>{" "}
                transactions
              </span>
              <span>
                Filtered total:{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {formatNaira(filteredAmount)}
                </strong>
              </span>
            </div>
          </>
        )}
      </div>

      {/* Transfer Review & Receipt Modal */}
      <DialogPrimitive.Root
        open={Boolean(activeOrder)}
        onOpenChange={(open) => {
          if (!open) setActiveOrder(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[min(94vw,640px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl focus:outline-none">
            {activeOrder && (() => {
              const id = getOrderId(activeOrder);
              const status = getPaymentStatus(activeOrder);
              const isBusy = busyId === id;
              const reference = activeOrder.transferReference || activeOrder.reference || "";
              return (
                <>
                  {/* Modal Header */}
                  <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                    <div className="flex items-start justify-between gap-4 pr-8">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                            Transfer Review · {id}
                          </DialogPrimitive.Title>
                          <PaymentBadge status={status} />
                        </div>
                        <DialogPrimitive.Description className="mt-1 text-xs text-white/70">
                          {activeOrder.customer?.name || activeOrder.customerName || "Customer"} ·{" "}
                          {formatDate(activeOrder.createdAt || activeOrder.date, true)}
                        </DialogPrimitive.Description>
                      </div>
                      <p className="shrink-0 font-display text-xl font-bold text-[#EAD08B] tabular-nums">
                        {formatNaira(getAmount(activeOrder))}
                      </p>
                    </div>
                    <DialogPrimitive.Close
                      aria-label="Close transfer review"
                      className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <X className="size-4" />
                    </DialogPrimitive.Close>
                  </div>

                  {/* Modal Body */}
                  <div className="space-y-5 p-6">
                    {/* Details Grid */}
                    <dl className="grid gap-3 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-[#64748B]">Customer</dt>
                        <dd className="mt-0.5 font-semibold text-[#0D1A3D]">
                          {activeOrder.customer?.name || activeOrder.customerName || "-"}
                        </dd>
                        {activeOrder.customer?.phone && (
                          <dd className="text-[#475569]">{activeOrder.customer.phone}</dd>
                        )}
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Transfer Reference</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5 font-mono font-semibold text-[#0D1A3D]">
                          <span>{reference || "Not provided"}</span>
                          {reference && (
                            <button
                              type="button"
                              onClick={() => copyText(reference, "modal-ref")}
                              className="cursor-pointer text-[#64748B] hover:text-[#0D1A3D]"
                              aria-label="Copy transfer reference"
                            >
                              <Copy className="size-3.5" />
                            </button>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Order Status</dt>
                        <dd className="mt-1">
                          <StatusBadge status={normalizeOrderStatus(activeOrder.status)} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Order Link</dt>
                        <dd className="mt-1">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(id)}`}
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          >
                            <span>Open full order</span>
                            <ExternalLink className="size-3" />
                          </Link>
                        </dd>
                      </div>
                    </dl>

                    {/* Receipt Preview */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]">
                          <FileText className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                          <span>Payment Receipt</span>
                        </h3>
                        {receiptUrl && (
                          <a
                            href={receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                          >
                            <span>Open in new tab</span>
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>

                      {!activeOrder.receipt?.publicId ? (
                        <div className="rounded-xl border border-dashed border-[#DCE3EE] bg-[#F8FAFC] px-4 py-6 text-center text-xs text-[#64748B]">
                          No receipt file was uploaded with this transfer. Confirm using the MoniePoint statement reference.
                        </div>
                      ) : loadingReceipt ? (
                        <div className="h-48 animate-pulse rounded-xl bg-[#F4F6FA]" />
                      ) : receiptUrl ? (
                        activeIsPdf ? (
                          <div className="flex items-center justify-between rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4">
                            <div className="flex items-center gap-3 text-xs">
                              <FileText className="size-8 text-indigo-600" />
                              <div>
                                <p className="font-semibold text-[#0D1A3D]">
                                  {activeOrder.receipt.originalName || "Payment receipt (PDF)"}
                                </p>
                                <p className="text-[#64748B]">Private signed PDF document</p>
                              </div>
                            </div>
                            <a
                              href={receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857]"
                            >
                              <span>Open PDF</span>
                              <ExternalLink className="size-3.5" />
                            </a>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-xl border border-[#DCE3EE] bg-[#F8FAFC]">
                            <img
                              src={receiptUrl}
                              alt={`Receipt for ${id}`}
                              className="max-h-72 w-full object-contain"
                            />
                          </div>
                        )
                      ) : (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                          Could not load the signed receipt URL. Verify Cloudinary credentials on the backend.
                        </div>
                      )}
                    </div>

                    {/* Admin Note */}
                    <div className="space-y-2">
                      <label
                        htmlFor="payment-admin-note"
                        className="block text-xs font-semibold text-[#0D1A3D]"
                      >
                        Verification Note (internal)
                      </label>
                      <textarea
                        id="payment-admin-note"
                        rows={2}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="e.g. Confirmed ₦150,200 credit on MoniePoint app at 2:14 PM..."
                        className="w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                    </div>

                    {/* Option to auto-confirm order */}
                    {normalizeOrderStatus(activeOrder.status) === "Order Placed" && (
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
                        <input
                          type="checkbox"
                          checked={alsoConfirmOrder}
                          onChange={(e) => setAlsoConfirmOrder(e.target.checked)}
                          className="size-4 rounded border-[#CBD5E1] accent-[#0D1A3D]"
                        />
                        <span>
                          Also move order fulfillment from <strong>Order Placed</strong> to{" "}
                          <strong>Confirmed</strong>
                        </span>
                      </label>
                    )}
                  </div>

                  {/* Modal Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePaymentUpdate(activeOrder, "Rejected", {
                            adminNote,
                            closeModal: true,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <XCircle className="size-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePaymentUpdate(activeOrder, "Refunded", {
                            adminNote,
                            closeModal: true,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#475569] hover:bg-slate-100 disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>Refunded</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePaymentUpdate(activeOrder, "Verified", {
                            adminNote,
                            confirmOrder: alsoConfirmOrder,
                            closeModal: true,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-sky-600 px-4 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        <span>Mark Verified</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePaymentUpdate(activeOrder, "Paid", {
                            adminNote,
                            confirmOrder: alsoConfirmOrder,
                            closeModal: true,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        <span>{isBusy ? "Saving…" : "Mark Paid"}</span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
