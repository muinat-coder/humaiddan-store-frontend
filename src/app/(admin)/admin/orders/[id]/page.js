"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Bike,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquarePlus,
  MoreHorizontal,
  Package,
  Paperclip,
  Pencil,
  Phone,
  PieChart,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Truck,
  UploadCloud,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { getUnitMeta } from "@/services";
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
import { STORE_INFO, getOrderStatusLabel, normalizeOrderStatus } from "@/lib/constants";
import {
  downloadOrderDeliveryPdf,
  downloadOrderInvoicePdf,
} from "@/lib/receipt-pdf";
import { OrderSourceBadge, getOrderSourceMeta } from "@/components/shared/OrderSourceBadge";
import { StateCitySelect } from "@/components/admin/StateCitySelect";
import { OrderDocumentModal } from "@/components/admin/OrderDocumentModal";
import { ProcessRefundModal } from "@/components/admin/ProcessRefundModal";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

// Aligned with ORDER_STATUSES; refined jewel tones matched to each stage
const FLOW_STEPS = [
  {
    key: "Order Placed",
    label: "Order Placed",
    hint: "Awaiting confirmation",
    icon: Clock,
    tone: {
      bar: "bg-amber-500",
      card: "border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50/50 text-amber-950 ring-1 ring-inset ring-amber-200/80 shadow-[0_2px_10px_-4px_rgba(217,119,6,0.28)]",
      icon: "bg-amber-500 text-white shadow-xs",
      counter: "text-amber-700",
      label: "text-amber-950",
      hint: "text-amber-800/80",
    },
  },
  {
    key: "Confirmed",
    label: "Confirmed",
    hint: "Order accepted",
    icon: CheckCircle2,
    tone: {
      bar: "bg-blue-600",
      card: "border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50/50 text-blue-950 ring-1 ring-inset ring-blue-200/80 shadow-[0_2px_10px_-4px_rgba(37,99,235,0.28)]",
      icon: "bg-blue-600 text-white shadow-xs",
      counter: "text-blue-700",
      label: "text-blue-950",
      hint: "text-blue-800/80",
    },
  },
  {
    key: "Packing",
    label: "Packing",
    hint: "Items being prepared",
    icon: Box,
    tone: {
      bar: "bg-[#C8962E]",
      card: "border-[#DFBE70] bg-gradient-to-br from-[#FEF8EA] to-[#F9EDCB]/65 text-[#4A350B] ring-1 ring-inset ring-[#E9D195]/85 shadow-[0_2px_10px_-4px_rgba(200,150,46,0.3)]",
      icon: "bg-[#C8962E] text-white shadow-xs",
      counter: "text-[#8C6413]",
      label: "text-[#4A350B]",
      hint: "text-[#7A5915]/85",
    },
  },
  {
    key: "Dispatched",
    label: "Shipping",
    hint: "Out for delivery or park",
    icon: Truck,
    tone: {
      bar: "bg-indigo-600",
      card: "border-indigo-300 bg-gradient-to-br from-indigo-50 to-violet-50/50 text-indigo-950 ring-1 ring-inset ring-indigo-200/80 shadow-[0_2px_10px_-4px_rgba(79,70,229,0.28)]",
      icon: "bg-indigo-600 text-white shadow-xs",
      counter: "text-indigo-700",
      label: "text-indigo-950",
      hint: "text-indigo-800/80",
    },
  },
  {
    key: "Delivered",
    label: "Delivered",
    hint: "Received by customer",
    icon: ShieldCheck,
    tone: {
      bar: "bg-emerald-600",
      card: "border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50/50 text-emerald-950 ring-1 ring-inset ring-emerald-200/80 shadow-[0_2px_10px_-4px_rgba(5,150,105,0.28)]",
      icon: "bg-emerald-600 text-white shadow-xs",
      counter: "text-emerald-700",
      label: "text-emerald-950",
      hint: "text-emerald-800/80",
    },
  },
];

const DELIVERY_OPTIONS = [
  { id: "pickup", label: "Shop Pickup", icon: MapPin },
  { id: "dispatch", label: "Dispatch Rider", icon: Bike },
  { id: "park", label: "Park Delivery", icon: Truck },
];

const QUICK_STATES = ["Lagos", "Ogun", "Abuja", "Ibadan", "Port Harcourt"];
const QUICK_FEES = [
  { label: "Free", value: "0" },
  { label: "₦3,000", value: "3000" },
  { label: "₦5,000", value: "5000" },
  { label: "₦8,000", value: "8000" },
];

const PAYMENT_METHODS = ["Bank Transfer", "POS", "Cash", "Deposit"];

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
    bar: "bg-indigo-500",
  },
  "awaiting verification": {
    pill: "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]",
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

const ACTIVITY_META = {
  created: { icon: Package, badge: "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]" },
  status: { icon: RefreshCw, badge: "bg-sky-50 text-sky-700 ring-sky-200" },
  shipped: { icon: Truck, badge: "bg-sky-50 text-sky-700 ring-sky-200" },
  payment: { icon: CreditCard, badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  note: { icon: MessageSquarePlus, badge: "bg-[#FEF8EA] text-[#9A7218] ring-[#E9D5A1]" },
  receipt: { icon: Paperclip, badge: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  reference: { icon: Receipt, badge: "bg-slate-100 text-slate-700 ring-slate-200" },
  stock: { icon: Box, badge: "bg-amber-50 text-amber-800 ring-amber-200" },
  delivery: { icon: MapPin, badge: "bg-teal-50 text-teal-700 ring-teal-200" },
  refund: { icon: RotateCcw, badge: "bg-rose-50 text-rose-700 ring-rose-200" },
};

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

function formatShortDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toWhatsAppHref(phone = "") {
  const intl = normalizeWhatsAppDigits(phone);
  return intl ? `https://wa.me/${intl}` : "";
}

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(val) {
  const d = stripDigits(val);
  if (!d) return "";
  return Number(d).toLocaleString("en-NG");
}

function normalizeOrderDetail(o) {
  if (!o) return null;
  if (o.orderRef) {
    const subtotal = Number(o.subtotal) || 0;
    const discount = Number(o.discount) || 0;
    const total = Number(o.total) || 0;
    const hasExplicitFee =
      o.deliveryFee !== undefined && o.deliveryFee !== null && Number.isFinite(Number(o.deliveryFee));
    const deliveryFee = hasExplicitFee
      ? Math.max(0, Number(o.deliveryFee))
      : Math.max(0, total - Math.max(0, subtotal - discount));
    const amountPaid =
      o.paymentStatus === "Paid"
        ? total
        : Math.max(0, Number(o.amountPaid) || 0);
    const balanceDue =
      o.paymentStatus === "Paid"
        ? 0
        : o.balanceDue !== null && o.balanceDue !== undefined
          ? Math.max(0, Number(o.balanceDue))
          : Math.max(0, total - amountPaid);

    return {
      id: o.orderRef,
      rawId: o._id || o.id,
      userId: o.user || null,
      source: o.source || "web",
      customer: {
        name: o.customer?.name || "Customer",
        email: o.customer?.email || "",
        phone: o.customer?.phone || "",
        businessName: o.customer?.businessName || "",
      },
      customerType: o.buyerRole || "guest",
      deliveryMethod: o.deliveryMethod || "dispatch",
      shippingAddress: {
        street: o.shippingAddress?.street || "",
        city: o.shippingAddress?.city || "",
        state: o.shippingAddress?.state || "",
        preferredPark: o.shippingAddress?.preferredPark || "",
        notes: o.shippingAddress?.notes || "",
      },
      paymentMethod: o.paymentMethod || "Bank Transfer",
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      transferReference: o.transferReference || "",
      amountPaid,
      balanceDue,
      paidAt: o.paidAt || null,
      payments: Array.isArray(o.payments) ? o.payments : [],
      refund: o.refund || null,
      cancelReason: o.cancelReason || "",
      status: normalizeOrderStatus(o.status),
      shippedAt: o.shippedAt || null,
      createdAt: o.createdAt || null,
      updatedAt: o.updatedAt || null,
      subtotal,
      deliveryFee,
      discount,
      promoCode: o.promoCode || "",
      total,
      totalBundles:
        Number(o.totalBundles) ||
        (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 1), 0),
      totalPieces:
        o.totalPieces !== undefined && o.totalPieces !== null
          ? Number(o.totalPieces)
          : (o.items || []).reduce((sum, i) => {
              const uType = String(i.unitType || "bundle").toLowerCase();
              if (uType === "bale") return sum;
              const bSize = uType === "piece" ? 1 : Number(i.bundleSize) || 10;
              return sum + (Number(i.quantity) || 1) * bSize;
            }, 0),
      receipt: o.receipt || null,
      adminNote: o.adminNote || "",
      paymentNotes: Array.isArray(o.paymentNotes) ? o.paymentNotes : [],
      activities: Array.isArray(o.activities) ? o.activities : [],
      items: (o.items || []).map((item) => {
        const qty = Number(item.quantity) || 1;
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
          totalPieces: unitType === "bale" ? 0 : qty * bundleSize,
          unitPrice,
          lineTotal: Number(item.lineTotal) || qty * unitPrice,
        };
      }),
    };
  }

  // Fallback for local demo mode mock orders
  const subtotal = Number(o.subtotal) || 0;
  const discount = Number(o.discount) || 0;
  const shippingFee = Number(o.shippingFee) || 0;
  const total = Number(o.total) || Math.max(0, subtotal - discount + shippingFee);
  return {
    id: o.id,
    rawId: o.id,
    userId: null,
    source: o.source || "web",
    customer: {
      name: o.customerName || "Customer",
      email: o.customerEmail || "",
      phone: o.customerPhone || "",
      businessName: "",
    },
    customerType: o.customerType || "retail",
    deliveryMethod: o.deliveryMethod || "dispatch",
    shippingAddress: {
      street: o.shippingZone || "",
      city: "",
      state: "",
      preferredPark: "",
      notes: "",
    },
    paymentMethod: o.paymentMethod || "Bank Transfer",
    paymentStatus: o.paymentStatus || "Awaiting Verification",
    transferReference: o.transferReference || "",
    amountPaid: o.paymentStatus === "Paid" ? total : 0,
    balanceDue: o.paymentStatus === "Paid" ? 0 : total,
    paidAt: o.paidAt || null,
    status: normalizeOrderStatus(o.status),
    shippedAt: o.shippedAt || null,
    createdAt: o.date || null,
    updatedAt: null,
    subtotal,
    deliveryFee: shippingFee,
    discount,
    promoCode: "",
    total,
    totalBundles: (o.items || []).reduce((s, i) => s + (Number(i.qty) || 1), 0),
    totalPieces: (o.items || []).reduce((s, i) => s + (Number(i.qty) || 1) * 10, 0),
    receipt: o.receipt || null,
    adminNote: "",
    paymentNotes: Array.isArray(o.paymentNotes) ? o.paymentNotes : [],
    activities: Array.isArray(o.activities) ? o.activities : [],
    items: (o.items || []).map((item) => ({
      productId: "",
      slug: "",
      name: item.name,
      sku: item.sku || "",
      image: item.image || "",
      bundleSize: 10,
      qty: Number(item.qty) || 1,
      totalPieces: (Number(item.qty) || 1) * 10,
      unitPrice: Number(item.unitPrice) || 0,
      lineTotal: (Number(item.qty) || 1) * (Number(item.unitPrice) || 0),
    })),
  };
}

function buildOrderMessage(order) {
  if (!order) return "";
  const deliveryText =
    order.deliveryMethod === "pickup"
      ? "Humaiddan Stores Shop Pickup (Free)"
      : order.deliveryMethod === "park"
        ? `Park Delivery${order.shippingAddress?.preferredPark ? ` (${order.shippingAddress.preferredPark})` : ""}${order.shippingAddress?.state ? `, ${order.shippingAddress.state}` : ""}`
        : `Dispatch Rider${[order.shippingAddress?.street, order.shippingAddress?.state].filter(Boolean).length ? ` - ${[order.shippingAddress.street, order.shippingAddress.state].filter(Boolean).join(", ")}` : ""}`;

  return [
    `*Humaiddan Stores - Order ${order.id}*`,
    `Customer: ${order.customer.name}`,
    `Status: ${getOrderStatusLabel(order.status)}`,
    `Payment: ${order.paymentStatus}${order.transferReference ? ` (Ref: ${order.transferReference})` : ""}`,
    ``,
    `*Items (${order.totalBundles} ${order.totalBundles === 1 ? "item" : "items"}${order.totalPieces > 0 ? ` / ${order.totalPieces} pcs` : ""}):*`,
    ...order.items.map((i) => `• ${i.name} x${i.qty} - ${formatNaira(i.lineTotal)}`),
    ``,
    `Subtotal: ${formatNaira(order.subtotal)}`,
    order.deliveryFee > 0 ? `Delivery: ${formatNaira(order.deliveryFee)}` : order.deliveryMethod === "pickup" ? `Delivery: Free (Pickup)` : null,
    order.discount > 0 ? `Discount: -${formatNaira(order.discount)}` : null,
    `*Total: ${formatNaira(order.total)}*`,
    order.paymentStatus === "Part Payment" && order.balanceDue > 0
      ? `Paid: ${formatNaira(order.amountPaid)} | *Balance Due: ${formatNaira(order.balanceDue)}*`
      : null,
    ``,
    `Delivery: ${deliveryText}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const { orders, updateOrderStatus } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [order, setOrder] = useState(
    liveApi ? null : normalizeOrderDetail(orders.find((o) => o.id === id) || null)
  );
  const [loading, setLoading] = useState(liveApi);
  const [busy, setBusy] = useState(false);
  const [openingReceipt, setOpeningReceipt] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docModalMode, setDocModalMode] = useState("print");

  // Confirmation modals
  const [pendingStatusChange, setPendingStatusChange] = useState(null); // string | null
  const [confirmPaidOpen, setConfirmPaidOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [refundDecision, setRefundDecision] = useState("pending");
  const [refundBankDetails, setRefundBankDetails] = useState("");
  const [refundModalOpen, setRefundModalOpen] = useState(false);

  // Payment card controls
  const [editingRef, setEditingRef] = useState(false);
  const [refInput, setRefInput] = useState("");
  const [showPartForm, setShowPartForm] = useState(false);
  const [partInput, setPartInput] = useState("");
  const [partRefInput, setPartRefInput] = useState("");

  // Receipt upload inside Payment card
  const receiptFileRef = useRef(null);
  const receiptAbortRef = useRef(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  // Delivery inline edit
  const [editingDelivery, setEditingDelivery] = useState(false);
  const [deliveryDraft, setDeliveryDraft] = useState({
    deliveryMethod: "dispatch",
    state: "",
    street: "",
    preferredPark: "",
    notes: "",
    deliveryFee: "",
  });

  // Note input
  const [noteInput, setNoteInput] = useState("");
  const [leftTab, setLeftTab] = useState("overview");

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrderById(id, token);
        if (active) setOrder(normalizeOrderDetail(res?.data));
      } catch (err) {
        if (active) toast.error(err.message || "Could not load order.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, id, getValidAccessToken]);

  async function patchOrder(patch, successMessage) {
    if (!order) return false;
    setBusy(true);
    try {
      if (!liveApi) {
        if (patch.status) updateOrderStatus(order.id, patch.status);
        const nowIso = new Date().toISOString();
        setOrder((prev) => {
          if (!prev) return prev;
          const next = { ...prev, ...patch };
          if (patch.shippingAddress) {
            next.shippingAddress = { ...prev.shippingAddress, ...patch.shippingAddress };
          }
          if (patch.deliveryFee !== undefined) {
            const fee = next.deliveryMethod === "pickup" ? 0 : Math.max(0, Number(patch.deliveryFee) || 0);
            next.deliveryFee = fee;
            next.total = Math.max(0, prev.subtotal - prev.discount + fee);
            if (next.paymentStatus === "Paid") {
              next.balanceDue = 0;
            } else {
              next.balanceDue = Math.max(0, next.total - (Number(next.amountPaid) || 0));
            }
          }
          const acts = [...(prev.activities || [])];
          if (patch.status && patch.status !== prev.status) {
            acts.push({
              _id: `local-${Date.now()}`,
              type: patch.status === "Dispatched" ? "shipped" : "status",
              title: `Status changed to ${patch.status}`,
              detail: `Moved from ${prev.status}`,
              actorName: "Admin",
              createdAt: nowIso,
            });
          }
          if (patch.comment) {
            next.paymentNotes = [
              ...(prev.paymentNotes || []),
              { text: patch.comment, authorName: "Admin", createdAt: nowIso },
            ];
            acts.push({
              _id: `local-note-${Date.now()}`,
              type: "note",
              title: "Internal note added",
              detail: patch.comment,
              actorName: "Admin",
              createdAt: nowIso,
            });
          }
          next.activities = acts;
          return next;
        });
        if (successMessage) toast.success(successMessage);
        return true;
      }

      const token = await getValidAccessToken();
      const res = await adminApi.updateOrder(order.id, patch, token);
      setOrder(normalizeOrderDetail(res?.data));
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(err.message || "Could not update order.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleViewReceipt() {
    if (!order?.receipt?.publicId) return;
    setOpeningReceipt(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.getReceiptUrl(order.receipt, token);
      if (res?.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      toast.error(err.message || "Could not generate receipt link.");
    } finally {
      setOpeningReceipt(false);
    }
  }

  async function handleReceiptUpload(file) {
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
      toast.info("Receipt upload requires a live backend connection.");
      return;
    }
    receiptAbortRef.current?.abort();
    const controller = new AbortController();
    receiptAbortRef.current = controller;
    setUploadingReceipt(true);
    setUploadPct(0);
    try {
      const token = await getValidAccessToken();
      const uploaded = await uploadReceiptToCloudinary(file, {
        accessToken: token,
        signal: controller.signal,
        onProgress: (pct) => setUploadPct(pct),
      });
      const receiptObj = {
        publicId: uploaded.publicId,
        resourceType: uploaded.resourceType || "image",
        format: uploaded.format || "",
        originalName: uploaded.originalName || file.name,
      };
      await patchOrder({ receipt: receiptObj }, "Payment receipt saved to order");
    } catch (err) {
      if (!isAbortError(err)) toast.error(err.message || "Could not upload receipt.");
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function handleDownloadInvoice() {
    if (!order) return;
    setDownloadingPdf("invoice");
    try {
      await downloadOrderInvoicePdf(order);
      toast.success(`Invoice downloaded for ${order.id}`);
    } catch (err) {
      toast.error(err.message || "Could not generate invoice PDF.");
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
      toast.error(err.message || "Could not generate delivery slip PDF.");
    } finally {
      setDownloadingPdf("");
    }
  }

  async function copyText(text, key, message) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(message || "Copied!");
      setTimeout(() => setCopiedKey(""), 1600);
    } catch {
      toast.error("Could not copy.");
    }
  }

  function startEditDelivery() {
    if (!order) return;
    setDeliveryDraft({
      deliveryMethod: order.deliveryMethod || "dispatch",
      state: order.shippingAddress.state || order.shippingAddress.city || "",
      street: order.shippingAddress.street || "",
      preferredPark: order.shippingAddress.preferredPark || "",
      notes: order.shippingAddress.notes || "",
      deliveryFee: String(order.deliveryFee || 0),
    });
    setEditingDelivery(true);
  }

  async function handleSaveDelivery(e) {
    e.preventDefault();
    const isPickup = deliveryDraft.deliveryMethod === "pickup";
    const fee = isPickup ? 0 : Number(stripDigits(deliveryDraft.deliveryFee)) || 0;
    const ok = await patchOrder(
      {
        deliveryMethod: deliveryDraft.deliveryMethod,
        shippingAddress: {
          street: isPickup ? "Humaiddan Stores Shop" : deliveryDraft.street.trim(),
          city: isPickup ? "Lagos" : deliveryDraft.state.trim(),
          state: isPickup ? "Lagos" : deliveryDraft.state.trim(),
          preferredPark:
            deliveryDraft.deliveryMethod === "park"
              ? deliveryDraft.preferredPark.trim()
              : "",
          notes: deliveryDraft.notes.trim(),
        },
        deliveryFee: fee,
      },
      "Delivery details updated"
    );
    if (ok) setEditingDelivery(false);
  }

  async function handleSaveRef(e) {
    e.preventDefault();
    const ok = await patchOrder(
      { transferReference: refInput.trim() },
      refInput.trim() ? "Transfer reference updated" : "Transfer reference cleared"
    );
    if (ok) setEditingRef(false);
  }

  async function handleSavePartPayment(e) {
    e.preventDefault();
    const amt = Number(stripDigits(partInput)) || 0;
    if (amt <= 0) {
      toast.error("Enter the amount received (greater than ₦0).");
      return;
    }
    const patch = { paymentStatus: "Part Payment", amountPaid: amt };
    if (partRefInput.trim()) patch.transferReference = partRefInput.trim();
    const ok = await patchOrder(patch, `Recorded ${formatNaira(amt)} payment`);
    if (ok) {
      setShowPartForm(false);
      setPartInput("");
      setPartRefInput("");
    }
  }

  async function handleConfirmFullPayment() {
    const ok = await patchOrder(
      {
        paymentStatus: "Paid",
        status: order.status === "Order Placed" ? "Confirmed" : order.status,
      },
      "Order marked as Fully Paid"
    );
    if (ok) setConfirmPaidOpen(false);
  }

  async function handleConfirmStatusChange() {
    if (!pendingStatusChange) return;
    const target = pendingStatusChange;
    const ok = await patchOrder(
      { status: target },
      `Order moved to ${getOrderStatusLabel(target)}`
    );
    if (ok) setPendingStatusChange(null);
  }

  async function handleAddNote(e) {
    e.preventDefault();
    const clean = noteInput.trim();
    if (!clean) return;
    const ok = await patchOrder({ comment: clean }, "Note added to order");
    if (ok) setNoteInput("");
  }

  const timeline = useMemo(() => {
    if (!order) return [];
    const list = [...(order.activities || [])];
    const hasCreated = list.some((a) => a.type === "created");
    if (!hasCreated && order.createdAt) {
      const sourceMeta = getOrderSourceMeta(order.source);
      list.push({
        _id: "fallback-created",
        type: "created",
        title: `Order placed via ${sourceMeta.label}`,
        detail: `${order.totalBundles} ${order.totalBundles === 1 ? "item" : "items"} · ${formatNaira(order.total)}`,
        actorName: order.customer.name || "Customer",
        createdAt: order.createdAt,
      });
    }
    const hasPaymentEvent = list.some((a) => a.type === "payment");
    if (!hasPaymentEvent && order.paidAt) {
      list.push({
        _id: "fallback-paid",
        type: "payment",
        title: `Payment confirmed (${order.paymentStatus})`,
        detail: `${formatNaira(order.amountPaid || order.total)} recorded`,
        actorName: "Admin",
        createdAt: order.paidAt,
      });
    }
    const hasShipped = list.some((a) => a.type === "shipped");
    if (!hasShipped && order.shippedAt) {
      list.push({
        _id: "fallback-shipped",
        type: "shipped",
        title: "Order moved to Shipping",
        detail: "Shipment recorded",
        actorName: "Admin",
        createdAt: order.shippedAt,
      });
    }
    return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [order]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-[#E9EEF5]" />
        <div className="grid gap-6 lg:grid-cols-[1.45fr_0.9fr]">
          <div className="space-y-5">
            <div className="h-32 animate-pulse rounded-2xl bg-white ring-1 ring-[#E3EAF4]" />
            <div className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-[#E3EAF4]" />
            <div className="h-52 animate-pulse rounded-2xl bg-white ring-1 ring-[#E3EAF4]" />
          </div>
          <div className="space-y-5">
            <div className="h-44 animate-pulse rounded-2xl bg-white ring-1 ring-[#E3EAF4]" />
            <div className="h-72 animate-pulse rounded-2xl bg-white ring-1 ring-[#E3EAF4]" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAF4] bg-white px-6 py-20 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
          <Package className="size-5" />
        </span>
        <p className="mt-4 font-display text-base font-semibold text-[#0D1A3D]">
          Order not found
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          This order may have been removed or the link may be incorrect.
        </p>
        <Button asChild variant="outlineWhite" size="sm" shape="pill" className="mt-5">
          <Link href="/admin/orders">Back to Orders</Link>
        </Button>
      </div>
    );
  }

  const payStyle =
    PAYMENT_STYLE[String(order.paymentStatus || "").toLowerCase()] ||
    PAYMENT_STYLE["awaiting verification"];
  const isCancelled = order.status === "Cancelled";
  const currentStepIdx = FLOW_STEPS.findIndex((s) => s.key === order.status);
  const currentStepMeta = FLOW_STEPS[currentStepIdx] || FLOW_STEPS[0];
  const nextStep =
    !isCancelled && currentStepIdx >= 0 && currentStepIdx < FLOW_STEPS.length - 1
      ? FLOW_STEPS[currentStepIdx + 1]
      : null;
  const targetStepIdx = pendingStatusChange
    ? FLOW_STEPS.findIndex((s) => s.key === pendingStatusChange)
    : -1;
  const isMovingBackward =
    !isCancelled && targetStepIdx >= 0 && currentStepIdx >= 0 && targetStepIdx < currentStepIdx;

  const paidPercent =
    order.paymentStatus === "Paid"
      ? 100
      : order.total > 0
        ? Math.min(100, Math.round((order.amountPaid / order.total) * 100))
        : 0;
  const deliveryTitle =
    order.deliveryMethod === "pickup"
      ? "Shop Pickup"
      : order.deliveryMethod === "park"
        ? "Park Delivery"
        : "Dispatch Rider";
  const DeliveryIcon =
    order.deliveryMethod === "pickup"
      ? MapPin
      : order.deliveryMethod === "park"
        ? Truck
        : Bike;
  const waHref = toWhatsAppHref(order.customer.phone);
  const roleLabel =
    BUYER_ROLE_LABELS[order.customerType] ||
    String(order.customerType || "Guest").replaceAll("_", " ");
  const sourceMeta = getOrderSourceMeta(order.source);

  return (
    <>
    {/* ==================== FOCUSED PRINT SHEET (ONLY ON PRINT) ==================== */}
    <section
      aria-label="Printable order summary"
      className="hidden bg-white text-[#111827] print:block print:p-6"
    >
      <div className="h-1.5 w-full bg-[#0D1A3D]" />
      <div className="h-0.5 w-full bg-[#C9A24B]" />

      <div className="flex items-start justify-between gap-6 border-b border-[#E5E7EB] py-5">
        <div className="flex flex-col justify-center">
          <Image
            src="/logo.png"
            alt="Humaiddan Stores"
            width={168}
            height={78}
            className="h-14 w-auto object-contain"
          />
          <p className="mt-2 text-[11px] text-[#4B5563]">
            {STORE_INFO.phone} · {STORE_INFO.email}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A7A2E]">
            Order Summary
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-[#0D1A3D]">{order.id}</p>
          <p className="mt-0.5 text-[11px] text-[#6B7280]">
            {formatShortDate(order.createdAt)} · {sourceMeta.label}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold text-[#0D1A3D]">
            {getOrderStatusLabel(order.status)} · {order.paymentStatus}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#E5E7EB] p-3.5 text-[11.5px]">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#9A7A2E]">
            Customer
          </p>
          <p className="mt-1 text-sm font-bold text-[#0D1A3D]">{order.customer.name}</p>
          {order.customer.businessName && (
            <p className="text-[#374151]">{order.customer.businessName}</p>
          )}
          {order.customer.phone && (
            <p className="mt-0.5 font-medium text-[#111827] tabular-nums">
              Tel: {order.customer.phone}
            </p>
          )}
          {order.customer.email && (
            <p className="text-[#4B5563]">{order.customer.email}</p>
          )}
        </div>

        <div className="rounded-lg border border-[#E5E7EB] p-3.5 text-[11.5px]">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#9A7A2E]">
            Delivery
          </p>
          <p className="mt-1 text-sm font-bold text-[#0D1A3D]">{deliveryTitle}</p>
          {order.deliveryMethod === "pickup" ? (
            <p className="text-[#374151]">Humaiddan Stores Shop</p>
          ) : (
            <>
              {order.shippingAddress.preferredPark && (
                <p className="font-semibold text-[#111827]">
                  Park: {order.shippingAddress.preferredPark}
                </p>
              )}
              {order.shippingAddress.street && (
                <p className="text-[#374151]">{order.shippingAddress.street}</p>
              )}
              {(order.shippingAddress.city || order.shippingAddress.state) && (
                <p className="text-[#374151]">
                  {[order.shippingAddress.city, order.shippingAddress.state]
                    .filter((v, i, arr) => v && arr.indexOf(v) === i)
                    .join(", ")}
                </p>
              )}
            </>
          )}
          {order.shippingAddress.notes && (
            <p className="mt-1 italic text-[#4B5563]">Note: {order.shippingAddress.notes}</p>
          )}
        </div>
      </div>

      <table className="mt-5 w-full border-collapse text-left text-[11.5px] tabular-nums">
        <thead>
          <tr className="border-y-2 border-[#0D1A3D] bg-[#F8FAFC]">
            <th className="py-2 pr-3 font-bold uppercase tracking-[0.06em] text-[#0D1A3D]">
              Item
            </th>
            <th className="px-3 py-2 text-right font-bold uppercase tracking-[0.06em] text-[#0D1A3D]">
              Qty
            </th>
            <th className="px-3 py-2 text-right font-bold uppercase tracking-[0.06em] text-[#0D1A3D]">
              Unit Price
            </th>
            <th className="py-2 pl-3 text-right font-bold uppercase tracking-[0.06em] text-[#0D1A3D]">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB]">
          {order.items.map((item, idx) => (
            <tr key={`pr-${item.productId || item.sku || idx}`}>
              <td className="py-2.5 pr-3">
                <p className="font-semibold text-[#111827]">{item.name}</p>
                <p className="text-[10px] text-[#6B7280]">
                  {(() => {
                    const meta = getUnitMeta(item);
                    const unitNote =
                      meta.type === "piece"
                        ? "Piece"
                        : meta.type === "bale"
                          ? meta.baleSizeLabel
                            ? `Bale · ${meta.baleSizeLabel}`
                            : "Whole bale"
                          : `${item.bundleSize} pcs / bundle`;
                    return [item.sku, unitNote].filter(Boolean).join(" · ");
                  })()}
                </p>
              </td>
              <td className="px-3 py-2.5 text-right text-[#374151]">
                {getUnitMeta(item).formatLineMeta(item.qty)}
              </td>
              <td className="px-3 py-2.5 text-right text-[#374151]">
                {formatNaira(item.unitPrice)}
              </td>
              <td className="py-2.5 pl-3 text-right font-semibold text-[#0D1A3D]">
                {formatNaira(item.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-5 flex items-start justify-between gap-6">
        <div className="text-[11px] text-[#4B5563]">
          <p>
            <strong className="text-[#0D1A3D]">Payment Method:</strong> {order.paymentMethod}
          </p>
          {order.transferReference && (
            <p className="mt-0.5">
              <strong className="text-[#0D1A3D]">Transfer Ref:</strong>{" "}
              <span className="font-mono">{order.transferReference}</span>
            </p>
          )}
          <p className="mt-0.5">
            <strong className="text-[#0D1A3D]">Total Count:</strong> {order.totalBundles}{" "}
            {order.totalBundles === 1 ? "item" : "items"}
            {order.totalPieces > 0 ? ` (${order.totalPieces} pcs)` : ""}
          </p>
        </div>

        <dl className="w-60 space-y-1.5 text-[11.5px] tabular-nums">
          <div className="flex justify-between text-[#4B5563]">
            <dt>Subtotal</dt>
            <dd className="font-semibold text-[#111827]">{formatNaira(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between text-[#4B5563]">
            <dt>Delivery</dt>
            <dd className="font-semibold text-[#111827]">
              {order.deliveryFee > 0 ? formatNaira(order.deliveryFee) : "Free"}
            </dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Discount</dt>
              <dd className="font-semibold">-{formatNaira(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t-2 border-[#C9A24B] pt-2 text-sm font-bold text-[#0D1A3D]">
            <dt>Total</dt>
            <dd>{formatNaira(order.total)}</dd>
          </div>
          {order.amountPaid > 0 && order.balanceDue > 0 && (
            <>
              <div className="flex justify-between text-emerald-700">
                <dt>Paid</dt>
                <dd className="font-semibold">{formatNaira(order.amountPaid)}</dd>
              </div>
              <div className="flex justify-between font-bold text-indigo-800">
                <dt>Balance Due</dt>
                <dd>{formatNaira(order.balanceDue)}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      <div className="mt-8 border-t border-[#E5E7EB] pt-3 text-center text-[10px] text-[#6B7280]">
        Thank you for shopping with Humaiddan Stores · {STORE_INFO.website || "humaiddanstore.com"} ·{" "}
        {STORE_INFO.phone}
      </div>
    </section>

    <div className="space-y-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:pb-10 print:hidden">
      {/* Clean White Fulfillment Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(13,26,61,0.03)]">
        <div className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5 sm:px-6">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] transition-colors hover:text-[#0D1A3D]"
              >
                <ArrowLeft className="size-3" />
                <span>Orders</span>
              </Link>
              <span className="text-[#CBD5E1]">/</span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF2F9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#0D1A3D]">
                <Package className="size-2.5" />
                Order
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:text-[1.75rem]">
                {order.id}
              </h1>
              <OrderSourceBadge source={order.source} variant="pill" showWeb />
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset ${payStyle.pill}`}
              >
                <span className={`size-1.5 rounded-full ${payStyle.dot}`} />
                {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              {formatDateTime(order.createdAt)} ·{" "}
              {order.totalBundles} {order.totalBundles === 1 ? "item" : "items"}
              {order.totalPieces > 0 ? ` · ${order.totalPieces} pcs` : ""}
            </p>
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pt-1 print:hidden">
              <Link
                href={`/admin/payments/${encodeURIComponent(order.id)}`}
                className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-3 text-[12px] font-semibold text-[#235E42] active:scale-[0.97] sm:h-8 sm:text-[11.5px]"
              >
                <span>View Payment</span>
                <ExternalLink className="size-3" />
              </Link>
              {order.userId && (
                <Link
                  href={`/admin/customers/${encodeURIComponent(String(order.userId))}`}
                  className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-[12px] font-semibold text-[#334155] active:scale-[0.97] sm:h-8 sm:text-[11.5px]"
                >
                  <span>Customer</span>
                </Link>
              )}
              <Link
                href="/admin/orders/shipping"
                className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1 rounded-xl border border-[#CFD8E6] bg-[#F3F5F9] px-3 text-[12px] font-semibold text-[#0D1A3D] active:scale-[0.97] sm:h-8 sm:text-[11.5px]"
              >
                <span>Shipping</span>
              </Link>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 print:hidden sm:w-auto">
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

            {nextStep && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingStatusChange(nextStep.key)}
                className="inline-flex h-10 w-full cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:opacity-50 sm:h-9 sm:w-auto"
              >
                <span>Mark {nextStep.label}</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}

            <DropdownMenuPrimitive.Root>
              <DropdownMenuPrimitive.Trigger asChild>
                <button
                  type="button"
                  aria-label="More order actions"
                  className="inline-flex size-10 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-xl border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] active:scale-[0.98] sm:size-9"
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
                  <DropdownMenuPrimitive.Item
                    disabled={downloadingPdf === "invoice"}
                    onSelect={() => void handleDownloadInvoice()}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none transition-colors hover:bg-[#F4F6FA] focus:bg-[#F4F6FA] data-[disabled]:opacity-50"
                  >
                    <Download className="size-3.5 text-[#8E6514]" />
                    <span>
                      {downloadingPdf === "invoice"
                        ? "Preparing invoice..."
                        : "Download Invoice (A5)"}
                    </span>
                  </DropdownMenuPrimitive.Item>
                  <DropdownMenuPrimitive.Item
                    disabled={downloadingPdf === "delivery"}
                    onSelect={() => void handleDownloadDeliverySlip()}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none transition-colors hover:bg-[#F4F6FA] focus:bg-[#F4F6FA] data-[disabled]:opacity-50"
                  >
                    <Truck className="size-3.5 text-sky-700" />
                    <span>
                      {downloadingPdf === "delivery"
                        ? "Preparing slip..."
                        : "Download Delivery Slip (A6)"}
                    </span>
                  </DropdownMenuPrimitive.Item>
                  <DropdownMenuPrimitive.Item
                    onSelect={() =>
                      void copyText(
                        buildOrderMessage(order),
                        "summary",
                        "Order summary copied!"
                      )
                    }
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none transition-colors hover:bg-[#F4F6FA] focus:bg-[#F4F6FA]"
                  >
                    <Copy className="size-3.5 text-[#64748B]" />
                    <span>Copy summary text</span>
                  </DropdownMenuPrimitive.Item>
                  <DropdownMenuPrimitive.Item
                    onSelect={() => {
                      setDocModalMode("print");
                      setDocModalOpen(true);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none transition-colors hover:bg-[#F4F6FA] focus:bg-[#F4F6FA]"
                  >
                    <Printer className="size-3.5 text-[#64748B]" />
                    <span>Print document (80mm / A5 / A4)</span>
                  </DropdownMenuPrimitive.Item>
                  {!isCancelled && (
                    <>
                      <DropdownMenuPrimitive.Separator className="my-1 h-px bg-[#EEF2F7]" />
                      <DropdownMenuPrimitive.Item
                        onSelect={() => setConfirmCancel(true)}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 outline-none transition-colors hover:bg-rose-50 focus:bg-rose-50"
                      >
                        <Ban className="size-3.5" />
                        <span>Cancel Order</span>
                      </DropdownMenuPrimitive.Item>
                    </>
                  )}
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>
          </div>
        </div>
      </div>

      {/* Top-Level Underline Navigation Tabs */}
      <nav aria-label="Order sections" className="border-b border-[#E2E8F0] print:hidden">
        <div className="no-scrollbar -mb-px flex gap-5 overflow-x-auto sm:gap-6">
          {[
            { id: "overview", label: "Overview" },
            { id: "activity", label: `Activity (${timeline.length})` },
            { id: "notes", label: `Notes (${order.paymentNotes.length})` },
          ].map((tab) => {
            const active = leftTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeftTab(tab.id)}
                className={`inline-flex h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center whitespace-nowrap border-b-2 text-[13px] font-semibold transition-colors sm:h-auto sm:pb-3 ${
                  active
                    ? "border-[#0D1A3D] text-[#0D1A3D]"
                    : "border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0D1A3D]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      {leftTab === "overview" && (
      <>
      {/* Quick At-a-Glance Summary Strip */}
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#DCE4F0] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:grid-cols-4">
        <div className="border-b border-r border-[#E8EEF5] bg-[#EEF2F8]/80 p-4 lg:border-b-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#334155]">
            Order Total
          </p>
          <p className="mt-1 font-display text-lg font-bold tracking-[-0.02em] text-[#0A193F] tabular-nums sm:text-xl">
            {formatNaira(order.total)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5B6C84] tabular-nums">
            {order.totalBundles} {order.totalBundles === 1 ? "item" : "items"}
            {order.totalPieces > 0 ? ` · ${order.totalPieces} pcs` : ""}
          </p>
        </div>

        <div className="border-b border-[#E8EEF5] p-4 lg:border-b-0 lg:border-r">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
            Payment
          </p>
          <p
            className={`mt-1 font-display text-base font-bold leading-tight tabular-nums sm:text-[17px] ${
              order.paymentStatus === "Paid"
                ? "text-emerald-700"
                : order.balanceDue > 0 && order.amountPaid > 0
                  ? "text-indigo-700"
                  : "text-[#8E6514]"
            }`}
          >
            {order.paymentStatus === "Paid"
              ? "Paid in full"
              : order.amountPaid > 0
                ? `${formatNaira(order.balanceDue)} due`
                : order.paymentStatus}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#64748B] tabular-nums">
            {order.paymentMethod}
            {order.amountPaid > 0 && order.paymentStatus !== "Paid"
              ? ` · ${formatNaira(order.amountPaid)} paid`
              : ""}
            {" · "}
            <Link
              href={`/admin/payments/${encodeURIComponent(order.id)}`}
              className="font-semibold text-emerald-700 hover:underline print:hidden"
            >
              Manage →
            </Link>
          </p>
        </div>

        <div className="border-r border-[#E8EEF5] p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
            Customer
          </p>
          <p className="mt-1 truncate text-sm font-bold text-[#0D1A3D]">
            {order.customer.name}
          </p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[#64748B]">
            <span className="truncate tabular-nums">
              {order.customer.phone || order.customer.email || roleLabel}
            </span>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                title={`Chat with ${order.customer.name} on WhatsApp`}
                aria-label={`Chat with ${order.customer.name} on WhatsApp`}
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-600 hover:text-white"
              >
                <WhatsAppIcon className="size-2.5" />
              </a>
            )}
          </div>
        </div>

        <div className="p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
            Delivery
          </p>
          <p className="mt-1 truncate text-sm font-bold text-[#0D1A3D]">
            {deliveryTitle}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
            {order.deliveryMethod === "pickup"
              ? "Humaiddan Stores Shop"
              : [
                  order.shippingAddress?.preferredPark,
                  order.shippingAddress?.city,
                  order.shippingAddress?.state,
                ]
                  .filter(Boolean)
                  .join(", ") || "Destination pending"}
          </p>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-[1.48fr_0.92fr]">
        {/* ==================== LEFT COLUMN ==================== */}
        <div className="space-y-6">
          {/* Fulfillment Progress Card (aligned with /admin/orders) */}
          <section className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                  Fulfillment Progress
                </h2>
                {!isCancelled && (
                  <span className="text-xs font-semibold text-[#0D1A3D]">
                    · {currentStepMeta.label} ({currentStepIdx + 1}/5)
                  </span>
                )}
              </div>
              {order.shippedAt && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]">
                  <Truck className="size-3 text-[#526379]" />
                  <span>Shipped {formatShortDate(order.shippedAt)}</span>
                </span>
              )}
            </div>

            {isCancelled ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5">
                <div className="flex items-center gap-2.5 text-rose-800">
                  <Ban className="size-4 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold">This order was cancelled</p>
                    <p className="text-[11px] text-rose-700/80">
                      Stock was returned to inventory. Restoring this order will remove those items from stock again.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingStatusChange("Order Placed")}
                  className="cursor-pointer rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-300 hover:bg-rose-100 print:hidden"
                >
                  Restore Order
                </button>
              </div>
            ) : (
              <>
                {/* Calm monochrome 5-segment progress track */}
                <div className="mt-4 grid grid-cols-5 gap-1.5" aria-hidden="true">
                  {FLOW_STEPS.map((st, idx) => {
                    const done = idx < currentStepIdx;
                    const active = idx === currentStepIdx;
                    return (
                      <span
                        key={`bar-${st.key}`}
                        className={`h-1.5 rounded-full transition-colors ${
                          active
                            ? st.tone.bar
                            : done
                              ? "bg-[#9AA9BD]"
                              : "bg-[#E5EBF3]"
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {FLOW_STEPS.map((st, idx) => {
                    const Icon = st.icon;
                    const done = currentStepIdx > idx;
                    const active = currentStepIdx === idx;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        disabled={busy || active}
                        onClick={() => setPendingStatusChange(st.key)}
                        className={`group flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors active:scale-[0.98] disabled:cursor-default ${
                          active
                            ? st.tone.card
                            : done
                              ? "border-[#DCE3EE] bg-[#F6F8FB] text-[#334155] hover:border-[#B6C4D8] hover:bg-white"
                              : "border-[#E9EEF5] bg-white text-[#94A3B8] hover:border-[#CBD5E1] hover:text-[#0D1A3D]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className={`flex size-7 items-center justify-center rounded-lg ${
                              active
                                ? st.tone.icon
                                : done
                                  ? "bg-[#E5EBF3] text-[#0D1A3D]"
                                  : "bg-[#F8FAFC] text-[#94A3B8] ring-1 ring-inset ring-[#E9EEF5] group-hover:text-[#0D1A3D]"
                            }`}
                          >
                            {done ? (
                              <Check className="size-3.5" strokeWidth={2.5} />
                            ) : (
                              <Icon className="size-3.5" strokeWidth={1.9} />
                            )}
                          </span>
                          <span
                            className={`text-[10px] font-semibold tabular-nums ${
                              active ? st.tone.counter : done ? "text-[#64748B]" : "text-[#CBD5E1]"
                            }`}
                          >
                            {idx + 1}/5
                          </span>
                        </div>
                        <div>
                          <p
                            className={`text-[11.5px] font-semibold leading-tight ${
                              active ? st.tone.label : done ? "text-[#0D1A3D]" : "text-[#64748B] group-hover:text-[#0D1A3D]"
                            }`}
                          >
                            {st.label}
                          </p>
                          <p
                            className={`mt-0.5 text-[10px] leading-snug ${
                              active ? st.tone.hint : done ? "text-[#64748B]" : "text-[#94A3B8]"
                            }`}
                          >
                            {st.hint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* Ordered Items & Cart Summary Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F7] px-6 py-4">
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Ordered Items
              </h2>
              <span className="rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A607A] tabular-nums">
                {order.items.length} {order.items.length === 1 ? "item" : "items"} ·{" "}
                {order.totalBundles} {order.totalBundles === 1 ? "item" : "items"}
                {order.totalPieces > 0 ? ` · ${order.totalPieces} pcs` : ""}
              </span>
            </div>

            {/* Desktop Striped Items Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th
                      scope="col"
                      className="py-3 pl-6 pr-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                    >
                      Item
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                    >
                      Qty
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                    >
                      Unit Price
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                    >
                      Line Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {order.items.map((item, idx) => {
                    const unitMeta = getUnitMeta(item);
                    const perPiecePrice = unitMeta.showPerPiece && item.bundleSize > 0
                      ? Math.round(item.unitPrice / item.bundleSize)
                      : 0;
                    const thumbContent = item.image ? (
                      <Image
                        src={getCloudinaryUrl(item.image, "thumb")}
                        alt={item.name}
                        fill
                        sizes="56px"
                        className="object-cover object-[50%_18%]"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-[#94A3B8]">
                        <Package className="size-4" strokeWidth={1.5} />
                      </span>
                    );
                    return (
                      <tr
                        key={`${item.productId || item.sku || item.name}-${idx}`}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-3.5 pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            {item.slug ? (
                              <Link
                                href={`/products/${encodeURIComponent(item.slug)}`}
                                target="_blank"
                                className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/8 transition-opacity hover:opacity-90"
                              >
                                {thumbContent}
                              </Link>
                            ) : (
                              <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/8">
                                {thumbContent}
                              </div>
                            )}
                            <div className="min-w-0">
                              {item.slug ? (
                                <Link
                                  href={`/products/${encodeURIComponent(item.slug)}`}
                                  target="_blank"
                                  className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[#0D1A3D] transition-colors hover:text-[#22417E]"
                                >
                                  {item.name}
                                </Link>
                              ) : (
                                <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[#0D1A3D]">
                                  {item.name}
                                </p>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                                {item.sku && (
                                  <span className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                                    {item.sku}
                                  </span>
                                )}
                                <span>
                                  {unitMeta.type === "piece"
                                    ? "Single piece"
                                    : unitMeta.type === "bale"
                                      ? unitMeta.baleSizeLabel
                                        ? `Bale · ${unitMeta.baleSizeLabel}`
                                        : "Whole bale"
                                      : `${item.bundleSize} pieces/bundle${perPiecePrice > 0 ? ` · ${formatNaira(perPiecePrice)}/piece` : ""}`}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-center align-middle">
                          <span className="inline-flex min-w-[30px] items-center justify-center rounded-full border border-[#E5EBF3] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569]">
                            {item.qty}
                          </span>
                          <p className="mt-0.5 text-[10.5px] text-[#94A3B8]">
                            {unitMeta.type === "bale"
                              ? item.qty === 1 ? "bale" : "bales"
                              : `${unitMeta.type === "piece" ? item.qty : item.totalPieces} pcs`}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle text-xs font-normal text-[#64748B]">
                          {formatNaira(item.unitPrice)}
                          <span className="block text-[10.5px] text-[#94A3B8]">
                            / {unitMeta.labelLower}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right align-middle font-sans text-[14px] font-semibold tracking-[-0.015em] text-[#334155]">
                          {formatNaira(item.lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Item Cards */}
            <ul className="divide-y divide-[#E8EEF5] sm:hidden">
              {order.items.map((item, idx) => {
                const thumbContent = item.image ? (
                  <Image
                    src={getCloudinaryUrl(item.image, "thumb")}
                    alt={item.name}
                    fill
                    sizes="60px"
                    className="object-cover object-[50%_18%]"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-[#94A3B8]">
                    <Package className="size-5" strokeWidth={1.5} />
                  </span>
                );
                return (
                  <li
                    key={`m-${item.productId || item.sku || item.name}-${idx}`}
                    className="flex items-start gap-3.5 px-4 py-3.5 odd:bg-white even:bg-[#F8FAFC]"
                  >
                    <div className="relative h-[74px] w-[56px] shrink-0 overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/8">
                      {thumbContent}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[#0D1A3D]">
                        {item.name}
                      </p>
                      <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                        {getUnitMeta(item).formatLineMeta(item.qty)} · {formatNaira(item.unitPrice)}/{getUnitMeta(item).shortLabel}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2 tabular-nums">
                        {item.sku ? (
                          <span className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                            {item.sku}
                          </span>
                        ) : (
                          <span />
                        )}
                        <p className="font-sans text-[14.5px] font-bold text-[#0D1A3D]">
                          {formatNaira(item.lineTotal)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Order Summary Totals */}
            <div className="border-t border-[#E5EBF3] bg-[#F8FAFC] px-6 py-5">
              <dl className="ml-auto max-w-sm space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between text-[#64748B]">
                  <dt>
                    Subtotal ({order.totalBundles} {order.totalBundles === 1 ? "item" : "items"})
                  </dt>
                  <dd className="font-medium text-[#475569]">
                    {formatNaira(order.subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#64748B]">
                  <dt>Delivery ({deliveryTitle})</dt>
                  <dd className="font-medium text-[#475569]">
                    {order.deliveryFee > 0 ? formatNaira(order.deliveryFee) : "Free"}
                  </dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <dt>
                      Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                    </dt>
                    <dd className="font-medium">-{formatNaira(order.discount)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-xl border border-[#CBD7EA] border-l-[3px] border-l-[#1E3A8A] bg-[#EEF2F8] px-4 py-3">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#334155]">
                    Order Total
                  </dt>
                  <dd className="font-display text-xl font-bold tracking-[-0.02em] text-[#0A193F]">
                    {formatNaira(order.total)}
                  </dd>
                </div>
                {order.paymentStatus === "Paid" ? (
                  <div className="flex items-center justify-between text-emerald-700">
                    <dt className="font-medium">Paid in full</dt>
                    <dd className="font-semibold">{formatNaira(order.total)}</dd>
                  </div>
                ) : order.amountPaid > 0 ? (
                  <>
                    <div className="flex items-center justify-between text-emerald-700">
                      <dt>Amount paid</dt>
                      <dd className="font-semibold">{formatNaira(order.amountPaid)}</dd>
                    </div>
                    <div className="flex items-center justify-between text-indigo-700">
                      <dt className="font-semibold">Balance due</dt>
                      <dd className="font-display text-sm font-bold">
                        {formatNaira(order.balanceDue)}
                      </dd>
                    </div>
                  </>
                ) : null}
                <div className="pt-2 print:hidden">
                  <Link
                    href={`/admin/payments/${encodeURIComponent(order.id)}`}
                    className="inline-flex w-full items-center justify-between rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                  >
                    <span>
                      View full payment details
                      {Array.isArray(order.payments) && order.payments.length > 0
                        ? ` (${order.payments.length})`
                        : ""}
                    </span>
                    <ArrowRight className="size-3.5 text-[#64748B]" />
                  </Link>
                </div>
              </dl>
            </div>
          </section>
        </div>

        {/* ==================== RIGHT SIDEBAR ==================== */}
        <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          {/* Customer Card */}
          <section className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                Customer
              </h2>
              <span className="rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#4A607A]">
                {roleLabel}
              </span>
            </div>

            <div className="mt-4 flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-sm font-semibold text-[#EAD08B]">
                {getInitials(order.customer.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#0D1A3D]">
                  {order.customer.name}
                </p>
                {order.customer.businessName && (
                  <p className="truncate text-xs text-[#5B6C84]">
                    {order.customer.businessName}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Ordered via {sourceMeta.label}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-[#EEF2F7] pt-3.5 text-xs">
              {(() => {
                const rawChunks = [];
                if (order.customer?.phone) rawChunks.push(String(order.customer.phone));
                if (order.customer?.altPhone) rawChunks.push(String(order.customer.altPhone));
                if (order.shippingAddress?.phone) rawChunks.push(String(order.shippingAddress.phone));
                if (order.shippingAddress?.altPhone) rawChunks.push(String(order.shippingAddress.altPhone));
                const notes = String(order.shippingAddress?.notes || "");
                const altMatch = notes.match(/alt(?:\s+phone)?\s*[:=-]\s*([^·;\n]+)/i);
                if (altMatch?.[1]) rawChunks.push(altMatch[1]);

                const seen = new Set();
                const phones = [];
                for (const chunk of rawChunks) {
                  for (const part of chunk.split(/[,;/|\n]+/)) {
                    const cleaned = part.trim();
                    const digits = cleaned.replace(/\D/g, "");
                    if (digits.length < 7 || seen.has(digits)) continue;
                    seen.add(digits);
                    phones.push({
                      display: cleaned,
                      tel: `tel:${cleaned.replace(/[^\d+]/g, "")}`,
                      wa: toWhatsAppHref(cleaned),
                    });
                  }
                }

                return phones.map((ph, idx) => (
                  <div
                    key={`cust-ph-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="min-w-0 font-semibold text-[#0D1A3D] tabular-nums">
                      {ph.display}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5 print:hidden">
                      <a
                        href={ph.tel}
                        title={`Call ${ph.display}`}
                        aria-label={`Call ${ph.display}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FC] px-2.5 py-1 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] transition-colors hover:bg-[#0D1A3D] hover:text-white hover:ring-[#0D1A3D]"
                      >
                        <Phone className="size-3" />
                        <span>Call</span>
                      </a>
                      {ph.wa && (
                        <a
                          href={ph.wa}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`WhatsApp ${ph.display}`}
                          aria-label={`WhatsApp ${ph.display}`}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 transition-colors hover:bg-emerald-600 hover:text-white hover:ring-emerald-600"
                        >
                          <WhatsAppIcon className="size-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                ));
              })()}
              {order.customer.email && (
                <a
                  href={`mailto:${order.customer.email}`}
                  className="flex items-center gap-2 text-[#475569] hover:text-[#0D1A3D] hover:underline"
                >
                  <Mail className="size-3.5 shrink-0 text-[#64748B]" />
                  <span className="truncate">{order.customer.email}</span>
                </a>
              )}
            </div>

            {order.userId && (
              <Link
                href={`/admin/customers/${encodeURIComponent(String(order.userId))}`}
                className="mt-4 flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-[#FAFBFD] text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F7FC] print:hidden"
              >
                <UserIcon className="size-3.5" />
                <span>View Customer Profile</span>
              </Link>
            )}
          </section>

          {/* Elevated Delivery Details Card (Directly After Customer) */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] bg-[#FAFBFD] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                    order.deliveryMethod === "pickup"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                      : order.deliveryMethod === "park"
                        ? "bg-[#FEF8EA] text-[#9A7218] ring-[#E9D5A1]"
                        : "bg-sky-50 text-sky-700 ring-sky-200/80"
                  }`}
                >
                  <DeliveryIcon className="size-4" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#5B6C84]">
                    Delivery Details
                  </h2>
                  <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                    {deliveryTitle}
                  </p>
                </div>
              </div>
              {!editingDelivery && (
                <button
                  type="button"
                  onClick={startEditDelivery}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] print:hidden"
                >
                  <Pencil className="size-2.5" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <div className="p-5">
              {editingDelivery ? (
                <form onSubmit={handleSaveDelivery} className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {DELIVERY_OPTIONS.map(({ id: mId, label, icon: Icon }) => {
                      const active = deliveryDraft.deliveryMethod === mId;
                      return (
                        <button
                          key={mId}
                          type="button"
                          onClick={() =>
                            setDeliveryDraft((prev) => ({
                              ...prev,
                              deliveryMethod: mId,
                              deliveryFee: mId === "pickup" ? "0" : prev.deliveryFee,
                            }))
                          }
                          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[10.5px] font-semibold transition-colors ${
                            active
                              ? "border-[#0D1A3D] bg-[#EEF2FA] text-[#0D1A3D]"
                              : "border-[#DCE3EE] bg-white text-[#526379] hover:border-[#9EB0C8]"
                          }`}
                        >
                          <Icon className="size-3.5" />
                          <span className="truncate">{label.split(" ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {deliveryDraft.deliveryMethod !== "pickup" && (
                    <>
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <label className="text-[10.5px] font-semibold text-[#5B6C84]">
                            State / City
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {QUICK_STATES.map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setDeliveryDraft((prev) => ({ ...prev, state: st }))
                                }
                                className={`cursor-pointer rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${
                                  deliveryDraft.state === st
                                    ? "bg-[#0D1A3D] text-white"
                                    : "bg-[#F4F7FC] text-[#526379]"
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="mt-1">
                          <StateCitySelect
                            size="sm"
                            value={deliveryDraft.state}
                            onChange={(val) =>
                              setDeliveryDraft((prev) => ({ ...prev, state: val }))
                            }
                            placeholder="Select state or city…"
                          />
                        </div>
                      </div>

                      {deliveryDraft.deliveryMethod === "park" ? (
                        <div>
                          <label className="block text-[10.5px] font-semibold text-[#5B6C84]">
                            Preferred Park / Terminal
                          </label>
                          <input
                            type="text"
                            value={deliveryDraft.preferredPark}
                            onChange={(e) =>
                              setDeliveryDraft((prev) => ({
                                ...prev,
                                preferredPark: e.target.value,
                              }))
                            }
                            placeholder="e.g. Ojota, Berger, Mile 2"
                            className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-9 sm:rounded-lg sm:text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[10.5px] font-semibold text-[#5B6C84]">
                            Street Address / Landmark
                          </label>
                          <input
                            type="text"
                            value={deliveryDraft.street}
                            onChange={(e) =>
                              setDeliveryDraft((prev) => ({ ...prev, street: e.target.value }))
                            }
                            placeholder="e.g. 14 Allen Avenue, Ikeja"
                            className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-9 sm:rounded-lg sm:text-xs"
                          />
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <label className="text-[10.5px] font-semibold text-[#5B6C84]">
                            Delivery Fee (₦)
                          </label>
                          <div className="flex gap-1">
                            {QUICK_FEES.map((qf) => (
                              <button
                                key={qf.label}
                                type="button"
                                onClick={() =>
                                  setDeliveryDraft((prev) => ({
                                    ...prev,
                                    deliveryFee: qf.value,
                                  }))
                                }
                                className="cursor-pointer rounded-full bg-[#F4F7FC] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#526379] hover:text-[#0D1A3D]"
                              >
                                {qf.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatWithCommas(deliveryDraft.deliveryFee)}
                          onChange={(e) =>
                            setDeliveryDraft((prev) => ({
                              ...prev,
                              deliveryFee: stripDigits(e.target.value),
                            }))
                          }
                          placeholder="0"
                          className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-9 sm:rounded-lg sm:text-xs"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[#5B6C84]">
                      Delivery Note (optional)
                    </label>
                    <input
                      type="text"
                      value={deliveryDraft.notes}
                      onChange={(e) =>
                        setDeliveryDraft((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      placeholder="e.g. Call buyer 30 mins before arrival"
                      className="mt-1 h-9 w-full rounded-lg border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingDelivery(false)}
                      className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#526379]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-50"
                    >
                      {busy ? "Saving..." : "Save Delivery"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {/* Fee & Dispatch Status Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                      Fee: {order.deliveryFee > 0 ? formatNaira(order.deliveryFee) : "Free"}
                    </span>
                    {order.shippedAt ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200">
                        <Truck className="size-3" />
                        <span>Shipped {formatShortDate(order.shippedAt)}</span>
                      </span>
                    ) : order.deliveryMethod === "park" ? (
                      <span className="inline-flex items-center rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                        Tue &amp; Fri dispatch
                      </span>
                    ) : null}
                  </div>

                  {/* Destination Readout */}
                  <div className="space-y-1.5 text-xs text-[#475569]">
                    {order.deliveryMethod === "pickup" ? (
                      <>
                        <p className="text-[13.5px] font-semibold text-[#0D1A3D]">
                          Humaiddan Stores Shop
                        </p>
                        <p className="text-[11.5px] text-[#64748B]">
                          Collection hours: Mon-Fri, 9:00 AM-6:00 PM
                        </p>
                      </>
                    ) : (
                      <>
                        {order.shippingAddress.preferredPark && (
                          <p className="inline-flex items-center gap-1.5 rounded-lg bg-[#FEF8EA] px-2.5 py-1 text-xs font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                            <MapPin className="size-3.5 shrink-0" />
                            <span>Park: {order.shippingAddress.preferredPark}</span>
                          </p>
                        )}
                        {order.shippingAddress.street && (
                          <p className="text-[13px] font-medium leading-snug text-[#0D1A3D]">
                            {order.shippingAddress.street}
                          </p>
                        )}
                        {(order.shippingAddress.city || order.shippingAddress.state) && (
                          <p className="text-xs font-medium text-[#5B6C84]">
                            {[order.shippingAddress.city, order.shippingAddress.state]
                              .filter((v, i, arr) => v && arr.indexOf(v) === i)
                              .join(", ")}
                          </p>
                        )}
                        {!order.shippingAddress.preferredPark &&
                          !order.shippingAddress.street &&
                          !order.shippingAddress.city &&
                          !order.shippingAddress.state && (
                            <p className="text-xs italic text-[#94A3B8]">
                              No address added yet. Click Edit to fill in delivery details.
                            </p>
                          )}
                      </>
                    )}
                  </div>

                  {order.shippingAddress.notes && (
                    <div className="rounded-xl border-l-2 border-[#C9A24B] bg-[#FAF8F4] px-3 py-2 text-[11.5px] leading-relaxed text-[#475569]">
                      <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#9A7A2E]">
                        Note
                      </span>
                      <span>{order.shippingAddress.notes}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Compact Payment Summary Card (Full payment controls live on /admin/payments/[id]) */}
          <section className="overflow-hidden rounded-2xl border border-[#DCE8E1] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#E3EDE7] bg-[#F5F9F7] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-emerald-700" strokeWidth={1.85} />
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-emerald-900">
                  Payment
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${payStyle.pill}`}
              >
                <span className={`size-1.5 rounded-full ${payStyle.dot}`} />
                {order.paymentStatus}
              </span>
            </div>

            <div className="space-y-3.5 p-5">
              <div className="flex items-end justify-between gap-3 tabular-nums">
                <div>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    {order.balanceDue > 0 ? "Balance Due" : "Paid in Full"}
                  </p>
                  <p
                    className={`mt-0.5 font-display text-xl font-bold tracking-[-0.02em] ${
                      order.balanceDue > 0 ? "text-[#855D14]" : "text-emerald-700"
                    }`}
                  >
                    {order.balanceDue > 0
                      ? formatNaira(order.balanceDue)
                      : formatNaira(order.amountPaid || order.total)}
                  </p>
                </div>
                <div className="text-right text-[11px] text-[#64748B]">
                  <p className="font-semibold text-[#0D1A3D]">{order.paymentMethod}</p>
                  <p>of {formatNaira(order.total)}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${payStyle.bar}`}
                    style={{ width: `${paidPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
                  <span>{formatNaira(order.amountPaid)} paid ({paidPercent}%)</span>
                  {order.paidAt && <span>{formatShortDate(order.paidAt)}</span>}
                </div>
              </div>

              {(order.transferReference || order.receipt?.publicId) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6ECF4] bg-[#FAFBFD] px-3 py-2 text-[11px]">
                  <span className="truncate font-mono text-[#334155]">
                    {order.transferReference || "Receipt attached"}
                  </span>
                  {order.receipt?.publicId && (
                    <button
                      type="button"
                      disabled={openingReceipt}
                      onClick={handleViewReceipt}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-emerald-700 hover:underline print:hidden"
                    >
                      <ExternalLink className="size-3" />
                      <span>{openingReceipt ? "Opening..." : "View receipt"}</span>
                    </button>
                  )}
                </div>
              )}

              {(order.paymentStatus === "Refund Pending" ||
                order.paymentStatus === "Partially Refunded" ||
                (order.status === "Cancelled" &&
                  (order.amountPaid > 0 ||
                    ["Verified", "Part Payment", "Paid"].includes(order.paymentStatus)))) &&
                order.paymentStatus !== "Refunded" && (
                  <button
                    type="button"
                    onClick={() => setRefundModalOpen(true)}
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 print:hidden"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>
                      {order.paymentStatus === "Partially Refunded"
                        ? "Issue Remaining Refund"
                        : order.refund?.status === "waived"
                          ? "Issue Refund Anyway"
                          : "Process Refund"}
                    </span>
                  </button>
                )}

              {(order.refund?.status === "partial" ||
                order.refund?.status === "completed" ||
                order.refund?.status === "waived") && (
                <div className="rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] px-3 py-2.5 text-[11px] text-[#475569]">
                  {order.refund.status === "waived" ? (
                    <p className="font-semibold text-[#0D1A3D]">Cancelled with no refund</p>
                  ) : (
                    <p className="font-semibold text-rose-700 tabular-nums">
                      {order.refund.status === "completed" ? "Fully refunded" : "Partially refunded"}:{" "}
                      {formatNaira(order.refund.amount)}
                      {order.refund.method ? ` · ${order.refund.method}` : ""}
                    </p>
                  )}
                  {order.refund.reference && (
                    <p className="mt-0.5 font-mono text-[10.5px] text-[#64748B]">
                      Ref: {order.refund.reference}
                    </p>
                  )}
                  {order.refund.reason && (
                    <p className="mt-0.5 text-[#5B6C84]">{order.refund.reason}</p>
                  )}
                </div>
              )}

              <Link
                href={`/admin/payments/${encodeURIComponent(order.id)}`}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800 print:hidden"
              >
                <span>Manage payment</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
      </>
      )}

      {leftTab === "activity" && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(13,26,61,0.03)]">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
              Order Activity
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              {timeline.length} {timeline.length === 1 ? "event" : "events"}
            </span>
          </div>
          {timeline.length === 0 ? (
            <p className="text-sm text-[#64748B]">No activity recorded for this order yet.</p>
          ) : (
            <ol className="relative space-y-5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-[#E5EBF3]">
              {timeline.map((act, idx) => {
                const meta = ACTIVITY_META[act.type] || ACTIVITY_META.status;
                const Icon = meta.icon;
                return (
                  <li key={act._id || `act-${idx}`} className="relative flex items-start gap-3.5 pl-0.5">
                    <span className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${meta.badge}`}>
                      <Icon className="size-3.5" strokeWidth={1.9} />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <p className="text-[13px] font-semibold text-[#0D1A3D]">{act.title}</p>
                        <time className="text-[11px] text-[#64748B] tabular-nums">{formatDateTime(act.createdAt)}</time>
                      </div>
                      {act.detail && (
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#475569]">
                          {act.detail}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-[#94A3B8]">
                        by <span className="font-medium text-[#64748B]">{act.actorName || "System"}</span>
                        {act.createdAt ? ` · ${formatRelativeTime(act.createdAt)}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      {leftTab === "notes" && (
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#0D1A3D]">Internal Notes</h2>
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#475569]">
              Staff only
            </span>
          </div>
          <form onSubmit={handleAddNote} className="flex items-center gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Write a note for your team..."
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-sm"
            />
            <button
              type="submit"
              disabled={busy || !noteInput.trim()}
              className="inline-flex h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] active:scale-[0.97] disabled:opacity-40 sm:h-10"
            >
              <Send className="size-3.5" />
              <span>Save note</span>
            </button>
          </form>
          {order.paymentNotes.length === 0 ? (
            <p className="mt-5 text-sm text-[#64748B]">No internal notes yet.</p>
          ) : (
            <ul className="mt-5 space-y-2.5">
              {[...order.paymentNotes]
                .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
                .map((n, idx) => (
                  <li
                    key={n._id || `note-${idx}`}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm"
                  >
                    <p className="leading-relaxed text-[#1E293B]">{n.text}</p>
                    <p className="mt-1.5 text-[11px] font-medium text-[#64748B]">
                      {n.authorName || "Admin"}
                      {n.createdAt ? ` · ${formatRelativeTime(n.createdAt)}` : ""}
                    </p>
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      {/* Cancel Order Confirmation Modal (opened from top ... menu) */}
      <DialogPrimitive.Root
        open={confirmCancel}
        onOpenChange={(nextOpen) => {
          if (!busy) {
            setConfirmCancel(nextOpen);
            if (!nextOpen) {
              setCancelReason("");
              setRefundDecision("pending");
              setRefundBankDetails("");
            }
          }
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,470px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-6">
            {(() => {
              const hasPaidOrVerified =
                ["Verified", "Part Payment", "Paid"].includes(order.paymentStatus) ||
                Number(order.amountPaid || 0) > 0;
              const paidDisplay =
                order.amountPaid > 0 ? order.amountPaid : order.total;
              return (
                <>
                  <DialogPrimitive.Title className="font-display text-lg font-bold text-[#0D1A3D]">
                    Cancel order {order.id}?
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-1.5 text-xs leading-relaxed text-[#5B6C84]">
                    {hasPaidOrVerified
                      ? "Payment has already been verified or received for this order. Choose whether a refund should be issued."
                      : "This keeps the order record, cancels the awaiting payment automatically, and returns any deducted items back to stock."}
                  </DialogPrimitive.Description>

                  {hasPaidOrVerified && (
                    <div className="mt-4 space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                        Refund Decision ({formatNaira(paidDisplay)} received)
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setRefundDecision("pending")}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                            refundDecision === "pending"
                              ? "border-amber-400 bg-amber-50/70 ring-1 ring-amber-300"
                              : "border-[#DCE3EE] bg-white hover:border-[#94A3B8]"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#0D1A3D]">
                            Issue a refund
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-[#5B6C84]">
                            Marks payment as Refund Pending (full or partial later)
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRefundDecision("none")}
                          className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                            refundDecision === "none"
                              ? "border-[#0D1A3D] bg-[#F4F6FC] ring-1 ring-[#0D1A3D]/25"
                              : "border-[#DCE3EE] bg-white hover:border-[#94A3B8]"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#0D1A3D]">
                            No refund
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-[#5B6C84]">
                            Keep payment record without issuing a refund
                          </p>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                        Reason for cancellation
                        {hasPaidOrVerified && refundDecision === "pending" && (
                          <span className="text-rose-600"> *</span>
                        )}
                      </span>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder={
                          hasPaidOrVerified && refundDecision === "pending"
                            ? "e.g. Out of stock, customer requested cancellation..."
                            : "Optional note on why this order was cancelled..."
                        }
                        className="w-full resize-none rounded-xl border border-[#D4DDE9] bg-white px-3 py-2.5 text-base leading-relaxed text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none sm:py-2 sm:text-xs"
                      />
                    </label>

                    {hasPaidOrVerified && refundDecision === "pending" && (
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                          Customer Bank Details (Optional)
                        </span>
                        <input
                          type="text"
                          maxLength={300}
                          value={refundBankDetails}
                          onChange={(e) => setRefundBankDetails(e.target.value)}
                          placeholder="Bank name · Account number · Account name"
                          className="h-11 w-full rounded-xl border border-[#D4DDE9] bg-white px-3 text-base text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none sm:h-10 sm:text-xs"
                        />
                      </label>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmCancel(false)}
                      className="inline-flex h-9 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D]"
                    >
                      Keep order
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          hasPaidOrVerified &&
                          refundDecision === "pending" &&
                          cancelReason.trim().length < 2
                        ) {
                          toast.error("Please enter a reason for the refund.");
                          return;
                        }
                        const payload = {
                          status: "Cancelled",
                          ...(cancelReason.trim() ? { cancelReason: cancelReason.trim() } : {}),
                          ...(hasPaidOrVerified
                            ? {
                                refundDecision,
                                ...(refundDecision === "pending" && refundBankDetails.trim()
                                  ? { refundBankDetails: refundBankDetails.trim() }
                                  : {}),
                              }
                            : {}),
                        };
                        const ok = await patchOrder(
                          payload,
                          hasPaidOrVerified
                            ? refundDecision === "pending"
                              ? "Order cancelled · Refund pending"
                              : "Order cancelled · No refund"
                            : "Order & payment cancelled"
                        );
                        if (ok) {
                          setConfirmCancel(false);
                          setCancelReason("");
                          setRefundDecision("pending");
                          setRefundBankDetails("");
                        }
                      }}
                      className="inline-flex h-9 cursor-pointer items-center rounded-full bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {busy ? "Cancelling..." : "Confirm cancel"}
                    </button>
                  </div>
                </>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <ProcessRefundModal
        open={refundModalOpen}
        onOpenChange={setRefundModalOpen}
        order={order}
        getToken={getValidAccessToken}
        onRefunded={(updatedRaw) => {
          setOrder(normalizeOrder(updatedRaw, true));
        }}
      />

      {/* ==================== CONFIRM STATUS CHANGE MODAL ==================== */}
      <DialogPrimitive.Root
        open={Boolean(pendingStatusChange)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !busy) setPendingStatusChange(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(92vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            <div className="bg-[#0D1A3D] px-5 py-4 text-white">
              <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                Confirm Status Update
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-white/70">
                Order {order.id} · {order.customer.name}
              </DialogPrimitive.Description>
            </div>
            <div className="space-y-4 p-5">
              <div className="flex items-center justify-center gap-3 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] px-4 py-3.5 text-xs font-semibold">
                <span className="rounded-full bg-white px-3 py-1 text-[#526379] ring-1 ring-inset ring-[#DCE3EE]">
                  {getOrderStatusLabel(order.status)}
                </span>
                <ArrowRight className="size-4 text-[#94A3B8]" />
                <span className="rounded-full bg-[#0D1A3D] px-3 py-1 text-white">
                  {getOrderStatusLabel(pendingStatusChange)}
                </span>
              </div>

              {isMovingBackward && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>
                    You are moving this order backward from{" "}
                    <strong>{getOrderStatusLabel(order.status)}</strong> to{" "}
                    <strong>{getOrderStatusLabel(pendingStatusChange)}</strong>.
                  </span>
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#526379]">
                {isCancelled && pendingStatusChange !== "Cancelled"
                  ? "Restoring this cancelled order will deduct its items back from inventory (or stop with an error if any item is out of stock)."
                  : pendingStatusChange === "Dispatched"
                    ? "This will record today's shipping date, log the event in Order Activity, and email the customer if an email address is on file."
                    : pendingStatusChange === "Delivered"
                      ? "Confirm that the customer has received this order in good condition."
                      : "This change will be saved directly to Order Activity."}
              </p>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outlineWhite"
                  shape="pill"
                  disabled={busy}
                  onClick={() => setPendingStatusChange(null)}
                  className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
                >
                  Cancel
                </Button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmStatusChange()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-50"
                >
                  <Check className="size-3.5" />
                  <span>
                    {busy ? "Updating..." : `Move to ${getOrderStatusLabel(pendingStatusChange)}`}
                  </span>
                </button>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* ==================== CONFIRM FULL PAYMENT MODAL ==================== */}
      <DialogPrimitive.Root
        open={confirmPaidOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !busy) setConfirmPaidOpen(false);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(92vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            <div className="bg-emerald-700 px-5 py-4 text-white">
              <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                Confirm Full Payment
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-emerald-100">
                Please double-check the transfer before marking paid.
              </DialogPrimitive.Description>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-emerald-800">
                  Total Received
                </p>
                <p className="mt-1 font-display text-3xl font-bold tracking-[-0.025em] text-[#0D1A3D] tabular-nums">
                  {formatNaira(order.total)}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {order.id} · {order.customer.name} · {order.paymentMethod}
                </p>
                {order.transferReference && (
                  <p className="mt-1.5 inline-block rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-emerald-200">
                    Ref: {order.transferReference}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outlineWhite"
                  shape="pill"
                  disabled={busy}
                  onClick={() => setConfirmPaidOpen(false)}
                  className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
                >
                  Cancel
                </Button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmFullPayment()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>{busy ? "Saving..." : "Yes, Mark Fully Paid"}</span>
                </button>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <OrderDocumentModal
        open={docModalOpen}
        onOpenChange={setDocModalOpen}
        orders={order ? [order] : []}
        defaultTab={String(order?.paymentStatus || "").toLowerCase() === "paid" ? "receipt" : "invoice"}
        defaultMode={docModalMode}
        defaultFormat="80mm"
        customMessageText={order ? buildOrderMessage(order) : ""}
      />
    </div>
    </>
  );
}
