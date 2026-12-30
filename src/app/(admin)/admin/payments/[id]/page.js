"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  Landmark,
  Mail,
  MessageSquareText,
  MoreHorizontal,
  Package,
  Paperclip,
  Pencil,
  Phone,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Truck,
  UploadCloud,
  User as UserIcon,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import {
  UPLOAD_LIMITS_MB,
  isAbortError,
  uploadReceiptToCloudinary,
} from "@/lib/upload-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import {
  formatNaira,
  formatRelativeTime,
  normalizeWhatsAppDigits,
} from "@/lib/format";
import {
  STORE_INFO,
  getOrderStatusLabel,
  normalizeOrderStatus,
} from "@/lib/constants";
import {
  downloadOrderDeliveryPdf,
  downloadOrderInvoicePdf,
} from "@/lib/receipt-pdf";
import { OrderSourceBadge } from "@/components/shared/OrderSourceBadge";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { ProcessRefundModal } from "@/components/admin/ProcessRefundModal";

const OrderDocumentModal = dynamic(
  () =>
    import("@/components/admin/OrderDocumentModal").then(
      (m) => m.OrderDocumentModal
    ),
  { ssr: false }
);
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

const PAYMENT_METHODS = ["Bank Transfer", "POS", "Cash", "Deposit"];

const ACTIVITY_META = {
  created: { icon: Package, badge: "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]" },
  payment: { icon: CheckCircle2, badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  receipt: { icon: Paperclip, badge: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  reference: { icon: Receipt, badge: "bg-slate-100 text-slate-700 ring-slate-200" },
  note: { icon: MessageSquareText, badge: "bg-[#F1F5FA] text-[#475569] ring-[#CBD5E1]" },
  status: { icon: RefreshCw, badge: "bg-sky-50 text-sky-700 ring-sky-200" },
};

const BUYER_ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Distributor Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
  admin: "Admin",
  guest: "Guest Buyer",
};

const PAYMENT_STYLE = {
  paid: {
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  verified: {
    pill: "bg-sky-50 text-sky-800 ring-sky-200/80",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
  },
  "part payment": {
    pill: "bg-indigo-50 text-indigo-800 ring-indigo-200/80",
    dot: "bg-indigo-500",
    bar: "bg-indigo-600",
  },
  "awaiting verification": {
    pill: "bg-slate-100 text-slate-700 ring-slate-200",
    dot: "bg-amber-500",
    bar: "bg-amber-400",
  },
  rejected: {
    pill: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
  },
  cancelled: {
    pill: "bg-slate-100 text-slate-600 ring-slate-200/90",
    dot: "bg-slate-400",
    bar: "bg-slate-300",
  },
  "refund pending": {
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  "partially refunded": {
    pill: "bg-orange-50 text-orange-800 ring-orange-200",
    dot: "bg-orange-500",
    bar: "bg-orange-500",
  },
  refunded: {
    pill: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
  },
};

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

function formatDateTime(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  const date = d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date} · ${time}`;
}

function toWhatsAppHref(phone = "") {
  const intl = normalizeWhatsAppDigits(phone);
  return intl ? `https://wa.me/${intl}` : "";
}

function normalizePaymentOrder(o) {
  if (!o) return null;
  const total = Number(o.total) || 0;
  const subtotal = Number(o.subtotal) || 0;
  const discount = Number(o.discount) || 0;
  const hasFee =
    o.deliveryFee !== undefined &&
    o.deliveryFee !== null &&
    Number.isFinite(Number(o.deliveryFee));
  const deliveryFee = hasFee
    ? Math.max(0, Number(o.deliveryFee))
    : Math.max(0, total - Math.max(0, subtotal - discount));
  const paymentStatus = o.paymentStatus || "Awaiting Verification";
  const amountPaid =
    paymentStatus === "Paid"
      ? total
      : Math.max(0, Number(o.amountPaid) || 0);
  const balanceDue =
    paymentStatus === "Paid"
      ? 0
      : o.balanceDue !== null && o.balanceDue !== undefined
        ? Math.max(0, Number(o.balanceDue))
        : Math.max(0, total - amountPaid);

  const items = (o.items || []).map((item) => {
    const qty = Number(item.quantity || item.qty) || 1;
    const unitType = ["piece", "bundle", "bale"].includes(item.unitType)
      ? item.unitType
      : "bundle";
    const baleSizeLabel =
      unitType === "bale" ? String(item.baleSizeLabel || "").trim() : "";
    const bundleSize =
      unitType === "piece" || unitType === "bale"
        ? 1
        : Number(item.bundleSize) || 10;
    const unitPrice = Number(item.unitPrice) || 0;
    return {
      productId: item.productId || "",
      slug: item.slug || "",
      name: item.name || "Product",
      sku: item.sku || "",
      image: item.image || "",
      unitType,
      baleSizeLabel,
      bundleSize,
      qty,
      totalPieces:
        unitType === "bale" ? 0 : Number(item.totalPieces) || qty * bundleSize,
      unitPrice,
      lineTotal: Number(item.lineTotal) || qty * unitPrice,
    };
  });

  const paymentNotes = Array.isArray(o.paymentNotes)
    ? o.paymentNotes
    : o.adminNote
      ? [{ text: o.adminNote, authorName: "Admin", createdAt: o.updatedAt || o.createdAt }]
      : [];

  return {
    id: o.orderRef || o.id || String(o._id || ""),
    rawId: o._id || o.id || o.orderRef,
    userId: o.user || null,
    source: o.source || "web",
    customer: {
      name: o.customer?.name || o.customerName || "Customer",
      email: o.customer?.email || o.customerEmail || "",
      phone: o.customer?.phone || o.customerPhone || "",
      businessName: o.customer?.businessName || "",
    },
    customerType: o.buyerRole || o.customerType || "guest",
    deliveryMethod: o.deliveryMethod || "dispatch",
    shippingAddress: {
      street: o.shippingAddress?.street || "",
      city: o.shippingAddress?.city || "",
      state: o.shippingAddress?.state || "",
      preferredPark: o.shippingAddress?.preferredPark || "",
      notes: o.shippingAddress?.notes || "",
    },
    paymentMethod: o.paymentMethod || "Bank Transfer",
    paymentStatus,
    transferReference: o.transferReference || o.reference || "",
    amountPaid,
    balanceDue,
    paidAt: o.paidAt || null,
    payments: Array.isArray(o.payments) ? o.payments : [],
    refund: o.refund || null,
    cancelReason: o.cancelReason || "",
    status: normalizeOrderStatus(o.status),
    createdAt: o.createdAt || o.date || null,
    updatedAt: o.updatedAt || null,
    subtotal: subtotal || items.reduce((s, i) => s + i.lineTotal, 0) || total,
    deliveryFee,
    discount,
    total,
    totalBundles: Number(o.totalBundles) || items.reduce((s, i) => s + i.qty, 0),
    totalPieces:
      o.totalPieces !== undefined && o.totalPieces !== null
        ? Number(o.totalPieces)
        : items.reduce((s, i) => s + i.totalPieces, 0),
    receipt: o.receipt || null,
    paymentNotes,
    activities: Array.isArray(o.activities) ? o.activities : [],
    items,
  };
}

function buildPaymentSummaryMessage(order) {
  if (!order) return "";
  return [
    `*Humaiddan Stores - Payment Update (${order.id})*`,
    `Customer: ${order.customer.name}`,
    `Order Status: ${getOrderStatusLabel(order.status)}`,
    `Payment Status: ${order.paymentStatus}${order.transferReference ? ` (Ref: ${order.transferReference})` : ""}`,
    ``,
    `Order Total: ${formatNaira(order.total)}`,
    order.paymentStatus === "Paid"
      ? `Paid in Full: ${formatNaira(order.total)}`
      : order.amountPaid > 0
        ? `Amount Paid: ${formatNaira(order.amountPaid)}\n*Balance Due: ${formatNaira(order.balanceDue)}*`
        : `Account: ${STORE_INFO.bankAccount.bankName} · ${STORE_INFO.bankAccount.accountNumber} (${STORE_INFO.bankAccount.accountName})`,
    ``,
    `Thank you for shopping with Humaiddan Stores!`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export default function AdminPaymentDetailPage() {
  const { id } = useParams();
  const { orders } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const currentUser = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [order, setOrder] = useState(
    liveApi ? null : normalizePaymentOrder(orders.find((o) => o.id === id) || null)
  );
  const [loading, setLoading] = useState(liveApi);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);

  const [receiptUrl, setReceiptUrl] = useState("");
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const receiptFileRef = useRef(null);
  const receiptAbortRef = useRef(null);

  const [editingRef, setEditingRef] = useState(false);
  const [refInput, setRefInput] = useState("");
  const [partOpen, setPartOpen] = useState(false);
  const [partInput, setPartInput] = useState("");
  const [commentInput, setCommentInput] = useState("");
  const [ledgerTab, setLedgerTab] = useState("verification");
  const [alsoConfirmOrder, setAlsoConfirmOrder] = useState(true);

  const [confirmPaidOpen, setConfirmPaidOpen] = useState(false);
  const [confirmComment, setConfirmComment] = useState("");
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docModalMode, setDocModalMode] = useState("print");
  const [downloadingPdf, setDownloadingPdf] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const fetchOrder = useCallback(async () => {
    if (!liveApi || !id) return;
    setLoading(true);
    setLoadError("");
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Session expired. Please sign in again.");
      const res = await adminApi.getOrderById(String(id), token);
      const data = normalizePaymentOrder(res?.data || null);
      if (!data) throw new Error("Payment record not found.");
      setOrder(data);
    } catch (err) {
      setLoadError(err?.message || "Could not load payment record.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, id, getValidAccessToken]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  // Fetch signed receipt URL whenever order receipt changes
  const receiptPublicId = order?.receipt?.publicId || "";
  const receiptResourceType = order?.receipt?.resourceType || "image";
  const receiptFormat = order?.receipt?.format || "";
  useEffect(() => {
    if (!liveApi || !order?.id || !receiptPublicId) {
      setReceiptUrl("");
      return;
    }
    let active = true;
    setLoadingReceipt(true);
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token || !active) return;
        const res = await adminApi.getReceiptUrl(
          {
            publicId: receiptPublicId,
            resourceType: receiptResourceType,
            format: receiptFormat,
          },
          token
        );
        if (active) setReceiptUrl(res?.url || res?.data?.url || "");
      } catch {
        if (active) setReceiptUrl("");
      } finally {
        if (active) setLoadingReceipt(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    liveApi,
    order?.id,
    receiptPublicId,
    receiptResourceType,
    receiptFormat,
    getValidAccessToken,
  ]);

  async function patchPayment(patch, successMessage) {
    if (!order) return false;
    setBusy(true);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        if (!token) throw new Error("Session expired.");
        const res = await adminApi.updateOrder(order.id, patch, token);
        const updated = normalizePaymentOrder(res?.data || { ...order, ...patch });
        setOrder(updated);
      } else {
        const nowIso = new Date().toISOString();
        setOrder((prev) => {
          if (!prev) return prev;
          const next = { ...prev, ...patch };
          if (patch.paymentStatus === "Paid") {
            next.amountPaid = prev.total;
            next.balanceDue = 0;
            next.paidAt = nowIso;
          } else if (patch.paymentStatus === "Part Payment") {
            const amt = Math.max(0, Number(patch.amountPaid) || 0);
            next.amountPaid = Math.min(prev.total, amt);
            next.balanceDue = Math.max(0, prev.total - amt);
            if (amt >= prev.total) next.paymentStatus = "Paid";
          }
          if (patch.comment) {
            next.paymentNotes = [
              ...(prev.paymentNotes || []),
              {
                text: patch.comment,
                authorName: currentUser?.name || "Admin",
                createdAt: nowIso,
              },
            ];
          }
          return next;
        });
      }
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err?.message || "Could not update payment.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleReceiptFileSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !order) return;
    const okType =
      file.type === "application/pdf" || String(file.type || "").startsWith("image/");
    if (!okType) {
      toast.error("Receipts must be a PDF or JPG/PNG/WebP image.");
      return;
    }
    if (file.size > UPLOAD_LIMITS_MB.receipt * 1024 * 1024) {
      toast.error(`Receipts must be ${UPLOAD_LIMITS_MB.receipt} MB or smaller.`);
      return;
    }
    if (!liveApi) {
      toast.info("Connect live API to upload receipts.");
      return;
    }
    receiptAbortRef.current?.abort();
    const controller = new AbortController();
    receiptAbortRef.current = controller;
    setUploadingReceipt(true);
    setUploadPct(0);
    try {
      const token = await getValidAccessToken();
      const uploaded = await uploadReceiptToCloudinary(file, token, {
        signal: controller.signal,
        onProgress: (pct) => setUploadPct(pct),
      });
      await patchPayment(
        {
          receipt: {
            publicId: uploaded.publicId,
            resourceType: uploaded.resourceType || "image",
            format: uploaded.format || "",
            originalName: uploaded.originalName || file.name,
          },
        },
        "Payment receipt uploaded"
      );
    } catch (err) {
      if (!isAbortError(err)) toast.error(err?.message || "Receipt upload failed.");
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function copyText(text, key, msg) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(msg || "Copied!");
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      toast.error("Could not copy.");
    }
  }

  async function handleDownloadInvoice() {
    if (!order) return;
    setDownloadingPdf("invoice");
    try {
      await downloadOrderInvoicePdf(order);
      toast.success(`Invoice downloaded for ${order.id}`);
    } catch (err) {
      toast.error(err?.message || "Could not generate invoice PDF.");
    } finally {
      setDownloadingPdf("");
    }
  }

  async function handleDownloadDeliverySlip() {
    if (!order) return;
    setDownloadingPdf("delivery");
    try {
      await downloadOrderDeliveryPdf(order);
      toast.success(`Delivery slip downloaded for ${order.id}`);
    } catch (err) {
      toast.error(err?.message || "Could not generate delivery slip PDF.");
    } finally {
      setDownloadingPdf("");
    }
  }

  const paidPercent = useMemo(() => {
    if (!order || order.total <= 0) return 0;
    if (order.paymentStatus === "Paid") return 100;
    return Math.min(100, Math.round((order.amountPaid / order.total) * 100));
  }, [order]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-32 animate-pulse rounded bg-[#E9EEF5]" />
        <div className="h-24 animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-6 lg:grid-cols-[1.42fr_0.98fr]">
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  if (loadError || !order) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAF4] bg-white px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
          <AlertTriangle className="size-5" />
        </span>
        <p className="mt-3 font-display text-base font-semibold text-[#0D1A3D]">
          {loadError || "Payment not found"}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link
            href="/admin/payments"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Payments</span>
          </Link>
          <button
            type="button"
            onClick={() => void fetchOrder()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857]"
          >
            <RefreshCw className="size-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const payStyle =
    PAYMENT_STYLE[String(order.paymentStatus || "").toLowerCase()] ||
    PAYMENT_STYLE["awaiting verification"];
  const waHref = toWhatsAppHref(order.customer.phone);
  const roleLabel = BUYER_ROLE_LABELS[order.customerType] || "Buyer";
  const isPdf =
    order.receipt?.resourceType === "raw" ||
    String(order.receipt?.format || "").toLowerCase() === "pdf" ||
    /\.pdf(\?|$)/i.test(receiptUrl);
  const draftPartNum = Number(stripDigits(partInput)) || 0;
  const draftBalance = Math.max(0, order.total - draftPartNum);
  const isPaid = order.paymentStatus === "Paid";

  return (
    <div className="space-y-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pb-10">
      {/* Distinct Payment Verification Header (Stripe / Paystack Ledger Style) */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <Link
              href="/admin/payments"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526379] transition-colors hover:text-[#0D1A3D]"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Payments</span>
            </Link>

            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/90 sm:size-11">
                <Wallet className="size-5" strokeWidth={1.85} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-bold tracking-[-0.025em] text-[#0D1A3D] sm:text-2xl">
                    Payment Record
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset ${payStyle.pill}`}
                  >
                    <span className={`size-1.5 rounded-full ${payStyle.dot}`} />
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                  <Link
                    href={`/admin/orders/${encodeURIComponent(order.id)}`}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-[#0D1A3D] underline decoration-[#CBD5E1] underline-offset-2 hover:text-emerald-700"
                  >
                    <span>#{order.id}</span>
                    <ExternalLink className="size-3" />
                  </Link>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  {order.userId ? (
                    <Link
                      href={`/admin/customers/${encodeURIComponent(String(order.userId))}`}
                      className="font-semibold text-[#334155] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#0D1A3D]"
                    >
                      {order.customer.name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[#334155]">{order.customer.name}</span>
                  )}
                  {order.customer.phone && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                      <span>{order.customer.phone}</span>
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`WhatsApp ${order.customer.name}`}
                          className="inline-flex size-7 touch-manipulation items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-700 hover:text-white active:scale-[0.95] sm:size-5"
                        >
                          <WhatsAppIcon className="size-2.5" />
                        </a>
                      )}
                    </span>
                  )}
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <span>{order.paymentMethod}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 print:hidden sm:w-auto sm:pt-6">
            {/* Share default on mobile; Print default on desktop */}
            <button
              type="button"
              onClick={() => {
                setDocModalMode("share");
                setDocModalOpen(true);
              }}
              className="inline-flex h-10 flex-1 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-3.5 text-xs font-semibold text-[#235E42] transition-colors active:scale-[0.98] active:bg-[#DCF0E4] sm:hidden"
            >
              <WhatsAppIcon className="size-3.5" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDocModalMode("print");
                setDocModalOpen(true);
              }}
              className="hidden h-9 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-[#F3F5F9] px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#E6ECF5] active:scale-[0.98] sm:inline-flex"
            >
              <Printer className="size-3.5" />
              <span>Print</span>
            </button>

            {!isPaid && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmComment("");
                  setConfirmPaidOpen(true);
                }}
                className="inline-flex h-10 w-full cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:opacity-50 sm:h-9 sm:w-auto"
              >
                <CheckCircle2 className="size-3.5" />
                <span>Mark Paid</span>
              </button>
            )}

            <DropdownMenuPrimitive.Root>
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  aria-label="More payment actions"
                  className="inline-flex size-10 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-xl border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] active:scale-[0.98] sm:size-9"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-[220px] rounded-xl border border-[#DCE3EE] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(13,26,61,0.22)] focus:outline-none"
                >
                  <DropdownMenuPrimitive.Item asChild>
                    <Link
                      href={`/admin/orders/${encodeURIComponent(order.id)}`}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA]"
                    >
                      <Package className="size-3.5 text-[#0D1A3D]" />
                      <span>Open Order Page</span>
                    </Link>
                  </DropdownMenuPrimitive.Item>
                  {order.userId && (
                    <DropdownMenuPrimitive.Item asChild>
                      <Link
                        href={`/admin/customers/${encodeURIComponent(String(order.userId))}`}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA]"
                      >
                        <UserIcon className="size-3.5 text-[#64748B]" />
                        <span>View Customer Profile</span>
                      </Link>
                    </DropdownMenuPrimitive.Item>
                  )}
                  <DropdownMenuPrimitive.Item
                    disabled={downloadingPdf === "invoice"}
                    onSelect={() => void handleDownloadInvoice()}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA] data-[disabled]:opacity-50"
                  >
                    <Download className="size-3.5 text-[#8E6514]" />
                    <span>
                      {downloadingPdf === "invoice" ? "Preparing..." : "Download Invoice (A5)"}
                    </span>
                  </DropdownMenuPrimitive.Item>
                  <DropdownMenuPrimitive.Item
                    disabled={downloadingPdf === "delivery"}
                    onSelect={() => void handleDownloadDeliverySlip()}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA] data-[disabled]:opacity-50"
                  >
                    <Truck className="size-3.5 text-sky-700" />
                    <span>
                      {downloadingPdf === "delivery" ? "Preparing..." : "Download Delivery Slip (A6)"}
                    </span>
                  </DropdownMenuPrimitive.Item>
                  <DropdownMenuPrimitive.Separator className="my-1 h-px bg-[#EEF2F7]" />
                  <DropdownMenuPrimitive.Item
                    onSelect={() => {
                      setDocModalMode("print");
                      setDocModalOpen(true);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA]"
                  >
                    <Printer className="size-3.5 text-[#4338CA]" />
                    <span>Print receipt / invoice (80mm / A5)</span>
                  </DropdownMenuPrimitive.Item>
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>
          </div>
        </div>

        {/* Dedicated 3-Column Financial Ledger Strip */}
        <div className="overflow-hidden rounded-2xl border border-[#DCE8E1] bg-white shadow-[0_1px_3px_rgba(15,81,50,0.04)]">
          <div className="grid grid-cols-3 divide-x divide-[#E8F0EC]">
            <div className="min-w-0 p-3 sm:px-6 sm:py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] sm:text-[10.5px] sm:tracking-[0.07em]">
                Order Total
              </p>
              <p className="mt-1 truncate font-display text-[13.5px] font-bold text-[#0D1A3D] tabular-nums sm:text-[1.45rem]">
                {formatNaira(order.total)}
              </p>
              <div className="mt-1 hidden sm:block">
                <OrderSourceBadge source={order.source} variant="inline" showWeb />
              </div>
            </div>

            <div className="min-w-0 p-3 sm:px-6 sm:py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] sm:text-[10.5px] sm:tracking-[0.07em]">
                Paid So Far
              </p>
              <p className="mt-1 truncate font-display text-[13.5px] font-bold text-emerald-700 tabular-nums sm:text-[1.45rem]">
                {formatNaira(order.amountPaid)}
              </p>
              <p className="mt-1 truncate text-[10.5px] font-medium text-emerald-700/80 tabular-nums sm:text-[11px]">
                {paidPercent}% collected
              </p>
            </div>

            <div className={`min-w-0 p-3 sm:px-6 sm:py-4 ${isPaid ? "bg-emerald-50/45" : "bg-[#F3F5F9]/60"}`}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] sm:text-[10.5px] sm:tracking-[0.07em]">
                {isPaid ? "Status" : "Balance Due"}
              </p>
              <p
                className={`mt-1 truncate font-display text-[13.5px] font-bold tabular-nums sm:text-[1.45rem] ${
                  isPaid ? "text-emerald-700" : "text-[#0D1A3D]"
                }`}
              >
                {isPaid ? "Settled" : formatNaira(order.balanceDue)}
              </p>
              <p className="mt-1 truncate text-[11px] font-medium text-[#64748B]">
                {isPaid
                  ? order.paidAt
                    ? formatDateTime(order.paidAt)
                    : "Paid in full"
                  : order.paymentStatus === "Part Payment"
                    ? "Part payment"
                    : "Awaiting transfer"}
              </p>
            </div>
          </div>

          <div className="h-1.5 w-full bg-[#EDF2EF]">
            <div
              className={`h-full transition-all duration-300 ${payStyle.bar}`}
              style={{ width: `${paidPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Top-Level Underline Navigation Tabs */}
      {(() => {
        const payEvents = [...(order.activities || [])]
          .filter((a) =>
            ["payment", "receipt", "reference", "note", "created"].includes(a.type)
          )
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        return (
          <>
            <nav aria-label="Payment sections" className="border-b border-[#E2E8F0] print:hidden">
              <div className="no-scrollbar -mb-px flex gap-5 overflow-x-auto sm:gap-6">
                {[
                  { id: "verification", label: "Verification" },
                  { id: "items", label: `Order Items (${order.items.length})` },
                  { id: "activity", label: `Activity (${payEvents.length})` },
                  { id: "notes", label: `Notes (${order.paymentNotes.length})` },
                ].map((tab) => {
                  const active = ledgerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLedgerTab(tab.id)}
                      className={`inline-flex h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center whitespace-nowrap border-b-2 text-[13px] font-semibold transition-colors sm:h-auto sm:pb-3 ${
                        active
                          ? "border-emerald-700 text-[#0D1A3D]"
                          : "border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0D1A3D]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </nav>

            {ledgerTab === "verification" && (
              <>
      {/* Split Inspection Workspace: Receipt Evidence (Left) | Verify & Settle (Right) */}
      <div className="grid gap-6 lg:grid-cols-[1.08fr_1fr]">
        {/* LEFT: RECEIPT EVIDENCE */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-[#DCE8E1] bg-white shadow-[0_1px_3px_rgba(15,81,50,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3EDE7] bg-[#F5F9F7] px-5 py-3.5">
            <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-emerald-950">
              <FileText className="size-4 text-emerald-700" />
              <span>Receipt Evidence</span>
            </h2>
            <div className="flex items-center gap-2 print:hidden">
              {receiptUrl && (
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <span>Full file</span>
                  <ExternalLink className="size-3" />
                </a>
              )}
              <button
                type="button"
                disabled={uploadingReceipt}
                onClick={() => receiptFileRef.current?.click()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-emerald-700"
              >
                <UploadCloud className="size-3.5 text-emerald-700" />
                <span>{order.receipt?.publicId ? "Replace" : "Upload Receipt"}</span>
              </button>
              <input
                ref={receiptFileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleReceiptFileSelected}
                className="hidden"
              />
            </div>
          </div>

          {uploadingReceipt && (
            <div className="px-5 pt-4">
              <UploadProgress
                progress={uploadPct}
                label={`Uploading receipt (max ${UPLOAD_LIMITS_MB.receipt} MB)...`}
                onCancel={() => receiptAbortRef.current?.abort()}
              />
            </div>
          )}

          <div className="flex flex-1 flex-col justify-center p-5">
            {!order.receipt?.publicId ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAFBFD] px-5 py-12 text-center text-xs text-[#64748B]">
                No receipt uploaded yet. Verify against your {STORE_INFO.bankAccount.bankName} alert or upload proof above.
              </div>
            ) : loadingReceipt ? (
              <div className="h-72 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ) : receiptUrl ? (
              isPdf ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-5">
                  <div className="flex items-center gap-3 text-xs">
                    <FileText className="size-9 text-emerald-700" />
                    <div>
                      <p className="font-semibold text-[#0D1A3D]">
                        {order.receipt.originalName || "Payment receipt (PDF)"}
                      </p>
                      <p className="text-[#64748B]">Private signed PDF document</p>
                    </div>
                  </div>
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <span>Open PDF</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                  <img
                    src={receiptUrl}
                    alt={`Receipt for ${order.id}`}
                    className="max-h-[430px] w-full object-contain"
                  />
                </div>
              )
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                Could not load signed receipt URL. Check Cloudinary settings.
              </div>
            )}
          </div>

          {/* Receiving Account Footer Strip (Clean Neutral Slate) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
            <div className="text-xs">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                <Landmark className="size-3" />
                Receiving Account:
              </span>{" "}
              <span className="font-bold text-[#0D1A3D] tabular-nums">
                {STORE_INFO.bankAccount.bankName} · {STORE_INFO.bankAccount.accountNumber}
              </span>{" "}
              <span className="text-[#64748B]">({STORE_INFO.bankAccount.accountName})</span>
            </div>
            <button
              type="button"
              onClick={() =>
                void copyText(
                  STORE_INFO.bankAccount.accountNumber,
                  "acct",
                  "Account number copied"
                )
              }
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline print:hidden"
            >
              {copiedKey === "acct" ? <Check className="size-3" /> : <Copy className="size-3" />}
              <span>{copiedKey === "acct" ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </section>

        {/* RIGHT: VERIFY & SETTLE */}
        <section className="overflow-hidden rounded-2xl border border-[#DCE8E1] bg-white shadow-[0_1px_3px_rgba(15,81,50,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3EDE7] bg-[#F5F9F7] px-5 py-3.5">
            <div>
              <h2 className="font-display text-sm font-semibold text-emerald-950">
                Verify &amp; Settle
              </h2>
              <p className="text-[11px] text-[#526379]">
                Order Status: <strong className="text-[#0D1A3D]">{getOrderStatusLabel(order.status)}</strong> · {roleLabel}
              </p>
            </div>
            <div className="w-[140px] print:hidden">
              <Select
                value={order.paymentMethod}
                onValueChange={(m) =>
                  void patchPayment({ paymentMethod: m }, `Method set to ${m}`)
                }
                size="xs"
                popoverWidth="auto"
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              />
            </div>
          </div>

          <div className="space-y-4 p-5">
            {/* Transfer Reference */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
                  Transfer Reference
                </p>
                {editingRef ? (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={refInput}
                      onChange={(e) => setRefInput(e.target.value)}
                      placeholder="e.g. MP-20261226-9941"
                      className="h-9 min-w-[160px] flex-1 rounded-lg border border-[#DCE3EE] bg-white px-3 font-mono text-base text-[#0D1A3D] focus:border-emerald-700 focus:outline-none sm:text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void patchPayment(
                          { transferReference: refInput.trim() },
                          "Transfer reference updated"
                        ).then((ok) => {
                          if (ok) setEditingRef(false);
                        })
                      }
                      className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRef(false)}
                      className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#526379]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="mt-0.5 truncate font-mono text-sm font-semibold text-[#0D1A3D]">
                    {order.transferReference || "Not provided yet"}
                  </p>
                )}
              </div>

              {!editingRef && (
                <div className="flex items-center gap-1.5 print:hidden">
                  {order.transferReference && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          order.transferReference,
                          "ref",
                          "Transfer reference copied"
                        )
                      }
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                    >
                      {copiedKey === "ref" ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3 text-[#64748B]" />
                      )}
                    </button>
                  )}
                  {!isStaff && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefInput(order.transferReference || "");
                        setEditingRef(true);
                      }}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-emerald-700"
                    >
                      <Pencil className="size-3 text-[#64748B]" />
                      <span>{order.transferReference ? "Edit" : "Add ref"}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Part Payment Accordion (Clean Neutral Design) */}
            {!isStaff && !isPaid && (
              <div className="overflow-hidden rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    setPartInput(order.amountPaid > 0 ? String(order.amountPaid) : "");
                    setPartOpen((prev) => !prev);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-[#0D1A3D] hover:bg-[#F1F5F9]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Wallet className="size-4 text-emerald-700" />
                    <span>Record Part Payment</span>
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {partOpen ? "Hide" : "Enter amount"}
                  </span>
                </button>

                {partOpen && (
                  <div className="space-y-3 border-t border-[#E2E8F0] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="detail-part-amount" className="text-xs font-semibold text-[#0D1A3D]">
                        Amount Received So Far
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[30, 50, 70].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() =>
                              setPartInput(String(Math.round((order.total * pct) / 100)))
                            }
                            className="cursor-pointer rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] hover:bg-[#0D1A3D] hover:text-white"
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5B6C84]">
                        ₦
                      </span>
                      <input
                        id="detail-part-amount"
                        type="text"
                        inputMode="numeric"
                        value={formatWithCommas(partInput)}
                        onChange={(e) => setPartInput(stripDigits(e.target.value))}
                        placeholder="e.g. 100,000"
                        className="h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-8 pr-3.5 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-emerald-700 focus:bg-white focus:outline-none sm:text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="text-[#64748B]">
                        Remaining:{" "}
                        <strong className="text-[#0D1A3D]">{formatNaira(draftBalance)}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={busy || draftPartNum <= 0}
                        onClick={() =>
                          void patchPayment(
                            {
                              paymentStatus: draftPartNum >= order.total ? "Paid" : "Part Payment",
                              amountPaid: draftPartNum,
                              ...(alsoConfirmOrder && order.status === "Order Placed"
                                ? { status: "Confirmed" }
                                : {}),
                            },
                            draftPartNum >= order.total
                              ? `${order.id} marked Fully Paid`
                              : `Part payment of ${formatNaira(draftPartNum)} saved`
                          ).then((ok) => {
                            if (ok) setPartOpen(false);
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-4 text-xs font-semibold text-[#4338CA] transition-colors hover:border-[#A5B4FC] hover:bg-[#E0E7FF] disabled:opacity-50"
                      >
                        <span>
                          {draftPartNum >= order.total ? "Save as Fully Paid" : "Save Part Payment"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isStaff && order.status === "Order Placed" && (
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155] print:hidden">
                <input
                  type="checkbox"
                  checked={alsoConfirmOrder}
                  onChange={(e) => setAlsoConfirmOrder(e.target.checked)}
                  className="size-4 rounded border-[#CBD5E1] accent-emerald-700"
                />
                <span>
                  Also confirm order fulfillment (<strong>Order Placed → Confirmed</strong>)
                </span>
              </label>
            )}

            {/* Primary Decision Buttons */}
            <div className="space-y-2.5 border-t border-[#EEF2F7] pt-3.5 print:hidden">
              {isStaff ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
                    <strong className="font-semibold text-[#0D1A3D]">View only:</strong>{" "}
                    Contact an administrator to verify, settle, reject, or refund payments.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/admin/orders/${encodeURIComponent(order.id)}`}
                      className="inline-flex h-9 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                    >
                      <Package className="size-3.5" />
                      <span>Open Order</span>
                    </Link>
                    {isPaid && (
                      <button
                        type="button"
                        onClick={() => {
                          setDocModalMode("print");
                          setDocModalOpen(true);
                        }}
                        className="inline-flex h-9 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F3F5F9]"
                      >
                        <Printer className="size-3.5" />
                        <span>Print Receipt</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : !isPaid ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {order.paymentStatus !== "Verified" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void patchPayment(
                          {
                            paymentStatus: "Verified",
                            ...(alsoConfirmOrder && order.status === "Order Placed"
                              ? { status: "Confirmed" }
                              : {}),
                          },
                          "Transfer verified"
                        )
                      }
                      className="inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#C8DCF6] bg-[#EFF6FF] text-xs font-semibold text-[#1D4ED8] transition-colors hover:border-[#93C5FD] hover:bg-[#DBEAFE] disabled:opacity-50"
                    >
                      <BadgeCheck className="size-4" />
                      <span>Verify Transfer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirmComment("");
                      setConfirmPaidOpen(true);
                    }}
                    className={`inline-flex h-10 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#B7E4CC] bg-[#ECFDF5] text-xs font-semibold text-[#047857] transition-colors hover:border-[#6EE7B7] hover:bg-[#D1FAE5] disabled:opacity-50 ${
                      order.paymentStatus === "Verified" ? "sm:col-span-2" : ""
                    }`}
                  >
                    <CheckCircle2 className="size-4" />
                    <span>Confirm Fully Paid</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                    <span>
                      Paid in full
                      {order.paidAt ? ` · ${formatDateTime(order.paidAt)}` : ""}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Link
                      href={`/admin/orders/${encodeURIComponent(order.id)}`}
                      className="inline-flex h-9 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                    >
                      <Package className="size-3.5" />
                      <span>Open Order</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDocModalMode("print");
                        setDocModalOpen(true);
                      }}
                      className="inline-flex h-9 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F3F5F9]"
                    >
                      <Printer className="size-3.5" />
                      <span>Print Receipt</span>
                    </button>
                  </div>
                </div>
              )}

              {!isStaff &&
                ((!isPaid && !["Rejected", "Cancelled", "Refunded", "Partially Refunded"].includes(order.paymentStatus)) ||
                order.amountPaid > 0 ||
                ["Paid", "Part Payment", "Verified", "Refund Pending", "Partially Refunded"].includes(
                  order.paymentStatus
                )) ? (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {!isPaid &&
                    !["Rejected", "Cancelled", "Refunded", "Partially Refunded"].includes(
                      order.paymentStatus
                    ) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void patchPayment({ paymentStatus: "Rejected" }, "Payment marked Rejected")
                        }
                        className="inline-flex h-9 cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-rose-200 bg-white px-3.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <XCircle className="size-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  {(order.amountPaid > 0 ||
                    ["Paid", "Part Payment", "Verified", "Refund Pending", "Partially Refunded"].includes(
                      order.paymentStatus
                    )) &&
                    order.paymentStatus !== "Refunded" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setRefundModalOpen(true)}
                        className="inline-flex h-9 cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" />
                        <span>
                          {order.paymentStatus === "Partially Refunded"
                            ? "Issue Remaining Refund"
                            : "Process Refund"}
                        </span>
                      </button>
                    )}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      {/* All Recorded Payments / Part Payment Breakdown */}
      {Array.isArray(order.payments) && order.payments.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-[#DCE8E1] bg-white shadow-[0_1px_3px_rgba(15,81,50,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3EDE7] bg-[#F5F9F7] px-5 py-3">
            <h2 className="font-display text-sm font-semibold text-emerald-950">
              Recorded Payments ({order.payments.length})
            </h2>
            <span className="text-[11px] font-semibold text-emerald-800 tabular-nums">
              Total recorded:{" "}
              {formatNaira(
                order.payments
                  .filter((p) => ["Paid", "Verified"].includes(p.status))
                  .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
              )}
            </span>
          </div>
          <ul className="divide-y divide-[#EEF2F6]">
            {order.payments.map((pay, idx) => (
              <li
                key={pay.id || pay.paymentRef || idx}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs odd:bg-white even:bg-[#F9FCFA] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#0D1A3D]">
                    {pay.title || pay.type || "Payment"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#64748B] tabular-nums">
                    {[
                      pay.paymentMethod,
                      pay.transferReference ? `Ref: ${pay.transferReference}` : "",
                      pay.paidAt || pay.createdAt
                        ? formatDateTime(pay.paidAt || pay.createdAt)
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-display text-sm font-bold text-[#0D1A3D]">
                    {formatNaira(Number(pay.amount) || 0)}
                  </p>
                  <p
                    className={`text-[10.5px] font-semibold ${
                      ["Paid", "Verified"].includes(pay.status)
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }`}
                  >
                    {pay.status}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
              </>
            )}

            {ledgerTab !== "verification" && (
          <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(13,26,61,0.03)]">
            {ledgerTab === "items" ? (
              order.items.length === 0 ? (
                <p className="p-6 text-xs text-[#64748B]">No items attached to this order.</p>
              ) : (
                <>
                  {/* Desktop Items Table */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full border-collapse text-left text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[#E3EDE7] bg-[#FAFDFB]">
                        <th className="py-3 pl-5 pr-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]">
                          Item
                        </th>
                        <th className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]">
                          Qty
                        </th>
                        <th className="py-3 pl-3 pr-5 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F6]">
                      {order.items.map((item, idx) => (
                        <tr
                          key={`${item.productId || item.sku || item.name}-${idx}`}
                          className="odd:bg-white even:bg-[#F9FCFA] transition-colors duration-150 hover:bg-[#ECF5EF]"
                        >
                          <td className="py-3 pl-5 pr-3 align-middle">
                            <div className="flex items-center gap-3">
                              <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/8">
                                {item.image ? (
                                  <Image
                                    src={getCloudinaryUrl(item.image, "thumb")}
                                    alt={item.name}
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <Package className="size-4 text-[#94A3B8]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  {item.sku ? `${item.sku} · ` : ""}
                                  {formatNaira(item.unitPrice)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center align-middle text-xs font-medium text-[#64748B]">
                            {item.qty}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right align-middle font-semibold text-[#0D1A3D]">
                            {formatNaira(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                  {/* Mobile Stacked Item List */}
                  <ul className="divide-y divide-[#EEF2F6] sm:hidden">
                    {order.items.map((item, idx) => (
                      <li
                        key={`pm-${item.productId || item.sku || item.name}-${idx}`}
                        className="flex items-start justify-between gap-3 px-4 py-3 odd:bg-white even:bg-[#F9FCFA]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/8">
                            {item.image ? (
                              <Image
                                src={getCloudinaryUrl(item.image, "thumb")}
                                alt={item.name}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : (
                              <Package className="size-4 text-[#94A3B8]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#64748B] tabular-nums">
                              Qty {item.qty} · {formatNaira(item.unitPrice)}
                              {item.sku ? ` · ${item.sku}` : ""}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 font-display text-[13.5px] font-bold text-[#0D1A3D] tabular-nums">
                          {formatNaira(item.lineTotal)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </>
              )
            ) : ledgerTab === "activity" ? (
              <div className="p-5 sm:p-6">
                {payEvents.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No payment activity recorded for this order yet.
                  </p>
                ) : (
                  <ol className="relative space-y-5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-[#E5EBF3]">
                    {payEvents.map((act, idx) => {
                      const meta = ACTIVITY_META[act.type] || ACTIVITY_META.status;
                      const Icon = meta.icon;
                      return (
                        <li
                          key={act._id || `pact-${idx}`}
                          className="relative flex items-start gap-3.5 pl-0.5"
                        >
                          <span
                            className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${meta.badge}`}
                          >
                            <Icon className="size-3.5" strokeWidth={1.9} />
                          </span>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                              <p className="text-[13px] font-semibold text-[#0D1A3D]">
                                {act.title}
                              </p>
                              <time className="text-[11px] text-[#64748B] tabular-nums">
                                {formatDateTime(act.createdAt)}
                              </time>
                            </div>
                            {act.detail && (
                              <p className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-[#475569]">
                                {act.detail}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] text-[#94A3B8]">
                              by{" "}
                              <span className="font-medium text-[#64748B]">
                                {act.actorName || "System"}
                              </span>
                              {act.createdAt ? ` · ${formatRelativeTime(act.createdAt)}` : ""}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            ) : (
              <div className="space-y-4 p-5 sm:p-6">
                <div className="flex gap-2 print:hidden">
                  <input
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && commentInput.trim()) {
                        e.preventDefault();
                        void patchPayment(
                          { comment: commentInput.trim() },
                          "Internal note added"
                        ).then((ok) => {
                          if (ok) setCommentInput("");
                        });
                      }
                    }}
                    placeholder="Add internal payment note..."
                    className="h-10 min-w-0 flex-1 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busy || !commentInput.trim()}
                    onClick={() =>
                      void patchPayment(
                        { comment: commentInput.trim() },
                        "Internal note added"
                      ).then((ok) => {
                        if (ok) setCommentInput("");
                      })
                    }
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45"
                  >
                    <Send className="size-3.5" />
                    <span>Post</span>
                  </button>
                </div>

                {order.paymentNotes.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No internal payment notes yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {order.paymentNotes
                      .slice()
                      .reverse()
                      .map((n, idx) => (
                        <li
                          key={`${n.createdAt || idx}-${idx}`}
                          className="rounded-xl border border-[#E3EDE7] border-l-[3px] border-l-emerald-700/70 bg-[#F5F9F7] px-3.5 py-2.5 text-xs"
                        >
                          <p className="leading-relaxed text-[#1E293B]">{n.text}</p>
                          <p className="mt-1 text-[10.5px] font-medium text-[#64748B]">
                            {n.authorName || "Admin"}
                            {n.createdAt ? ` · ${formatRelativeTime(n.createdAt)}` : ""}
                          </p>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            )}
          </section>
            )}
          </>
        );
      })()}

      {/* Confirm Full Payment Modal */}
      <DialogPrimitive.Root open={confirmPaidOpen} onOpenChange={setConfirmPaidOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:shadow-2xl">
            <DialogPrimitive.Title className="font-display text-lg font-bold text-[#0D1A3D]">
              Confirm Full Payment
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 text-xs text-[#64748B]">
              Only confirm once the transfer has cleared into your account.
            </DialogPrimitive.Description>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center tabular-nums">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-emerald-800">
                {order.amountPaid > 0 ? "Remaining Balance Clearing" : "Amount Received"}
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-[#0D1A3D]">
                {formatNaira(order.amountPaid > 0 ? order.balanceDue : order.total)}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                {order.id} · {order.customer.name}
              </p>
            </div>

            {order.status === "Order Placed" && (
              <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
                <input
                  type="checkbox"
                  checked={alsoConfirmOrder}
                  onChange={(e) => setAlsoConfirmOrder(e.target.checked)}
                  className="size-4 rounded border-[#CBD5E1] accent-emerald-700"
                />
                <span>
                  Also confirm order (<strong>Order Placed → Confirmed</strong>)
                </span>
              </label>
            )}

            <input
              type="text"
              value={confirmComment}
              onChange={(e) => setConfirmComment(e.target.value)}
              placeholder="Optional comment (e.g. Confirmed MoniePoint alert)"
              className="mt-3 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-10 sm:text-xs"
            />

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outlineWhite"
                shape="pill"
                disabled={busy}
                onClick={() => setConfirmPaidOpen(false)}
                className="h-10 px-4 text-xs font-semibold normal-case tracking-normal"
              >
                Cancel
              </Button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void patchPayment(
                    {
                      paymentStatus: "Paid",
                      ...(confirmComment.trim() ? { comment: confirmComment.trim() } : {}),
                      ...(alsoConfirmOrder && order.status === "Order Placed"
                        ? { status: "Confirmed" }
                        : {}),
                    },
                    `${order.id} marked Fully Paid`
                  ).then((ok) => {
                    if (ok) setConfirmPaidOpen(false);
                  })
                }
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="size-4" />
                <span>{busy ? "Saving..." : "Yes, Mark Fully Paid"}</span>
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Consolidated Print, Download & Share Modal */}
      {docModalOpen && (
        <OrderDocumentModal
          open={docModalOpen}
          onOpenChange={setDocModalOpen}
          orders={order ? [order] : []}
          defaultTab={isPaid ? "receipt" : "invoice"}
          defaultMode={docModalMode}
          defaultFormat="80mm"
          customMessageText={order ? buildPaymentSummaryMessage(order) : ""}
        />
      )}

      <ProcessRefundModal
        open={refundModalOpen}
        onOpenChange={setRefundModalOpen}
        order={order}
        getToken={getValidAccessToken}
        onRefunded={(updatedRaw) => {
          setOrder(normalizePaymentOrder(updatedRaw));
        }}
      />
    </div>
  );
}
