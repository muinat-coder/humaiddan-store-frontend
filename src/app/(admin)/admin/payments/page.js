"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Link2,
  MessageSquareText,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, formatRelativeTime } from "@/lib/format";
import { STORE_INFO, getOrderStatusLabel, normalizeOrderStatus } from "@/lib/constants";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { OrderSourceBadge } from "@/components/shared/OrderSourceBadge";
import { RecordPaymentModal } from "@/components/admin/RecordPaymentModal";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const DATE_RANGES = [
  { id: "all", label: "All time", short: "All time" },
  { id: "today", label: "Today", short: "Today" },
  { id: "week", label: "This week", short: "Week" },
  { id: "month", label: "This month", short: "Month" },
  { id: "3months", label: "Last 3 months", short: "3 months" },
];

const CHANNEL_OPTIONS = [
  { value: "all", label: "All channels" },
  { value: "web", label: "Website", dot: "bg-[#0D1A3D]" },
  { value: "whatsapp", label: "WhatsApp", dot: "bg-emerald-500" },
  { value: "walkin", label: "Walk-in", dot: "bg-amber-500" },
  { value: "phone", label: "Phone call", dot: "bg-sky-500" },
  { value: "admin", label: "Other admin", dot: "bg-slate-500" },
];

// Grouped filters set from the KPI cards
const GROUP_FILTERS = {
  awaiting_or_verified: {
    label: "Awaiting & verified",
    statuses: ["Awaiting Verification", "Verified"],
  },
  issues: {
    label: "Rejected & refunded",
    statuses: ["Rejected", "Refunded", "Refund Pending", "Partially Refunded"],
  },
};

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Awaiting Verification", label: "Awaiting", activeClass: "bg-amber-600 text-white" },
  { id: "Verified", label: "Verified", activeClass: "bg-sky-700 text-white" },
  { id: "Part Payment", label: "Part payment", activeClass: "bg-indigo-700 text-white" },
  { id: "Paid", label: "Fully paid", activeClass: "bg-emerald-700 text-white" },
  { id: "Refund Pending", label: "Refund pending", activeClass: "bg-amber-700 text-white" },
  { id: "Partially Refunded", label: "Part refund", activeClass: "bg-orange-700 text-white" },
  { id: "Rejected", label: "Rejected", activeClass: "bg-rose-700 text-white" },
  { id: "Refunded", label: "Refunded", activeClass: "bg-slate-700 text-white" },
  { id: "Cancelled", label: "Cancelled", activeClass: "bg-slate-600 text-white" },
];

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  "part payment": "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20",
  verified: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20",
  confirmed: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35",
  pending: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35",
  "refund pending": "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-500/30",
  "partially refunded": "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-500/30",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
  refunded: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-400/30",
  cancelled: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/80",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  "part payment": "bg-indigo-500",
  verified: "bg-sky-500",
  confirmed: "bg-sky-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  "refund pending": "bg-amber-500",
  "partially refunded": "bg-orange-500",
  rejected: "bg-rose-500",
  refunded: "bg-slate-500",
  cancelled: "bg-slate-400",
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
  return Math.max(0, Number(order?.total ?? order?.amount ?? 0));
}

function getAmountPaid(order) {
  const status = getPaymentStatus(order);
  const total = getAmount(order);
  if (status === "Paid") return total;
  const raw = Number(order?.amountPaid);
  if (Number.isFinite(raw) && raw > 0) return Math.min(total, raw);
  return 0;
}

function getBalanceDue(order) {
  const total = getAmount(order);
  const paid = getAmountPaid(order);
  return Math.max(0, total - paid);
}

function getOrderNotes(order) {
  if (Array.isArray(order?.paymentNotes) && order.paymentNotes.length > 0) {
    return order.paymentNotes;
  }
  if (order?.adminNote) {
    return [
      {
        text: order.adminNote,
        authorName: "Admin",
        createdAt: order.updatedAt || order.createdAt || null,
      },
    ];
  }
  return [];
}

function getRangeStart(rangeId) {
  if (rangeId === "all") return null;
  const now = new Date();
  if (rangeId === "today") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  if (rangeId === "week") {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday start
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff).getTime();
  }
  if (rangeId === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }
  if (rangeId === "3months") {
    return new Date(now.getFullYear(), now.getMonth() - 2, 1).getTime();
  }
  return null;
}

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(val) {
  const d = stripDigits(val);
  if (!d) return "";
  return Number(d).toLocaleString("en-NG");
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

const PAYMENT_TEXT = {
  paid: "text-emerald-700",
  confirmed: "text-emerald-700",
  verified: "text-sky-700",
  "part payment": "text-indigo-700",
  "awaiting verification": "text-[#9A6B16]",
  pending: "text-[#9A6B16]",
  rejected: "text-rose-700",
  refunded: "text-rose-700",
};

function PaymentInline({ status, paid = 0, balance = 0 }) {
  const display = status === "Paid" ? "Fully Paid" : status || "Awaiting Verification";
  const key = String(status || "Awaiting Verification").toLowerCase();
  const textClass = PAYMENT_TEXT[key] || "text-[#64748B]";
  const dot = PAYMENT_DOT[key] || "bg-slate-400";
  return (
    <div className="mt-1 flex flex-col items-end gap-0.5">
      <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium leading-none ${textClass}`}>
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span>{display}</span>
      </span>
      {status === "Part Payment" && (
        <span className="text-[10.5px] font-medium text-[#64748B] tabular-nums">
          Paid {formatNaira(paid)} · Due {formatNaira(balance)}
        </span>
      )}
    </div>
  );
}

function PaymentBadge({ status }) {
  const display = status === "Paid" ? "Fully Paid" : status || "Awaiting Verification";
  const key = String(status || "Awaiting Verification").toLowerCase();
  const pill = PAYMENT_PILL[key] || "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300";
  const dot = PAYMENT_DOT[key] || "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      <span>{display}</span>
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
    "Total",
    "Amount Paid",
    "Balance Due",
    "Receipt Attached",
    "Latest Comment",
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
        getAmount(o),
        getAmountPaid(o),
        getBalanceDue(o),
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
  const currentUser = useSessionStore((state) => state.user);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockPayments);
  const [customPayments, setCustomPayments] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [dateRange, setDateRange] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("status");
    if (param && STATUS_TABS.some((t) => t.id === param)) {
      setStatusFilter(param);
    }
  }, []);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [copiedKey, setCopiedKey] = useState("");
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [attachTarget, setAttachTarget] = useState(null);
  const [attachOrderOptions, setAttachOrderOptions] = useState([]);
  const [attachLoadingOrders, setAttachLoadingOrders] = useState(false);
  const [attachSelectedRef, setAttachSelectedRef] = useState("");
  const [attaching, setAttaching] = useState(false);

  // Confirm Full Payment Modal
  const [confirmPaidOrder, setConfirmPaidOrder] = useState(null);
  const [confirmComment, setConfirmComment] = useState("");
  const [confirmMoveOrder, setConfirmMoveOrder] = useState(true);

  // Admin Notes Modal
  const [notesModalOrder, setNotesModalOrder] = useState(null);

  // Review / Receipt / Part Payment / Comments Modal
  const [activeOrder, setActiveOrder] = useState(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [alsoConfirmOrder, setAlsoConfirmOrder] = useState(true);
  const [partPanelOpen, setPartPanelOpen] = useState(false);
  const [partAmountInput, setPartAmountInput] = useState("");

  const fetchPayments = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError("");
      try {
        const token = await getValidAccessToken();
        if (!token) {
          setLoadError("Your session expired. Please sign in again.");
          return;
        }
        const [ordRes, payRes] = await Promise.all([
          adminApi.getOrders(token, { limit: 100 }),
          adminApi.getPaymentRecords(token, { limit: 100 }).catch(() => ({ data: [] })),
        ]);
        setOrders(ordRes?.data || []);
        setCustomPayments(payRes?.data || []);
      } catch (err) {
        const msg = err.message || "Could not load payments. Check your connection and try again.";
        setLoadError(msg);
        toast.error(msg);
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

  function openConfirmPaidModal(order) {
    setConfirmPaidOrder(order);
    setConfirmComment("");
    setConfirmMoveOrder(normalizeOrderStatus(order.status) === "Order Placed");
  }

  async function openReviewModal(order) {
    setActiveOrder(order);
    setCommentInput("");
    setPartPanelOpen(getPaymentStatus(order) === "Part Payment");
    const existingPaid = getAmountPaid(order);
    setPartAmountInput(
      existingPaid > 0 && existingPaid < getAmount(order) ? String(existingPaid) : ""
    );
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
    if (!id) return false;

    const total = getAmount(order);
    const patch = {};
    if (nextPaymentStatus) patch.paymentStatus = nextPaymentStatus;
    if (options.amountPaid !== undefined) patch.amountPaid = options.amountPaid;
    if (options.comment && options.comment.trim()) patch.comment = options.comment.trim();
    if (
      options.confirmOrder &&
      ["Paid", "Verified", "Part Payment"].includes(nextPaymentStatus) &&
      normalizeOrderStatus(order.status) === "Order Placed"
    ) {
      patch.status = "Confirmed";
    }

    setBusyId(id);
    try {
      let merged;
      if (liveApi) {
        const token = await getValidAccessToken();
        const res = await adminApi.updateOrder(id, patch, token);
        merged = { ...order, ...(res?.data || patch) };
      } else {
        const nowIso = new Date().toISOString();
        const localPatch = { ...patch };
        if (nextPaymentStatus === "Paid") {
          localPatch.amountPaid = total;
          localPatch.balanceDue = 0;
          localPatch.paidAt = nowIso;
        } else if (nextPaymentStatus === "Part Payment") {
          const amt = Math.max(0, Number(options.amountPaid) || 0);
          localPatch.amountPaid = Math.min(total, amt);
          localPatch.balanceDue = Math.max(0, total - amt);
          if (amt >= total) localPatch.paymentStatus = "Paid";
        }
        const existingNotes = getOrderNotes(order);
        if (patch.comment) {
          localPatch.adminNote = patch.comment;
          localPatch.paymentNotes = [
            ...existingNotes,
            {
              text: patch.comment,
              authorName: currentUser?.name || "Admin",
              authorEmail: currentUser?.email || "",
              createdAt: nowIso,
            },
          ];
        }
        merged = { ...order, ...localPatch };
      }

      setOrders((prev) => prev.map((o) => (getOrderId(o) === id ? merged : o)));
      if (activeOrder && getOrderId(activeOrder) === id) {
        setActiveOrder(merged);
      }

      if (options.successMessage) {
        toast.success(options.successMessage);
      } else if (nextPaymentStatus === "Paid") {
        toast.success(`${id} marked as Fully Paid`);
      } else if (nextPaymentStatus === "Part Payment") {
        toast.success(
          `Part payment saved for ${id} (${formatNaira(merged.amountPaid)} paid)`
        );
      } else if (nextPaymentStatus) {
        toast.success(`${id} marked as ${nextPaymentStatus}`);
      } else {
        toast.success("Comment saved");
      }

      if (options.closeReviewModal) setActiveOrder(null);
      if (options.closeConfirmModal) setConfirmPaidOrder(null);
      return true;
    } catch (err) {
      toast.error(err.message || "Could not update payment.");
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function openAttachModal(payment) {
    setAttachTarget(payment);
    setAttachSelectedRef("");
    setAttachOrderOptions([]);
    if (!liveApi) return;
    setAttachLoadingOrders(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.getCustomerOpenOrders(
        {
          userId: payment.user || "",
          email: payment.customer?.email || "",
          phone: payment.customer?.phone || "",
        },
        token
      );
      const list = res?.data || [];
      // Fall back to all unpaid orders if customer has none matched yet
      const finalList =
        list.length > 0
          ? list
          : orders.filter(
              (o) =>
                getPaymentStatus(o) !== "Paid" &&
                normalizeOrderStatus(o.status) !== "Cancelled"
            );
      setAttachOrderOptions(finalList);
      if (finalList[0]) {
        setAttachSelectedRef(getOrderId(finalList[0]));
      }
    } catch {
      setAttachOrderOptions([]);
    } finally {
      setAttachLoadingOrders(false);
    }
  }

  async function confirmAttachPayment() {
    if (!attachTarget || !attachSelectedRef) return;
    setAttaching(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.attachPaymentToOrder(
        attachTarget.id || attachTarget.paymentRef,
        attachSelectedRef,
        token
      );
      const updatedOrder = res?.order;
      toast.success(
        `Attached ${attachTarget.paymentRef} to ${attachSelectedRef}${
          updatedOrder
            ? ` (${updatedOrder.paymentStatus}${
                updatedOrder.balanceDue > 0
                  ? ` · ${formatNaira(updatedOrder.balanceDue)} due`
                  : ""
              })`
            : ""
        }`
      );
      setAttachTarget(null);
      await fetchPayments({ silent: true });
    } catch (err) {
      toast.error(err.message || "Could not attach payment to order.");
    } finally {
      setAttaching(false);
    }
  }

  async function handleCustomPaymentStatus(payment, nextStatus) {
    const pid = payment.id || payment.paymentRef;
    setBusyId(pid);
    try {
      const token = await getValidAccessToken();
      await adminApi.updatePaymentRecord(pid, { status: nextStatus }, token);
      toast.success(`${payment.paymentRef} marked as ${nextStatus}`);
      await fetchPayments({ silent: true });
    } catch (err) {
      toast.error(err.message || "Could not update custom payment.");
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

  // Scope KPIs & tab counts to the active date range
  const dateScopedOrders = useMemo(() => {
    const startMs = getRangeStart(dateRange);
    if (startMs === null) return orders;
    return orders.filter((o) => {
      const t = new Date(o.createdAt || o.date || 0).getTime();
      return Number.isFinite(t) && t >= startMs;
    });
  }, [orders, dateRange]);

  const metrics = useMemo(() => {
    let paidSum = 0;
    let paidCount = 0;
    let partCollected = 0;
    let partBalance = 0;
    let partCount = 0;
    let awaitingSum = 0;
    let awaitingCount = 0;
    let issueSum = 0;
    let issueCount = 0;

    for (const o of dateScopedOrders) {
      const st = getPaymentStatus(o);
      const amt = getAmount(o);
      if (st === "Paid") {
        paidSum += amt;
        paidCount += 1;
      } else if (st === "Part Payment") {
        partCollected += getAmountPaid(o);
        partBalance += getBalanceDue(o);
        partCount += 1;
      } else if (st === "Verified" || st === "Awaiting Verification") {
        awaitingSum += amt;
        awaitingCount += 1;
      } else if (st === "Rejected" || st === "Refunded" || st === "Refund Pending" || st === "Partially Refunded") {
        issueSum += amt;
        issueCount += 1;
      }
    }
    return {
      paidSum,
      paidCount,
      partCollected,
      partBalance,
      partCount,
      awaitingSum,
      awaitingCount,
      issueSum,
      issueCount,
    };
  }, [dateScopedOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = dateScopedOrders.filter((o) => {
      const st = getPaymentStatus(o);
      if (statusFilter === "awaiting_or_verified") {
        if (!["Awaiting Verification", "Verified"].includes(st)) return false;
      } else if (statusFilter === "issues") {
        if (!["Rejected", "Refunded", "Refund Pending", "Partially Refunded"].includes(st)) return false;
      } else if (statusFilter !== "all" && st !== statusFilter) {
        return false;
      }
      if (sourceFilter !== "all") {
        const orderSrc = String(o.source || "web").toLowerCase();
        if (orderSrc !== sourceFilter) return false;
      }
      if (q) {
        const hay = [
          getOrderId(o),
          o.customer?.name || o.customerName,
          o.customer?.email,
          o.customer?.phone,
          o.customer?.businessName,
          o.transferReference || o.reference,
          o.adminNote,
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
  }, [dateScopedOrders, statusFilter, sourceFilter, query, sortKey, sortDir]);

  const filteredAmount = useMemo(
    () => filtered.reduce((sum, o) => sum + getAmount(o), 0),
    [filtered]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [dateRange, statusFilter, sourceFilter, query]);

  useEffect(() => {
    function handleKey(event) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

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

  const hasFilters =
    dateRange !== "all" ||
    statusFilter !== "all" ||
    sourceFilter !== "all" ||
    Boolean(query.trim());

  const statusCounts = useMemo(() => {
    const counts = { all: dateScopedOrders.length };
    for (const o of dateScopedOrders) {
      const st = getPaymentStatus(o);
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [dateScopedOrders]);

  const railTabs = useMemo(() => {
    const counts = statusCounts;
    const tabs = STATUS_TABS.filter(
      (tab) =>
        tab.id === "all" ||
        (counts[tab.id] || 0) > 0 ||
        statusFilter === tab.id
    ).map((tab) => ({
      id: tab.id,
      label: tab.id === "all" ? "All" : tab.label,
      count: counts[tab.id] || 0,
      dot: tab.id === "all" ? null : PAYMENT_DOT[String(tab.id).toLowerCase()] || "bg-slate-400",
    }));
    const group = GROUP_FILTERS[statusFilter];
    if (group) {
      tabs.push({
        id: statusFilter,
        label: group.label,
        count: group.statuses.reduce((sum, st) => sum + (counts[st] || 0), 0),
        dot: statusFilter === "issues" ? "bg-rose-500" : "bg-amber-500",
      });
    }
    return tabs;
  }, [statusCounts, statusFilter]);


  const activeChips = [
    statusFilter !== "all" && {
      key: "status",
      label:
        GROUP_FILTERS[statusFilter]?.label ||
        STATUS_TABS.find((t) => t.id === statusFilter)?.label ||
        statusFilter,
      clear: () => setStatusFilter("all"),
    },
    dateRange !== "all" && {
      key: "date",
      label: DATE_RANGES.find((r) => r.id === dateRange)?.label || dateRange,
      clear: () => setDateRange("all"),
    },
    sourceFilter !== "all" && {
      key: "source",
      label: CHANNEL_OPTIONS.find((c) => c.value === sourceFilter)?.label || sourceFilter,
      clear: () => setSourceFilter("all"),
    },
    query.trim() && {
      key: "query",
      label: `“${query.trim()}”`,
      clear: () => setQuery(""),
    },
  ].filter(Boolean);

  function clearAllFilters() {
    setDateRange("all");
    setStatusFilter("all");
    setSourceFilter("all");
    setQuery("");
  }

  const activeIsPdf =
    activeOrder?.receipt?.resourceType === "raw" ||
    String(activeOrder?.receipt?.format || "").toLowerCase() === "pdf" ||
    /\.pdf(\?|$)/i.test(receiptUrl);

  return (
    <div className="min-w-0 max-w-full space-y-5 overflow-x-clip">
      <AdminPageHeader
        title="Payments"
        description="Verify bank transfers, track part payments, and settle orders safely."
        actions={
          <>
            <button
              type="button"
              disabled={refreshing || !liveApi}
              onClick={() => fetchPayments({ silent: true })}
              title="Refresh payments"
              aria-label="Refresh payments"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#526379] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] hover:text-[#0D1A3D] disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>

            {filtered.length > 0 && (
              <button
                type="button"
                onClick={() => exportPaymentsCsv(filtered)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setRecordModalOpen(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857]"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Record Payment</span>
            </button>
          </>
        }
      />

      {/* 4 Interactive KPI Cards Aligned with /admin/orders */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "Paid" ? "all" : "Paid")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-emerald-400 sm:p-5 ${
            statusFilter === "Paid"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Fully Paid</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(metrics.paidSum)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${metrics.paidCount} settled ${metrics.paidCount === 1 ? "order" : "orders"}`
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === "Part Payment" ? "all" : "Part Payment")
          }
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-indigo-400 sm:p-5 ${
            statusFilter === "Part Payment"
              ? "border-indigo-600 ring-2 ring-indigo-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Part Payments</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-500/15 sm:size-9">
              <Wallet className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(metrics.partCollected)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] tabular-nums sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-24 animate-pulse rounded bg-[#F1F5F9]" />
            ) : metrics.partCount > 0 ? (
              `${formatNaira(metrics.partBalance)} balance due (${metrics.partCount})`
            ) : (
              "No open balances"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(
              statusFilter === "awaiting_or_verified" ? "all" : "awaiting_or_verified"
            )
          }
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-amber-400 sm:p-5 ${
            statusFilter === "awaiting_or_verified"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Awaiting & Verified</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] sm:size-9">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(metrics.awaitingSum)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-24 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${metrics.awaitingCount} awaiting settlement`
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "issues" ? "all" : "issues")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-rose-400 sm:p-5 ${
            statusFilter === "issues"
              ? "border-rose-500 ring-2 ring-rose-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Rejected & Refunded</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/15 sm:size-9">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? (
              <span className="inline-block h-6 w-20 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-28" />
            ) : (
              formatNaira(metrics.issueSum)
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${metrics.issueCount} flagged ${metrics.issueCount === 1 ? "record" : "records"}`
            )}
          </p>
        </button>
      </div>

      {/* Filter panel: status rail, controls, result summary */}
      <section
        aria-label="Filter payments"
        className="min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
      >
        <div className="relative border-b border-[#E3EAF4] bg-[#F8FAFC]">
          <div
            role="tablist"
            aria-label="Payment status"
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
                  onClick={() => setStatusFilter(tab.id)}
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
              aria-label="Search payments"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search order, name or reference"
              className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-11 text-base text-[#0D1A3D] transition-colors placeholder:text-[#94A3B8] hover:border-[#C9D4E3] focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:pr-12 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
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
              {DATE_RANGES.map((range) => {
                const selected = dateRange === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={range.label}
                    onClick={() => setDateRange(range.id)}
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
              onValueChange={setSourceFilter}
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
                "Loading payments…"
              ) : (
                <>
                  <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "payment" : "payments"}
                  <span className="mx-1.5 text-[#CBD5E1]">·</span>
                  <span className="font-semibold text-[#0D1A3D]">{formatNaira(filteredAmount)}</span>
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

          <button
            type="button"
            onClick={() => copyText(STORE_INFO.bankAccount.accountNumber, "acct")}
            className="inline-flex h-8 max-w-full shrink-0 cursor-pointer items-center gap-2 self-start rounded-lg border border-[#E3EAF4] bg-white px-2.5 text-xs text-[#5B6C84] transition-colors hover:border-[#C9D4E3] hover:text-[#0D1A3D] sm:self-auto"
            title="Copy bank account number"
          >
            <Landmark className="size-3.5 shrink-0 text-[#9A7218]" aria-hidden="true" />
            <span className="truncate">{STORE_INFO.bankAccount.bankName}</span>
            <span className="font-mono font-semibold tabular-nums text-[#0D1A3D]">
              {STORE_INFO.bankAccount.accountNumber}
            </span>
            {copiedKey === "acct" ? (
              <Check className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>

      {/* Streamlined Payments Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
              <AlertTriangle className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              Could not load payments
            </p>
            <p className="mt-1 max-w-md text-xs text-rose-700">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchPayments()}
              className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857]"
            >
              <RefreshCw className="size-3.5" />
              <span>Try again</span>
            </button>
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
              Try adjusting your period, payment status, channel, or search term.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table (6 Clean Columns aligned with /admin/orders) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="whitespace-nowrap py-3 pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("order")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] hover:text-[#0D1A3D]"
                      >
                        <span>Order</span>
                        <SortIndicator column="order" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleSort("customer")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] hover:text-[#0D1A3D]"
                      >
                        <span>Customer</span>
                        <SortIndicator column="customer" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
                    >
                      Proof
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
                    >
                      Notes
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleSort("date")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] hover:text-[#0D1A3D]"
                      >
                        <span>Placed</span>
                        <SortIndicator column="date" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("amount")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B] hover:text-[#0D1A3D]"
                      >
                        <span>Amount</span>
                        <SortIndicator column="amount" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {visible.map((pay) => {
                    const id = getOrderId(pay);
                    const status = getPaymentStatus(pay);
                    const amount = getAmount(pay);
                    const paid = getAmountPaid(pay);
                    const balance = getBalanceDue(pay);
                    const customerName = pay.customer?.name || pay.customerName || "Customer";
                    const hasReceipt = Boolean(pay.receipt?.publicId);
                    const orderNotes = getOrderNotes(pay);
                    const notesCount = orderNotes.length;
                    const latestNoteText = notesCount > 0 ? orderNotes[orderNotes.length - 1]?.text || "" : "";
                    const isBusy = busyId === id;
                    const roleLabel = BUYER_ROLE_LABELS[pay.buyerRole] || "";
                    const dateValue = pay.createdAt || pay.date;
                    const relDate = formatRelativeTime(dateValue);

                    return (
                      <tr
                        key={id}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        {/* Order + Thumbnails + Inline Channel */}
                        <td className="py-4 pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            <OrderThumbStack items={pay.items} size="md" fixedWidth />
                            <div className="min-w-0">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(id)}`}
                                className="block whitespace-nowrap font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D] transition-colors hover:text-[#22417E] hover:underline"
                              >
                                {id}
                              </Link>
                              <div className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[11px] text-[#64748B]">
                                <OrderSourceBadge source={pay.source} variant="inline" showWeb />
                                <span aria-hidden="true" className="text-[#CBD5E1]">
                                  ·
                                </span>
                                <Link
                                  href={`/admin/orders/${encodeURIComponent(id)}`}
                                  title={`Open order ${id}`}
                                  className="hover:text-[#0D1A3D] hover:underline"
                                >
                                  {getOrderStatusLabel(pay.status)}
                                </Link>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="px-4 py-4 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5FA] font-display text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#E2E8F0]">
                              {getInitials(customerName)}
                            </span>
                            <div className="min-w-0">
                              {pay.user || pay.userId ? (
                                <Link
                                  href={`/admin/customers/${encodeURIComponent(String(pay.user || pay.userId))}`}
                                  title={`View ${customerName}'s profile`}
                                  className="block truncate text-[13px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline"
                                >
                                  {customerName}
                                </Link>
                              ) : (
                                <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                                  {customerName}
                                </p>
                              )}
                              <p className="truncate text-[11px] text-[#64748B]">
                                {[pay.customer?.phone, roleLabel].filter(Boolean).join(" · ") ||
                                  pay.customer?.email ||
                                  "-"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Compact Proof Thumbnail */}
                        <td className="px-4 py-4 align-middle">
                          {hasReceipt ? (
                            <button
                              type="button"
                              onClick={() => void openReviewModal(pay)}
                              title={
                                pay.receipt?.format === "pdf"
                                  ? "View PDF receipt"
                                  : "View payment proof"
                              }
                              aria-label={`View payment proof for ${id}`}
                              className="group/proof relative block h-10 w-14 cursor-pointer overflow-hidden rounded-lg border border-[#DCE3EE] bg-[#F4F6FA] transition-all duration-150 hover:border-[#0D1A3D]/45 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/30"
                            >
                              {pay.receipt?.resourceType !== "raw" &&
                              pay.receipt?.format !== "pdf" &&
                              pay.receiptUrl ? (
                                <img
                                  src={pay.receiptUrl}
                                  alt={`Payment proof for ${id}`}
                                  loading="lazy"
                                  className="size-full object-cover object-top transition-transform duration-200 group-hover/proof:scale-110"
                                />
                              ) : (
                                <span className="flex size-full flex-col items-center justify-center gap-0.5 bg-[#F8FAFC] text-[#5B6C84]">
                                  <FileText className="size-4" strokeWidth={1.8} aria-hidden="true" />
                                  <span className="text-[8px] font-bold uppercase tracking-[0.04em] leading-none">
                                    PDF
                                  </span>
                                </span>
                              )}
                              <span
                                aria-hidden="true"
                                className="absolute inset-0 flex items-center justify-center bg-[#0D1A3D]/55 text-white opacity-0 transition-opacity duration-150 group-hover/proof:opacity-100 group-focus-visible/proof:opacity-100"
                              >
                                <Eye className="size-3.5" strokeWidth={2.2} />
                              </span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#CBD5E1]">-</span>
                          )}
                        </td>

                        {/* Admin Notes */}
                        <td className="px-4 py-4 align-middle">
                          {notesCount > 0 ? (
                            <button
                              type="button"
                              onClick={() => setNotesModalOrder(pay)}
                              title={latestNoteText || `View ${notesCount} admin ${notesCount === 1 ? "note" : "notes"}`}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FEF8EA] px-2.5 py-1 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] transition-colors hover:bg-[#FBF0D2] hover:text-[#6B4A0D]"
                            >
                              <MessageSquareText className="size-3 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                              <span>
                                {notesCount} {notesCount === 1 ? "note" : "notes"}
                              </span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#CBD5E1]">-</span>
                          )}
                        </td>

                        {/* Date + Relative */}
                        <td className="whitespace-nowrap px-4 py-4 align-middle">
                          <p className="text-[12.5px] font-medium text-[#0D1A3D]">
                            {formatDate(dateValue)}
                          </p>
                          {relDate && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">{relDate}</p>
                          )}
                        </td>

                        {/* Amount + Inline Payment Status + Notes */}
                        <td className="whitespace-nowrap px-4 py-4 text-right align-middle">
                          <p className="font-display text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#0D1A3D]">
                            {formatNaira(amount)}
                          </p>
                          <PaymentInline
                            status={status}
                            paid={paid}
                            balance={balance}
                          />
                        </td>

                        {/* Actions */}
                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {status !== "Paid" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openConfirmPaidModal(pay)}
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.97] disabled:opacity-50"
                              >
                                <Check className="size-3.5" aria-hidden="true" />
                                <span>{isBusy ? "Saving…" : "Mark Paid"}</span>
                              </button>
                            )}
                            <Link
                              href={`/admin/payments/${encodeURIComponent(id)}`}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white active:scale-[0.97]"
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              <span>Review</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#E8EEF5] md:hidden">
              {visible.map((pay) => {
                const id = getOrderId(pay);
                const status = getPaymentStatus(pay);
                const amount = getAmount(pay);
                const paid = getAmountPaid(pay);
                const balance = getBalanceDue(pay);
                const customerName = pay.customer?.name || pay.customerName || "Customer";
                const hasReceipt = Boolean(pay.receipt?.publicId);
                const mobileNotesCount = getOrderNotes(pay).length;
                const dateValue = pay.createdAt || pay.date;
                const relDate = formatRelativeTime(dateValue);
                const isBusy = busyId === id;

                return (
                  <li key={id} className="space-y-3 odd:bg-white even:bg-[#F8FAFC] p-4">
                    <div className="flex items-start gap-3">
                      <OrderThumbStack items={pay.items} size="sm" fixedWidth />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/admin/orders/${encodeURIComponent(id)}`}
                              className="font-mono text-[13px] font-semibold text-[#0D1A3D]"
                            >
                              {id}
                            </Link>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                              <OrderSourceBadge source={pay.source} variant="inline" showWeb />
                              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                              <span>{getOrderStatusLabel(pay.status)}</span>
                            </div>
                          </div>
                          <p className="shrink-0 font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                            {formatNaira(amount)}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {pay.user || pay.userId ? (
                            <Link
                              href={`/admin/customers/${encodeURIComponent(String(pay.user || pay.userId))}`}
                              className="font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline"
                            >
                              {customerName}
                            </Link>
                          ) : (
                            customerName
                          )}{" "}
                          · {formatDate(dateValue)}
                          {relDate ? ` (${relDate})` : ""}
                        </p>
                        {status === "Part Payment" && (
                          <p className="mt-1 text-[11px] font-semibold text-indigo-700 tabular-nums">
                            Paid {formatNaira(paid)} · Balance {formatNaira(balance)}
                          </p>
                        )}
                      </div>
                    </div>

                    {(hasReceipt || mobileNotesCount > 0) && (
                      <div className="flex items-center gap-2.5 pt-0.5">
                        {hasReceipt && (
                          <button
                            type="button"
                            onClick={() => void openReviewModal(pay)}
                            aria-label={`View payment proof for ${id}`}
                            className="group/proof relative block h-10 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-[#DCE3EE] bg-[#F4F6FA]"
                          >
                            {pay.receipt?.resourceType !== "raw" &&
                            pay.receipt?.format !== "pdf" &&
                            pay.receiptUrl ? (
                              <img
                                src={pay.receiptUrl}
                                alt={`Payment proof for ${id}`}
                                loading="lazy"
                                className="size-full object-cover object-top"
                              />
                            ) : (
                              <span className="flex size-full flex-col items-center justify-center gap-0.5 bg-[#F8FAFC] text-[#5B6C84]">
                                <FileText className="size-4" strokeWidth={1.8} aria-hidden="true" />
                                <span className="text-[8px] font-bold uppercase tracking-[0.04em] leading-none">
                                  PDF
                                </span>
                              </span>
                            )}
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 flex items-center justify-center bg-[#0D1A3D]/55 text-white opacity-0 transition-opacity duration-150 group-hover/proof:opacity-100 group-focus-visible/proof:opacity-100"
                            >
                              <Eye className="size-3.5" strokeWidth={2.2} />
                            </span>
                          </button>
                        )}
                        {mobileNotesCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setNotesModalOrder(pay)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FEF8EA] px-2.5 py-1 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] hover:bg-[#FBF0D2]"
                          >
                            <MessageSquareText className="size-3 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                            <span>
                              {mobileNotesCount} {mobileNotesCount === 1 ? "note" : "notes"}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <PaymentBadge status={status} />
                      <div className="flex items-center gap-1.5">
                        {status !== "Paid" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openConfirmPaidModal(pay)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white"
                          >
                            <Check className="size-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                        <Link
                          href={`/admin/payments/${encodeURIComponent(id)}`}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D]"
                        >
                          <Eye className="size-3.5" />
                          <span>Review</span>
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pagination & Summary Footer (aligned with /admin/orders) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EBF3] bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B] tabular-nums sm:px-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  Showing{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {(safePage - 1) * pageSize + 1}-
                    {Math.min(filtered.length, safePage * pageSize)}
                  </strong>{" "}
                  of <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                  transactions
                </span>
                <span aria-hidden="true" className="hidden h-3 w-px bg-[#DCE3EE] sm:inline-block" />
                <span>
                  Filtered total:{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {formatNaira(filteredAmount)}
                  </strong>
                </span>
              </div>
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

      {/* Confirm Full Payment Modal (Popping Numbers) */}
      <DialogPrimitive.Root
        open={Boolean(confirmPaidOrder)}
        onOpenChange={(open) => {
          if (!open && !busyId) setConfirmPaidOrder(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[min(94vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {confirmPaidOrder && (() => {
              const id = getOrderId(confirmPaidOrder);
              const total = getAmount(confirmPaidOrder);
              const alreadyPaid = getAmountPaid(confirmPaidOrder);
              const confirmingNow = Math.max(0, total - alreadyPaid);
              const isPartBefore = alreadyPaid > 0 && alreadyPaid < total;
              const isBusy = busyId === id;

              return (
                <>
                  <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmPaidOrder(null)}
                      aria-label="Close confirmation"
                      className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
                    >
                      <X className="size-4" />
                    </button>
                    <div className="flex items-center gap-3 pr-8">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                        <CheckCircle2 className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                          Confirm Full Payment
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="mt-0.5 text-xs text-white/70">
                          Double-check your bank alert before marking settled.
                        </DialogPrimitive.Description>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-6">
                    {/* Hero Amount Card */}
                    <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-[#F6FAF8] px-5 py-5 text-center shadow-2xs">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                        {isPartBefore ? "Confirming Remaining Balance" : "Confirming Full Amount Received"}
                      </p>
                      <p className="mt-2 font-display text-4xl font-bold tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
                        {formatNaira(isPartBefore ? confirmingNow : total)}
                      </p>
                      {isPartBefore && (
                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-emerald-200/70 pt-3 text-xs tabular-nums">
                          <div>
                            <p className="text-[#64748B]">Already paid</p>
                            <p className="font-semibold text-emerald-700">
                              {formatNaira(alreadyPaid)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#64748B]">Order total</p>
                            <p className="font-semibold text-[#0D1A3D]">
                              {formatNaira(total)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Customer & Order Snapshot */}
                    <div className="flex items-center gap-3 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3">
                      <OrderThumbStack items={confirmPaidOrder.items} size="sm" />
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-display font-semibold text-[#0D1A3D]">
                          {id} · {confirmPaidOrder.customer?.name || confirmPaidOrder.customerName || "Customer"}
                        </p>
                        <p className="mt-0.5 truncate text-[#64748B]">
                          {confirmPaidOrder.transferReference
                            ? `Ref: ${confirmPaidOrder.transferReference}`
                            : confirmPaidOrder.customer?.phone || "Bank Transfer"}
                        </p>
                      </div>
                    </div>

                    {/* Optional Internal Note */}
                    <div>
                      <label
                        htmlFor="confirm-paid-note"
                        className="block text-xs font-semibold text-[#0D1A3D]"
                      >
                        Internal comment <span className="font-normal text-[#64748B]">(optional)</span>
                      </label>
                      <input
                        id="confirm-paid-note"
                        type="text"
                        value={confirmComment}
                        onChange={(e) => setConfirmComment(e.target.value)}
                        placeholder="e.g. Confirmed MoniePoint alert at 2:14 PM"
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                    </div>

                    {normalizeOrderStatus(confirmPaidOrder.status) === "Order Placed" && (
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
                        <input
                          type="checkbox"
                          checked={confirmMoveOrder}
                          onChange={(e) => setConfirmMoveOrder(e.target.checked)}
                          className="size-4 rounded border-[#CBD5E1] accent-[#0D1A3D]"
                        />
                        <span>
                          Move order to <strong>Confirmed</strong> (ready to pack)
                        </span>
                      </label>
                    )}

                    <div className="flex items-center gap-2.5 pt-1">
                      <Button
                        type="button"
                        variant="outlineWhite"
                        shape="pill"
                        disabled={isBusy}
                        onClick={() => setConfirmPaidOrder(null)}
                        className="h-11 flex-1 text-xs font-semibold normal-case tracking-normal"
                      >
                        Cancel
                      </Button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handlePaymentUpdate(confirmPaidOrder, "Paid", {
                            comment: confirmComment,
                            confirmOrder: confirmMoveOrder,
                            closeConfirmModal: true,
                            successMessage: `${id} confirmed as Fully Paid (${formatNaira(total)})`,
                          })
                        }
                        className="inline-flex h-11 flex-[1.5] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>{isBusy ? "Confirming..." : "Yes, Mark Fully Paid"}</span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Transfer Review, Receipt, Part Payment & Internal Notes Modal */}
      <DialogPrimitive.Root
        open={Boolean(activeOrder)}
        onOpenChange={(open) => {
          if (!open) setActiveOrder(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[93dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[min(94vw,660px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {activeOrder && (() => {
              const id = getOrderId(activeOrder);
              const status = getPaymentStatus(activeOrder);
              const total = getAmount(activeOrder);
              const paid = getAmountPaid(activeOrder);
              const balance = getBalanceDue(activeOrder);
              const pctPaid = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
              const isBusy = busyId === id;
              const reference = activeOrder.transferReference || activeOrder.reference || "";
              const notes = getOrderNotes(activeOrder);
              const draftPartNum = Number(stripDigits(partAmountInput)) || 0;
              const draftBalance = Math.max(0, total - draftPartNum);

              return (
                <>
                  {/* Modal Header */}
                  <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                    <div className="flex items-start justify-between gap-4 pr-8">
                      <div className="flex items-center gap-3">
                        <OrderThumbStack items={activeOrder.items} size="sm" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                              {id}
                            </DialogPrimitive.Title>
                            <PaymentBadge status={status} />
                          </div>
                          <DialogPrimitive.Description className="mt-0.5 text-xs text-white/70">
                            {activeOrder.customer?.name || activeOrder.customerName || "Customer"} ·{" "}
                            {formatDate(activeOrder.createdAt || activeOrder.date, true)}
                          </DialogPrimitive.Description>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right tabular-nums">
                        <p className="font-display text-xl font-bold text-[#EAD08B]">
                          {formatNaira(total)}
                        </p>
                        {status === "Part Payment" && (
                          <p className="text-[11px] font-medium text-indigo-200">
                            Due: {formatNaira(balance)}
                          </p>
                        )}
                      </div>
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
                    {/* Payment Progress Bar (visible when paid or part paid) */}
                    {paid > 0 && (
                      <div className="rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3.5 tabular-nums">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0D1A3D]">
                            Paid {formatNaira(paid)} of {formatNaira(total)} ({pctPaid}%)
                          </span>
                          <span
                            className={`font-semibold ${
                              balance > 0 ? "text-indigo-700" : "text-emerald-700"
                            }`}
                          >
                            {balance > 0 ? `Balance ${formatNaira(balance)}` : "Settled in full"}
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E3EAF4]">
                          <div
                            className={`h-full rounded-full transition-all ${
                              balance > 0 ? "bg-indigo-600" : "bg-emerald-500"
                            }`}
                            style={{ width: `${pctPaid}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Quick Status Difference Hint */}
                    <div className="grid gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3.5 text-[11.5px] sm:grid-cols-2">
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sky-600" />
                        <p className="text-[#475569]">
                          <strong className="text-[#0D1A3D]">Verify</strong> confirms the transfer reference / receipt looks valid before final bank settlement.
                        </p>
                      </div>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <p className="text-[#475569]">
                          <strong className="text-[#0D1A3D]">Fully Paid</strong> confirms all funds have cleared into your account.
                        </p>
                      </div>
                    </div>

                    {/* Details Grid */}
                    <dl className="grid gap-3 rounded-xl border border-[#E5EBF3] bg-white p-4 text-xs sm:grid-cols-2">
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
                        <dt className="text-[#64748B]">Order Fulfillment</dt>
                        <dd className="mt-1">
                          <StatusBadge status={normalizeOrderStatus(activeOrder.status)} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B]">Full Order</dt>
                        <dd className="mt-1">
                          <Link
                            href={`/admin/orders/${encodeURIComponent(id)}`}
                            className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                          >
                            <span>Open order details</span>
                            <ExternalLink className="size-3" />
                          </Link>
                        </dd>
                      </div>
                    </dl>

                    {/* Receipt Preview */}
                    <div className="space-y-2">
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
                            <span>Open full file</span>
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>

                      {!activeOrder.receipt?.publicId ? (
                        <div className="rounded-xl border border-dashed border-[#DCE3EE] bg-[#F8FAFC] px-4 py-5 text-center text-xs text-[#64748B]">
                          No receipt file uploaded. Confirm using your MoniePoint alert / statement.
                        </div>
                      ) : loadingReceipt ? (
                        <div className="h-44 animate-pulse rounded-xl bg-[#F4F6FA]" />
                      ) : receiptUrl ? (
                        activeIsPdf ? (
                          <div className="flex items-center justify-between rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4">
                            <div className="flex items-center gap-3 text-xs">
                              <FileText className="size-8 text-indigo-600" />
                              <div>
                                <p className="font-semibold text-[#0D1A3D]">
                                  {activeOrder.receipt.originalName || "Payment receipt (PDF)"}
                                </p>
                                <p className="text-[#64748B]">Private signed PDF</p>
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
                              className="max-h-64 w-full object-contain"
                            />
                          </div>
                        )
                      ) : (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                          Could not load signed receipt URL. Verify Cloudinary credentials.
                        </div>
                      )}
                    </div>

                    {/* Part Payment Panel (Inside Review) */}
                    {status !== "Paid" && (
                      <div className="overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/40">
                        <button
                          type="button"
                          onClick={() => setPartPanelOpen((prev) => !prev)}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-indigo-900 hover:bg-indigo-50"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Wallet className="size-4 text-indigo-600" aria-hidden="true" />
                            <span>Record Part Payment</span>
                          </span>
                          <span className="text-[11px] font-semibold text-indigo-700">
                            {partPanelOpen ? "Hide" : "Enter partial amount"}
                          </span>
                        </button>

                        {partPanelOpen && (
                          <div className="space-y-3 border-t border-indigo-200/70 bg-white p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor="part-payment-input"
                                className="text-xs font-semibold text-[#0D1A3D]"
                              >
                                Amount Received So Far
                              </label>
                              <div className="flex items-center gap-1.5">
                                {[30, 50, 70].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() =>
                                      setPartAmountInput(String(Math.round((total * pct) / 100)))
                                    }
                                    className="cursor-pointer rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-100"
                                  >
                                    {pct}%
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="relative">
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5B6C84]"
                              >
                                ₦
                              </span>
                              <input
                                id="part-payment-input"
                                type="text"
                                inputMode="numeric"
                                value={formatWithCommas(partAmountInput)}
                                onChange={(e) => setPartAmountInput(stripDigits(e.target.value))}
                                placeholder="e.g. 100,000"
                                className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-8 pr-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                              <span className="text-[#64748B]">
                                Remaining balance:{" "}
                                <strong className="text-indigo-800">
                                  {formatNaira(draftBalance)}
                                </strong>
                              </span>
                              <button
                                type="button"
                                disabled={isBusy || draftPartNum <= 0}
                                onClick={() =>
                                  void handlePaymentUpdate(activeOrder, "Part Payment", {
                                    amountPaid: draftPartNum,
                                    comment: commentInput,
                                    confirmOrder: alsoConfirmOrder,
                                    closeReviewModal: true,
                                  })
                                }
                                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Wallet className="size-3.5" aria-hidden="true" />
                                <span>
                                  {draftPartNum >= total
                                    ? "Save as Fully Paid"
                                    : "Save Part Payment"}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Internal Comments Thread */}
                    <div className="space-y-2.5">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]">
                        <MessageSquareText className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                        <span>Internal Payment Comments ({notes.length})</span>
                      </h3>

                      {notes.length > 0 && (
                        <ul className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-amber-200/70 bg-amber-50/25 p-3">
                          {notes
                            .slice()
                            .reverse()
                            .map((n, idx) => (
                              <li
                                key={`${n.createdAt || idx}-${idx}`}
                                className="rounded-lg border border-amber-200/75 bg-amber-50/60 px-3 py-2 text-xs"
                              >
                                <p className="leading-relaxed text-[#5C4308]">{n.text}</p>
                                <p className="mt-1 text-[10.5px] font-medium text-[#9A7A2E]/85">
                                  {n.authorName || "Admin"}
                                  {n.createdAt ? ` · ${formatRelativeTime(n.createdAt) || formatDate(n.createdAt)}` : ""}
                                </p>
                              </li>
                            ))}
                        </ul>
                      )}

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && commentInput.trim()) {
                              e.preventDefault();
                              void handlePaymentUpdate(activeOrder, null, {
                                comment: commentInput,
                                successMessage: "Internal comment added",
                              }).then((ok) => {
                                if (ok) setCommentInput("");
                              });
                            }
                          }}
                          placeholder="Add internal comment (e.g. Called buyer about balance)…"
                          className="h-10 min-w-0 flex-1 rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <button
                          type="button"
                          disabled={isBusy || !commentInput.trim()}
                          onClick={() =>
                            void handlePaymentUpdate(activeOrder, null, {
                              comment: commentInput,
                              successMessage: "Internal comment added",
                            }).then((ok) => {
                              if (ok) setCommentInput("");
                            })
                          }
                          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-3.5 text-xs font-semibold text-white hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Send className="size-3.5" aria-hidden="true" />
                          <span>Post</span>
                        </button>
                      </div>
                    </div>

                    {/* Auto-confirm checkbox */}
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

                  {/* Modal Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handlePaymentUpdate(activeOrder, "Rejected", {
                            comment: commentInput,
                            closeReviewModal: true,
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
                          void handlePaymentUpdate(activeOrder, "Refunded", {
                            comment: commentInput,
                            closeReviewModal: true,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#475569] hover:bg-slate-100 disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>Refunded</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {status !== "Verified" && status !== "Paid" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePaymentUpdate(activeOrder, "Verified", {
                              comment: commentInput,
                              confirmOrder: alsoConfirmOrder,
                              closeReviewModal: true,
                            })
                          }
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-sky-600 px-4 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                        >
                          <BadgeCheck className="size-3.5" aria-hidden="true" />
                          <span>Verify</span>
                        </button>
                      )}
                      {status !== "Paid" && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = activeOrder;
                            setActiveOrder(null);
                            openConfirmPaidModal(target);
                          }}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          <span>Mark Fully Paid</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Standalone Custom Payments & Deposits Section */}
      {customPayments.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <Wallet className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Custom Payments & Deposits ({customPayments.length})
                </h2>
                <p className="text-[11.5px] text-[#64748B]">
                  Unattached deposits count toward revenue once Paid; attaching to an order moves them into that order (no double counting).
                </p>
              </div>
            </div>
          </div>

          <ul className="divide-y divide-[#EDF1F7]">
            {customPayments.map((cp) => {
              const pid = cp.id || cp.paymentRef;
              const isAttached = Boolean(cp.orderRef);
              const isBusy = busyId === pid;
              return (
                <li
                  key={pid}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#F7FAFE] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0D1A3D]">
                        {cp.paymentRef}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-indigo-700 ring-1 ring-inset ring-indigo-200">
                        {String(cp.type || "custom").replaceAll("_", " ")}
                      </span>
                      {isAttached ? (
                        <Link
                          href={`/admin/orders/${encodeURIComponent(cp.orderRef)}`}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:underline"
                        >
                          <Link2 className="size-2.5" />
                          <span>Linked: {cp.orderRef}</span>
                        </Link>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                          Unattached
                        </span>
                      )}
                      <PaymentBadge status={cp.status} />
                    </div>
                    <p className="text-xs font-semibold text-[#0D1A3D]">
                      {cp.title} · <span className="font-normal text-[#475569]">{cp.customer?.name}</span>
                      {cp.customer?.phone ? <span className="font-normal text-[#64748B]"> ({cp.customer.phone})</span> : ""}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {cp.paymentMethod}
                      {cp.transferReference ? ` · Ref ${cp.transferReference}` : ""}
                      {cp.createdAt ? ` · ${formatDate(cp.createdAt)} (${formatRelativeTime(cp.createdAt)})` : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    <p className="mr-2 font-display text-base font-bold text-[#0D1A3D] tabular-nums">
                      {formatNaira(cp.amount)}
                    </p>
                    {cp.status !== "Paid" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCustomPaymentStatus(cp, "Paid")}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check className="size-3" />
                        <span>Mark Paid</span>
                      </button>
                    )}
                    {!isAttached && (
                      <button
                        type="button"
                        onClick={() => void openAttachModal(cp)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                      >
                        <Link2 className="size-3" />
                        <span>Attach to Order</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Attach Standalone Payment to Order Modal */}
      <DialogPrimitive.Root
        open={Boolean(attachTarget)}
        onOpenChange={(open) => {
          if (!open && !attaching) setAttachTarget(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[min(94vw,480px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {attachTarget && (
              <>
                <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                  <button
                    type="button"
                    disabled={attaching}
                    onClick={() => setAttachTarget(null)}
                    aria-label="Close attach modal"
                    className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
                  >
                    <X className="size-4" />
                  </button>
                  <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                    Attach {attachTarget.paymentRef} to Order
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-0.5 text-xs text-white/70">
                    Applying {formatNaira(attachTarget.amount)} automatically marks the order as Part Payment or Fully Paid.
                  </DialogPrimitive.Description>
                </div>

                <div className="space-y-4 p-6">
                  {attachLoadingOrders ? (
                    <div className="h-24 animate-pulse rounded-xl bg-[#F4F6FA]" />
                  ) : attachOrderOptions.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#DCE3EE] bg-[#F8FAFC] p-5 text-center text-xs text-[#64748B]">
                      No unpaid orders available to attach right now.
                    </p>
                  ) : (
                    <ul className="max-h-60 space-y-2 overflow-y-auto">
                      {attachOrderOptions.map((o) => {
                        const oid = getOrderId(o);
                        const active = attachSelectedRef === oid;
                        const balance = getBalanceDue(o);
                        const after = Math.max(0, balance - (Number(attachTarget.amount) || 0));
                        return (
                          <li key={oid}>
                            <button
                              type="button"
                              onClick={() => setAttachSelectedRef(oid)}
                              className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                                active
                                  ? "border-[#0D1A3D] bg-[#F4F7FC] ring-1 ring-[#0D1A3D]"
                                  : "border-[#E3EAF4] bg-white hover:border-[#9EB0C8]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <OrderThumbStack items={o.items} size="sm" />
                                <div className="min-w-0">
                                  <p className="font-mono text-xs font-semibold text-[#0D1A3D]">
                                    {oid}
                                  </p>
                                  <p className="truncate text-[11px] text-[#64748B]">
                                    {o.customer?.name || "Customer"} · Due {formatNaira(balance)}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0 text-right text-[11px] tabular-nums">
                                <p className="font-semibold text-indigo-700">
                                  {after === 0 ? "Fully Paid" : "Part Payment"}
                                </p>
                                <p className="text-[#64748B]">
                                  {after === 0 ? "₦0 due" : `${formatNaira(after)} left`}
                                </p>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <Button
                      type="button"
                      variant="outlineWhite"
                      shape="pill"
                      disabled={attaching}
                      onClick={() => setAttachTarget(null)}
                      className="h-10 px-5 text-xs font-semibold normal-case tracking-normal"
                    >
                      Cancel
                    </Button>
                    <button
                      type="button"
                      disabled={attaching || !attachSelectedRef}
                      onClick={() => void confirmAttachPayment()}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-50"
                    >
                      <Link2 className="size-3.5" />
                      <span>{attaching ? "Attaching..." : "Attach Payment"}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Admin Notes Modal */}
      <DialogPrimitive.Root
        open={Boolean(notesModalOrder)}
        onOpenChange={(open) => {
          if (!open) setNotesModalOrder(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[85vh] sm:w-[min(94vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {notesModalOrder && (() => {
              const id = getOrderId(notesModalOrder);
              const customerName = notesModalOrder.customer?.name || notesModalOrder.customerName || "Customer";
              const notes = getOrderNotes(notesModalOrder);

              return (
                <>
                  <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                    <button
                      type="button"
                      onClick={() => setNotesModalOrder(null)}
                      aria-label="Close admin notes"
                      className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
                    >
                      <X className="size-4" />
                    </button>
                    <div className="flex items-center gap-3 pr-8">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EAD08B]/20 text-[#EAD08B] ring-1 ring-inset ring-[#EAD08B]/30">
                        <MessageSquareText className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                          Admin Notes
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-white/70">
                          {id} · {customerName}
                        </DialogPrimitive.Description>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 p-5 sm:p-6">
                    {notes.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#64748B]">
                        No admin notes recorded for this payment yet.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {notes.map((note, idx) => (
                          <li
                            key={note._id || note.id || `${idx}-${note.createdAt || ""}`}
                            className="rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3.5"
                          >
                            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#0D1A3D]">
                              {note.text || "-"}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                              <span className="font-medium text-[#475569]">
                                {note.authorName || "Admin"}
                              </span>
                              {note.createdAt && (
                                <span className="tabular-nums">
                                  {formatDate(note.createdAt)}
                                  {formatRelativeTime(note.createdAt)
                                    ? ` · ${formatRelativeTime(note.createdAt)}`
                                    : ""}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex items-center justify-between gap-2.5 border-t border-[#EEF2F7] pt-4">
                      <Link
                        href={`/admin/payments/${encodeURIComponent(id)}`}
                        onClick={() => setNotesModalOrder(null)}
                        className="inline-flex h-9 items-center gap-1.5 text-xs font-semibold text-[#0D1A3D] underline-offset-4 hover:text-[#1E3A8A] hover:underline"
                      >
                        <span>Open payment details</span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setNotesModalOrder(null)}
                        className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* + Record Payment Modal */}
      <RecordPaymentModal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        onSaved={() => void fetchPayments({ silent: true })}
      />
    </div>
  );
}
