"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Landmark,
  MapPin,
  Minus,
  Package,
  Phone,
  PieChart,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UploadCloud,
  Wallet,
  X,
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
import { formatNaira } from "@/lib/format";
import {
  getBundleSize,
  getMinOrderQtyForRole,
  getUnitMeta,
  getUnitPriceForRole,
} from "@/services";
import { CustomerLookupInput } from "@/components/admin/CustomerLookupInput";
import { StateCitySelect } from "@/components/admin/StateCitySelect";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

const STEPS = [
  { id: 1, title: "Items", short: "Items" },
  { id: 2, title: "Customer", short: "Buyer" },
  { id: 3, title: "Delivery", short: "Delivery" },
  { id: 4, title: "Payment", short: "Payment" },
];

const ORDER_CHANNELS = [
  { id: "whatsapp", label: "WhatsApp", hint: "Order received on WhatsApp chat", icon: WhatsAppIcon },
  { id: "walkin", label: "Walk-in", hint: "Customer buying in person at the warehouse", icon: Store },
  { id: "phone", label: "Phone Call", hint: "Order placed over a phone call", icon: Phone },
  { id: "admin", label: "Other", hint: "Manual order entered by admin", icon: Package },
];

const DELIVERY_OPTIONS = [
  {
    id: "pickup",
    label: "Shop Pickup",
    hint: "Humaiddan Stores Shop · Free",
    icon: MapPin,
  },
  {
    id: "dispatch",
    label: "Dispatch Rider",
    hint: "Doorstep delivery · Lagos & environs",
    icon: Bike,
  },
  {
    id: "park",
    label: "Park Delivery",
    hint: "Interstate waybill · Tue & Fri",
    icon: Truck,
  },
];

const QUICK_STATES = ["Lagos", "Ogun", "Abuja", "Ibadan", "Port Harcourt"];
const QUICK_FEES = [
  { label: "Free", value: "" },
  { label: "₦3,000", value: "3000" },
  { label: "₦5,000", value: "5000" },
  { label: "₦8,000", value: "8000" },
  { label: "₦12,000", value: "12000" },
];

const PAYMENT_STATUS_OPTIONS = [
  {
    id: "Awaiting Verification",
    label: "Awaiting",
    hint: "Transfer not confirmed yet",
    icon: Clock,
    activeCard: "border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/25",
    activeIcon: "bg-amber-500 text-white",
    activeText: "text-amber-900",
  },
  {
    id: "Verified",
    label: "Verified",
    hint: "Slip checked, pending settle",
    icon: ShieldCheck,
    activeCard: "border-sky-600 bg-sky-50/70 ring-1 ring-sky-500/25",
    activeIcon: "bg-sky-600 text-white",
    activeText: "text-sky-900",
  },
  {
    id: "Part Payment",
    label: "Part Payment",
    hint: "Deposit paid, balance due",
    icon: PieChart,
    activeCard: "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/25",
    activeIcon: "bg-indigo-600 text-white",
    activeText: "text-indigo-900",
  },
  {
    id: "Paid",
    label: "Fully Paid",
    hint: "Full payment received",
    icon: CheckCircle2,
    activeCard: "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/25",
    activeIcon: "bg-emerald-600 text-white",
    activeText: "text-emerald-900",
  },
];

const PAYMENT_METHODS = [
  { id: "Bank Transfer", label: "Bank Transfer", icon: Landmark },
  { id: "POS", label: "POS", icon: CreditCard },
  { id: "Cash", label: "Cash", icon: Banknote },
  { id: "Deposit", label: "Deposit", icon: Wallet },
];

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(val) {
  const d = stripDigits(val);
  if (!d) return "";
  return Number(d).toLocaleString("en-NG");
}

function normalizeText(s = "") {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses natural WhatsApp shorthand lines like:
 * - "pat pat 2"
 * - "adult jeans x3"
 * - "drs-001 1"
 * - "2 boys two piece"
 * - "pat pat - 4"
 */
function parseShorthandLine(rawLine) {
  const line = String(rawLine || "").trim();
  if (!line) return null;

  let qty = 1;
  let term = line;

  const trailing = line.match(/^(.*?)(?:\s*(?:x|×|-|:)\s*|\s+)(\d+)\s*(?:bales?|bundles?|pcs?|b)?$/i);
  const leading = line.match(/^(\d+)\s*(?:x|×|-)?\s+(.+)$/i);

  if (trailing && trailing[1].trim().length >= 2) {
    qty = Math.max(1, Number.parseInt(trailing[2], 10) || 1);
    term = trailing[1].trim();
  } else if (leading && leading[2].trim().length >= 2) {
    qty = Math.max(1, Number.parseInt(leading[1], 10) || 1);
    term = leading[2].trim();
  }

  return { raw: line, term, qty };
}

function scoreProductMatch(term, product) {
  const q = normalizeText(term);
  if (!q) return 0;

  const qCompact = q.replace(/[\s-]/g, "");
  const sku = normalizeText(product.sku);
  const skuCompact = sku.replace(/[\s-]/g, "");
  const name = normalizeText(product.name);
  const cat = normalizeText(product.categoryName);
  const tags = Array.isArray(product.tags)
    ? product.tags.map((t) => normalizeText(t))
    : [];

  if (skuCompact && skuCompact === qCompact) return 100;
  if (sku && sku.startsWith(q)) return 90;
  if (name === q) return 95;
  if (name.startsWith(q)) return 82;
  if (name.includes(q)) return 74;
  if (tags.some((t) => t === q)) return 78;
  if (tags.some((t) => t.includes(q))) return 64;
  if (cat.includes(q)) return 45;

  const tokens = q.split(" ").filter((t) => t.length >= 2);
  if (tokens.length === 0) return 0;
  const hay = `${name} ${sku} ${cat} ${tags.join(" ")}`;
  let hits = 0;
  for (const tok of tokens) {
    if (hay.includes(tok)) hits += 1;
  }
  if (hits === tokens.length) return 68;
  if (hits > 0) return Math.round((hits / tokens.length) * 52);
  return 0;
}

function matchLineToProduct(term, catalog = []) {
  let best = null;
  let bestScore = 0;
  for (const p of catalog) {
    const score = scoreProductMatch(term, p);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return bestScore >= 40 ? best : null;
}

function buildOrderConfirmation(order) {
  if (!order) return "";
  const deliveryText =
    order.deliveryMethod === "pickup"
      ? "Humaiddan Stores Shop Pickup"
      : order.deliveryMethod === "park"
        ? `Park Delivery${order.shippingAddress?.preferredPark ? ` (${order.shippingAddress.preferredPark})` : " (Tue & Fri)"}`
        : "Dispatch Rider";
  const lines = [
    `*Humaiddan Stores - Order Confirmation*`,
    `Order Ref: *${order.orderRef}*`,
    `Customer: ${order.customer?.name || "Customer"}`,
    ``,
    `*Items:*`,
    ...(order.items || []).map(
      (i) =>
                        `• ${i.name} (${i.sku}) x${i.quantity} ${
                          i.quantity === 1
                            ? i.unitMeta?.labelLower || "bundle"
                            : i.unitMeta?.pluralLower || "bundles"
                        } - ${formatNaira(i.lineTotal)}`
    ),
    ``,
    `Total: *${formatNaira(order.total)}*`,
    `Payment Status: ${order.paymentStatus}`,
    order.transferReference ? `Reference: ${order.transferReference}` : null,
    order.paymentStatus === "Part Payment" && order.balanceDue > 0
      ? `Paid: ${formatNaira(order.amountPaid)} | Balance Due: *${formatNaira(order.balanceDue)}*`
      : null,
    `Delivery: ${deliveryText}`,
    ``,
    `Thank you for shopping with Humaiddan Stores!`,
  ].filter((l) => l !== null);
  return lines.join("\n");
}

export function QuickWhatsAppOrderModal({ open, onClose, onCreated }) {
  const mockProducts = useAdminStore((state) => state.products);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [catalog, setCatalog] = useState(liveApi ? [] : mockProducts);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Step state: 1 (Items) | 2 (Customer) | 3 (Delivery) | 4 (Payment)
  const [step, setStep] = useState(1);

  // Smart default tracking so Walk-in auto-picks Pickup + Cash only until overridden
  const deliveryTouchedRef = useRef(false);
  const payMethodTouchedRef = useRef(false);
  const scrollBodyRef = useRef(null);
  const transferRefInputRef = useRef(null);

  // Channel selector: whatsapp | walkin | phone | admin
  const [channel, setChannel] = useState("whatsapp");

  // Step 1: Shorthand + Matched Items + Customer
  const [shorthand, setShorthand] = useState("");
  const [manualItems, setManualItems] = useState([]);
  const [lineOverrides, setLineOverrides] = useState({});
  const [qtyOverrides, setQtyOverrides] = useState({});
  const [pickerValue, setPickerValue] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomerDraft, setNewCustomerDraft] = useState(null);
  const [pricingTierOverride, setPricingTierOverride] = useState("");

  // Step 2: Delivery & Adjustments
  const [deliveryMethod, setDeliveryMethod] = useState("dispatch");
  const [stateInput, setStateInput] = useState("Lagos");
  const [addressInput, setAddressInput] = useState("");
  const [preferredPark, setPreferredPark] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [discount, setDiscount] = useState("");

  // Step 3: Payment, Reference, Receipt & Options
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [partAmount, setPartAmount] = useState("");
  const [transferReference, setTransferReference] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [deductStock, setDeductStock] = useState(true);

  // Optional Receipt Upload
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const [receipt, setReceipt] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  // Mobile-friendly UX states
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);
  const [copiedConfirm, setCopiedConfirm] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    setIsFinePointer(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  useEffect(() => {
    if (!open || !liveApi) return;
    let active = true;
    setLoadingCatalog(true);
    (async () => {
      try {
        const token = await getValidAccessToken();
        const res = token
          ? await adminApi.getProductsAdmin(token)
          : await adminApi.getProducts();
        if (active) {
          const activeList = (res?.data || []).filter((p) => p.status !== "Archived");
          setCatalog(activeList);
        }
      } catch {
        if (active) setCatalog(mockProducts);
      } finally {
        if (active) setLoadingCatalog(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, liveApi, getValidAccessToken, mockProducts]);

  function resetAll() {
    abortRef.current?.abort();
    deliveryTouchedRef.current = false;
    payMethodTouchedRef.current = false;
    setStep(1);
    setChannel("whatsapp");
    setShorthand("");
    setManualItems([]);
    setLineOverrides({});
    setQtyOverrides({});
    setPickerValue("");
    setSelectedCustomer(null);
    setNewCustomerDraft(null);
    setPricingTierOverride("");
    setDeliveryMethod("dispatch");
    setStateInput("Lagos");
    setAddressInput("");
    setPreferredPark("");
    setDeliveryNote("");
    setDeliveryFee("");
    setDiscount("");
    setPaymentMethod("Bank Transfer");
    setPaymentStatus("Paid");
    setPartAmount("");
    setTransferReference("");
    setAdminNote("");
    setDeductStock(true);
    setReceipt(null);
    setUploading(false);
    setUploadPct(0);
    setFormError("");
    setCreatedOrder(null);
    setCopiedConfirm(false);
    setShowPasteBox(false);
  }

  useEffect(() => {
    if (!open) resetAll();
  }, [open]);

  // Smooth scroll back to top of modal when switching steps
  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  function handleSelectChannel(nextChannel) {
    setChannel(nextChannel);
    if (nextChannel === "walkin") {
      if (!deliveryTouchedRef.current) {
        setDeliveryMethod("pickup");
        setDeliveryFee("");
      }
      if (!payMethodTouchedRef.current) {
        setPaymentMethod("Cash");
      }
    } else {
      if (!deliveryTouchedRef.current) {
        setDeliveryMethod("dispatch");
      }
      if (!payMethodTouchedRef.current) {
        setPaymentMethod("Bank Transfer");
      }
    }
  }

  function handleSelectPaymentStatus(nextStatus) {
    setPaymentStatus(nextStatus);
    if (
      isFinePointer &&
      (nextStatus === "Paid" || nextStatus === "Part Payment") &&
      (paymentMethod === "Bank Transfer" || paymentMethod === "Deposit")
    ) {
      setTimeout(() => transferRefInputRef.current?.focus(), 60);
    }
  }

  // Parse shorthand lines live against catalog
  const parsedLines = useMemo(() => {
    const rawLines = shorthand
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    return rawLines.map((raw, idx) => {
      const parsed = parseShorthandLine(raw);
      const overrideId = lineOverrides[idx];
      const product = overrideId
        ? catalog.find((p) => (p._id || p.id) === overrideId) || null
        : parsed
          ? matchLineToProduct(parsed.term, catalog)
          : null;
      return {
        idx,
        raw,
        term: parsed?.term || raw,
        qty: parsed?.qty || 1,
        product,
      };
    });
  }, [shorthand, catalog, lineOverrides]);

  const effectiveRole = pricingTierOverride || selectedCustomer?.role || "retail";
  const isDistributor =
    effectiveRole === "wholesale" || effectiveRole === "premium_wholesale";

  const cartItems = useMemo(() => {
    const map = new Map();
    for (const line of parsedLines) {
      if (!line.product) continue;
      const pid = line.product._id || line.product.id;
      const prev = map.get(pid);
      const nextQty = (prev?.quantity || 0) + line.qty;
      map.set(pid, { product: line.product, quantity: nextQty });
    }
    for (const mi of manualItems) {
      const pid = mi.product._id || mi.product.id;
      const prev = map.get(pid);
      const nextQty = (prev?.quantity || 0) + mi.quantity;
      map.set(pid, { product: mi.product, quantity: nextQty });
    }

    return Array.from(map.entries()).map(([pid, entry]) => {
      const qty =
        qtyOverrides[pid] !== undefined
          ? Math.max(1, qtyOverrides[pid])
          : entry.quantity;
      const unitPrice = getUnitPriceForRole(
        { ...entry.product, quantity: qty },
        effectiveRole
      );
      const unitMeta = getUnitMeta(entry.product);
      const minReq = getMinOrderQtyForRole(entry.product, effectiveRole);
      return {
        pid,
        product: entry.product,
        quantity: qty,
        unitPrice,
        lineTotal: unitPrice * qty,
        unitMeta,
        bundleSize: getBundleSize(entry.product),
        minReq,
        isMoqOverride: isDistributor && qty < minReq,
      };
    });
  }, [parsedLines, manualItems, qtyOverrides, effectiveRole, isDistributor]);

  const unmatchedLines = parsedLines.filter((l) => !l.product);
  const subtotal = cartItems.reduce((s, i) => s + i.lineTotal, 0);
  const discountNum = Number(stripDigits(discount)) || 0;
  const deliveryNum = deliveryMethod === "pickup" ? 0 : Number(stripDigits(deliveryFee)) || 0;
  const grandTotal = Math.max(0, subtotal - discountNum + deliveryNum);
  const totalBundles = cartItems.reduce((s, i) => s + i.quantity, 0);
  const totalPieces = cartItems.reduce(
    (s, i) => s + (i.unitMeta?.type === "bale" ? 0 : i.quantity * i.bundleSize),
    0
  );
  const moqOverrideCount = cartItems.filter((i) => i.isMoqOverride).length;
  const partPaidNum = Math.min(grandTotal, Number(stripDigits(partAmount)) || 0);
  const partBalanceDue = Math.max(0, grandTotal - partPaidNum);

  const hasCustomer = Boolean(
    selectedCustomer ||
      (newCustomerDraft &&
        String(newCustomerDraft.firstName || "").trim() &&
        String(newCustomerDraft.phone || "").trim())
  );

  const customerDisplayName = selectedCustomer
    ? selectedCustomer.name
    : newCustomerDraft
      ? [newCustomerDraft.firstName, newCustomerDraft.lastName].filter(Boolean).join(" ") ||
        "New buyer"
      : "No customer yet";

  const activeChannelMeta =
    ORDER_CHANNELS.find((c) => c.id === channel) || ORDER_CHANNELS[0];
  const activeDeliveryMeta =
    DELIVERY_OPTIONS.find((d) => d.id === deliveryMethod) || DELIVERY_OPTIONS[1];
  const needsReferencePrompt =
    (paymentStatus === "Paid" || paymentStatus === "Part Payment") &&
    (paymentMethod === "Bank Transfer" || paymentMethod === "Deposit");

  function validateStep1() {
    if (cartItems.length === 0) {
      setFormError("Type at least 1 product or add one manually before continuing.");
      return false;
    }
    setFormError("");
    return true;
  }

  function validateStep2() {
    if (!selectedCustomer && !newCustomerDraft) {
      setFormError("Select an existing customer or add a new buyer (Name + Phone).");
      return false;
    }
    if (newCustomerDraft) {
      if (!String(newCustomerDraft.firstName || "").trim()) {
        setFormError("Enter the customer's first name.");
        return false;
      }
      if (!String(newCustomerDraft.phone || "").trim()) {
        setFormError("Enter a phone number for the buyer.");
        return false;
      }
    }
    setFormError("");
    return true;
  }

  function goToStep(target) {
    if (target <= step) {
      setStep(target);
      return;
    }
    if (target >= 2 && !validateStep1()) {
      setStep(1);
      return;
    }
    if (target >= 3 && !validateStep2()) {
      setStep(2);
      return;
    }
    setStep(target);
  }

  function addManualProduct(productId) {
    if (!productId) return;
    const prod = catalog.find((p) => (p._id || p.id) === productId);
    if (!prod) return;
    setManualItems((prev) => [...prev, { product: prod, quantity: 1 }]);
    setPickerValue("");
    setFormError("");
    if (!isFinePointer) {
      toast.success(`Added ${prod.name}`, { duration: 1400 });
    }
  }

  function removeCartItem(pid) {
    setManualItems((prev) => prev.filter((m) => (m.product._id || m.product.id) !== pid));
    const remaining = parsedLines
      .filter((l) => !l.product || (l.product._id || l.product.id) !== pid)
      .map((l) => l.raw);
    setShorthand(remaining.join("\n"));
    setQtyOverrides((prev) => {
      const next = { ...prev };
      delete next[pid];
      return next;
    });
  }

  async function handleReceiptFile(file) {
    if (!file) return;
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
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    setUploadPct(0);
    try {
      const token = await getValidAccessToken();
      const uploaded = await uploadReceiptToCloudinary(file, {
        accessToken: token,
        signal: controller.signal,
        onProgress: (pct) => setUploadPct(pct),
      });
      setReceipt({
        publicId: uploaded.publicId,
        resourceType: uploaded.resourceType || "image",
        format: uploaded.format || "",
        originalName: uploaded.originalName || file.name,
      });
      toast.success("Receipt uploaded");
    } catch (err) {
      if (!isAbortError(err)) toast.error(err.message || "Could not upload receipt.");
    } finally {
      setUploading(false);
    }
  }

  async function submitOrder() {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (paymentStatus === "Part Payment" && partPaidNum <= 0) {
      setFormError("Enter the amount paid so far for a part payment.");
      return;
    }
    if (uploading) {
      setFormError("Wait for receipt upload to finish.");
      return;
    }
    setFormError("");

    const payload = {
      source: channel,
      buyerRole: effectiveRole,
      items: cartItems.map((i) => ({
        productId: i.product._id || i.product.id,
        quantity: i.quantity,
      })),
      deliveryMethod,
      shippingAddress: {
        street: deliveryMethod === "pickup" ? "Humaiddan Stores Shop" : addressInput.trim(),
        city: deliveryMethod === "pickup" ? "Lagos" : stateInput.trim(),
        state: deliveryMethod === "pickup" ? "Lagos" : stateInput.trim(),
        preferredPark: deliveryMethod === "park" ? preferredPark.trim() : "",
        notes: deliveryNote.trim(),
      },
      paymentMethod,
      paymentStatus,
      ...(paymentStatus === "Part Payment" ? { amountPaid: partPaidNum } : {}),
      transferReference: transferReference.trim(),
      receipt,
      discount: discountNum,
      deliveryFee: deliveryNum,
      deductStock,
      adminNote: adminNote.trim(),
      ...(selectedCustomer?.userId
        ? { userId: selectedCustomer.userId }
        : newCustomerDraft
          ? { createNewUser: true, newCustomer: newCustomerDraft }
          : {
              customer: {
                name: selectedCustomer.name,
                email: selectedCustomer.email || "",
                phone: selectedCustomer.phone || "0000000000",
                businessName: selectedCustomer.businessName || "",
              },
            }),
    };

    if (!liveApi) {
      toast.success(`${activeChannelMeta.label} order created (demo mode)`);
      onCreated?.(null);
      onClose?.();
      return;
    }

    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createManualOrder(payload, token);
      const order = res?.data;
      setCreatedOrder(order);
      toast.success(`Order ${order?.orderRef || ""} created!`);
      onCreated?.(order);
    } catch (err) {
      const msg = err.message || "Could not create order.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    if (step < 4) {
      goToStep(step + 1);
      return;
    }
    void submitOrder();
  }

  function handleKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !createdOrder && !submitting) {
      e.preventDefault();
      if (step < 4) {
        goToStep(step + 1);
      } else {
        void submitOrder();
      }
    }
  }

  async function copyConfirmationMessage() {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(buildOrderConfirmation(createdOrder));
      setCopiedConfirm(true);
      toast.success("Confirmation message copied!");
      setTimeout(() => setCopiedConfirm(false), 1800);
    } catch {
      toast.error("Could not copy message.");
    }
  }

  const ChannelIcon = activeChannelMeta.icon;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !submitting) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[3px]" />
        <DialogPrimitive.Content
          onKeyDown={handleKeyDown}
          className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[96dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[92dvh] sm:w-[min(96vw,800px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-[0_32px_70px_-20px_rgba(13,26,61,0.38)]"
        >
          {/* Refined Midnight Navy Header */}
          <div className="shrink-0 bg-[#0D1A3D] px-4 pb-3.5 pt-2.5 text-white sm:px-6 sm:py-4">
            <span
              aria-hidden="true"
              className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset sm:size-10 ${
                    channel === "whatsapp"
                      ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/35"
                      : channel === "walkin"
                        ? "bg-amber-500/20 text-amber-300 ring-amber-400/35"
                        : channel === "phone"
                          ? "bg-sky-500/20 text-sky-300 ring-sky-400/35"
                          : "bg-white/12 text-[#EAD08B] ring-white/20"
                  }`}
                >
                  <ChannelIcon className="size-4.5 sm:size-5" />
                </span>
                <div className="min-w-0">
                  <DialogPrimitive.Title className="truncate font-display text-[16px] font-semibold tracking-[-0.015em] text-white sm:text-[17px]">
                    {createdOrder
                      ? `Order Created · ${createdOrder.orderRef}`
                      : "Add New Order"}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-[11.5px] text-white/70">
                    {createdOrder
                      ? "Copy the confirmation message below to share with the buyer."
                      : (
                        <>
                          {activeChannelMeta.label} order
                          <span className="hidden sm:inline"> · Press ⌘/Ctrl + Enter to move forward</span>
                        </>
                      )}
                  </DialogPrimitive.Description>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white active:scale-[0.95] sm:size-8"
              >
                <X className="size-4.5 sm:size-4" />
              </button>
            </div>
          </div>
          {/* Signature Champagne Gold Hairline */}
          <div className="h-[2.5px] w-full shrink-0 bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B]" />

          {/* Clean Light Horizontal Stepper Bar */}
          {!createdOrder && (
            <nav
              aria-label="Order creation steps"
              className="shrink-0 border-b border-[#E8EDF5] bg-[#FAFBFD] px-3.5 py-2.5 sm:px-6 sm:py-3"
            >
              {/* Compact mobile step summary */}
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold sm:hidden">
                <span className="text-[#0D1A3D]">
                  Step {step} of {STEPS.length} ·{" "}
                  <span className="text-[#5B6C84]">{STEPS[step - 1]?.title}</span>
                </span>
                {cartItems.length > 0 && (
                  <span className="text-[#64748B] tabular-nums">
                    {totalBundles} {totalBundles === 1 ? "bundle" : "bundles"}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                {STEPS.map((s, idx) => {
                  const isCurrent = step === s.id;
                  const isComplete =
                    s.id === 1
                      ? cartItems.length > 0 && step > 1
                      : s.id === 2
                        ? hasCustomer && step > 2
                        : s.id === 3
                          ? step > 3
                          : false;
                  const canClick =
                    s.id === 1 ||
                    (s.id === 2 && cartItems.length > 0) ||
                    (s.id >= 3 && cartItems.length > 0 && hasCustomer);
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center ${idx < STEPS.length - 1 ? "flex-1" : "shrink-0"}`}
                    >
                      <button
                        type="button"
                        onClick={() => goToStep(s.id)}
                        aria-current={isCurrent ? "step" : undefined}
                        aria-label={`Step ${s.id}: ${s.title}`}
                        className={`group flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full py-1 pl-1 text-left transition-colors active:scale-[0.96] sm:min-h-0 sm:gap-2 ${
                          isCurrent
                            ? "bg-white pr-2.5 text-[#0D1A3D] shadow-[0_1px_3px_rgba(13,26,61,0.08)] ring-1 ring-inset ring-[#DCE3EE]"
                            : isComplete
                              ? "pr-1 text-[#0D1A3D] hover:bg-white/80 sm:pr-2.5"
                              : canClick
                                ? "pr-1 text-[#5B6C84] hover:text-[#0D1A3D] sm:pr-2.5"
                                : "pr-1 text-[#94A3B8] sm:pr-2.5"
                        }`}
                      >
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors sm:size-6 ${
                            isCurrent
                              ? "bg-[#0D1A3D] text-[#EAD08B]"
                              : isComplete
                                ? "bg-[#E6ECF4] text-[#0D1A3D]"
                                : "bg-[#EEF2F7] text-[#94A3B8]"
                          }`}
                        >
                          {isComplete ? <Check className="size-3.5" strokeWidth={2.5} /> : s.id}
                        </span>
                        <span className="text-xs font-semibold">
                          <span className="hidden sm:inline">{s.title}</span>
                          {isCurrent && <span className="sm:hidden">{s.short}</span>}
                        </span>
                      </button>
                      {idx < STEPS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`mx-1 h-[2px] flex-1 rounded-full transition-colors sm:mx-2 sm:h-px ${
                            step > s.id ? "bg-[#9AA9BD]" : "bg-[#E2E8F0]"
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>
          )}

          {createdOrder ? (
            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
                <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
                <p className="mt-2 font-display text-xl font-bold text-[#0D1A3D]">
                  {createdOrder.orderRef}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {createdOrder.customer?.name} · {formatNaira(createdOrder.total)} ·{" "}
                  {createdOrder.paymentStatus}
                  {createdOrder.transferReference
                    ? ` · Ref: ${createdOrder.transferReference}`
                    : ""}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#0D1A3D]">
                    {channel === "whatsapp" ? "WhatsApp Confirmation Message" : "Order Summary Message"}
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyConfirmationMessage()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.97]"
                  >
                    {copiedConfirm ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    <span>{copiedConfirm ? "Copied!" : "Copy Message"}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4 font-sans text-xs leading-relaxed text-[#0D1A3D]">
                  {buildOrderConfirmation(createdOrder)}
                </pre>
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#E5EBF3] pt-4 sm:flex-row sm:items-center sm:justify-end">
                <Button
                  type="button"
                  variant="outlineWhite"
                  shape="pill"
                  onClick={resetAll}
                  className="h-11 w-full px-4 text-xs font-semibold normal-case tracking-normal sm:h-10 sm:w-auto"
                >
                  Add Another Order
                </Button>
                <Link
                  href={`/admin/orders/${encodeURIComponent(createdOrder.orderRef)}`}
                  onClick={onClose}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] active:scale-[0.98] sm:h-10 sm:w-auto"
                >
                  <span>View Order</span>
                </Link>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={handleFormSubmit} className="flex min-h-0 flex-1 flex-col">
              {/* Scrollable Step Body */}
              <div ref={scrollBodyRef} className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3.5 sm:space-y-5 sm:p-6">
                {/* ==================== STEP 1: ITEMS & BUYER ==================== */}
                {step === 1 && (
                  <>
                    {/* Compact Channel Picker */}
                    <div className="space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                        Order Channel
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {ORDER_CHANNELS.map(({ id, label, icon: Icon }) => {
                          const active = channel === id;
                          const dotColor =
                            id === "whatsapp"
                              ? "bg-emerald-500"
                              : id === "walkin"
                                ? "bg-amber-500"
                                : id === "phone"
                                  ? "bg-sky-500"
                                  : "bg-[#0D1A3D]";
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handleSelectChannel(id)}
                              className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-all active:scale-[0.98] ${
                                active
                                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white shadow-[0_6px_14px_-8px_rgba(13,26,61,0.5)]"
                                  : "border-[#DCE3EE] bg-white text-[#475569] hover:border-[#9EB0C8] hover:text-[#0D1A3D]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`size-2 shrink-0 rounded-full ${active ? "bg-[#EAD08B]" : dotColor}`}
                              />
                              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1. Mobile-first Product Picker + Shorthand Paste Matcher */}
                    <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-[#FAFBFD] p-3.5 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]">
                          <Sparkles className="size-3.5 text-[#9A7218]" />
                          <span className="sm:hidden">Add Products</span>
                          <span className="hidden sm:inline">
                            Add or Paste Order Items (1 per line)
                          </span>
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-[#64748B] ring-1 ring-inset ring-[#E3EAF4] tabular-nums">
                          {loadingCatalog
                            ? "Loading…"
                            : `${catalog.length} products`}
                        </span>
                      </div>

                      {/* Tap-to-add searchable picker with thumbnails (first on mobile) */}
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Select
                          value={pickerValue}
                          onValueChange={addManualProduct}
                          placeholder={loadingCatalog ? "Loading products…" : "+ Tap to search & add product…"}
                          searchPlaceholder="Search product name or SKU…"
                          searchable
                          size="default"
                          shape="rounded"
                          popoverWidth="auto"
                          className="h-11 w-full text-sm sm:h-10 sm:w-80 sm:text-xs"
                          options={catalog.map((p) => {
                            const price = getUnitPriceForRole({ ...p, quantity: 1 }, effectiveRole);
                            return {
                              value: p._id || p.id,
                              label: p.name,
                              description: `${p.sku || "No SKU"} · ${formatNaira(price)} / bundle`,
                              image: p.images?.[0] || "",
                            };
                          })}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasteBox((v) => !v)}
                          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#526379] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] active:scale-[0.98] sm:hidden"
                        >
                          <FileText className="size-3.5" aria-hidden="true" />
                          <span>
                            {showPasteBox || shorthand.trim()
                              ? "Hide pasted text"
                              : "Or paste WhatsApp order text"}
                          </span>
                        </button>
                      </div>

                      <div className={showPasteBox || shorthand.trim() ? "space-y-1.5" : "hidden space-y-1.5 sm:block"}>
                        <label
                          htmlFor="wa-shorthand"
                          className="block text-[11px] font-medium text-[#64748B]"
                        >
                          Paste or type shorthand (1 item per line, e.g. <span className="font-mono text-[#475569]">pat pat 2</span>)
                        </label>
                        <textarea
                          id="wa-shorthand"
                          rows={3}
                          autoFocus={isFinePointer}
                          autoComplete="off"
                          autoCapitalize="none"
                          value={shorthand}
                          onChange={(e) => {
                            setShorthand(e.target.value);
                            setLineOverrides({});
                          }}
                          placeholder={`pat pat 2\nadult jeans x3\ndrs-001 1\nboys two piece 4`}
                          className="w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:px-4 sm:py-3"
                        />
                      </div>

                      {moqOverrideCount > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                            <AlertTriangle className="size-3" />
                            <span>
                              {moqOverrideCount} distributor MOQ{" "}
                              {moqOverrideCount === 1 ? "override" : "overrides"} allowed
                            </span>
                          </span>
                        </div>
                      )}

                      {unmatchedLines.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3">
                          <p className="text-[11px] font-semibold text-amber-900">
                            Couldn&apos;t match {unmatchedLines.length}{" "}
                            {unmatchedLines.length === 1 ? "line" : "lines"} - pick the right product:
                          </p>
                          {unmatchedLines.map((ul) => (
                            <div key={`un-${ul.idx}`} className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-white px-2 py-1 font-mono text-[11px] font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
                                {ul.raw}
                              </span>
                              <Select
                                value=""
                                onValueChange={(pid) =>
                                  setLineOverrides((prev) => ({ ...prev, [ul.idx]: pid }))
                                }
                                placeholder="Choose product…"
                                size="xs"
                                popoverWidth="auto"
                                className="w-auto min-w-[210px]"
                                options={catalog.map((p) => ({
                                  value: p._id || p.id,
                                  label: `${p.name} (${p.sku})`,
                                }))}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {cartItems.length > 0 && (
                        <ul className="divide-y divide-[#EDF1F7] overflow-hidden rounded-xl border border-[#DCE3EE] bg-white">
                          {cartItems.map((item) => (
                            <li
                              key={item.pid}
                              className="flex flex-col gap-2.5 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3.5 sm:py-2.5"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6 sm:h-11 sm:w-9">
                                  {item.product.images?.[0] ? (
                                    <img
                                      src={getCloudinaryUrl(item.product.images[0], "thumb")}
                                      alt={item.product.name}
                                      className="size-full object-cover object-[50%_18%]"
                                    />
                                  ) : (
                                    <Package className="m-auto mt-3.5 size-3.5 text-[#94A3B8]" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[13px] font-semibold text-[#0D1A3D] sm:text-xs">
                                    {item.product.name}
                                  </p>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#64748B] sm:text-[11px]">
                                    {item.product.sku && (
                                      <span className="font-mono font-medium text-[#475569]">
                                        {item.product.sku}
                                      </span>
                                    )}
                                    <span>· {item.unitMeta?.formatLineMeta(item.quantity) || `${item.quantity * item.bundleSize} pcs`}</span>
                                    <span>· {formatNaira(item.unitPrice)} / {item.unitMeta?.shortLabel || "bundle"}</span>
                                    {item.isMoqOverride && (
                                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                                        Below MOQ ({item.minReq})
                                      </span>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2.5 pl-[52px] sm:shrink-0 sm:justify-end sm:pl-0">
                                <div className="inline-flex items-center rounded-full border border-[#DCE3EE] bg-[#F8FAFC] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setQtyOverrides((prev) => ({
                                        ...prev,
                                        [item.pid]: Math.max(1, item.quantity - 1),
                                      }))
                                    }
                                    aria-label="Decrease quantity"
                                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-white active:scale-[0.92] sm:size-6"
                                  >
                                    <Minus className="size-3.5 sm:size-3" />
                                  </button>
                                  <span className="min-w-8 text-center text-sm font-bold text-[#0D1A3D] tabular-nums sm:min-w-6 sm:text-xs">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setQtyOverrides((prev) => ({
                                        ...prev,
                                        [item.pid]: item.quantity + 1,
                                      }))
                                    }
                                    aria-label="Increase quantity"
                                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-white active:scale-[0.92] sm:size-6"
                                  >
                                    <Plus className="size-3.5 sm:size-3" />
                                  </button>
                                </div>
                                <div className="flex items-center gap-1.5 sm:gap-2.5">
                                  <span className="min-w-[78px] text-right font-display text-sm font-bold text-[#0D1A3D] tabular-nums sm:text-xs">
                                    {formatNaira(item.lineTotal)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeCartItem(item.pid)}
                                    aria-label={`Remove ${item.product.name}`}
                                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-rose-50 hover:text-rose-600 active:scale-[0.92] sm:size-7"
                                  >
                                    <Trash2 className="size-4 sm:size-3.5" />
                                  </button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                  </>
                )}

                {/* ==================== STEP 2: ASSIGN CUSTOMER ==================== */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-3 rounded-2xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#0D1A3D]">
                            Assign Customer
                          </p>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            Search by name, phone number, or email, or add a new buyer (titles like &ldquo;Mr. James&rdquo; auto-split).
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${
                            effectiveRole === "premium_wholesale"
                              ? "bg-[#0D1A3D] text-[#EAD08B] ring-[#C9A24B]/40"
                              : effectiveRole === "wholesale"
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-white text-[#5B6C84] ring-[#DCE3EE]"
                          }`}
                        >
                          {effectiveRole === "premium_wholesale"
                            ? "Premium pricing applied"
                            : effectiveRole === "wholesale"
                              ? "Distributor pricing applied"
                              : "Standard pricing"}
                          {pricingTierOverride ? " · override" : ""}
                        </span>
                      </div>

                      <CustomerLookupInput
                        autoFocus={isFinePointer && !selectedCustomer && !newCustomerDraft}
                        value={selectedCustomer}
                        newCustomerDraft={newCustomerDraft}
                        onSelectExisting={(cust) => {
                          setSelectedCustomer(cust);
                          setNewCustomerDraft(null);
                          setPricingTierOverride("");
                        }}
                        onSelectNewDraft={(draft) => {
                          setSelectedCustomer(null);
                          setNewCustomerDraft(draft);
                        }}
                        onClear={() => {
                          setSelectedCustomer(null);
                          setNewCustomerDraft(null);
                          setPricingTierOverride("");
                        }}
                      />

                      {/* Explicit Admin Pricing Tier Override */}
                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] pt-3">
                        <span className="text-[11px] font-medium text-[#5B6C84]">
                          Price tier override
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[
                            { id: "", label: "Auto" },
                            { id: "retail", label: "Standard" },
                            { id: "wholesale", label: "Distributor" },
                            { id: "premium_wholesale", label: "Premium" },
                          ].map((opt) => {
                            const active = pricingTierOverride === opt.id;
                            return (
                              <button
                                key={opt.id || "auto"}
                                type="button"
                                onClick={() => setPricingTierOverride(opt.id)}
                                className={`inline-flex min-h-8 cursor-pointer items-center rounded-full px-3 text-[11px] font-semibold transition-colors active:scale-[0.96] sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[10.5px] ${
                                  active
                                    ? opt.id === "premium_wholesale"
                                      ? "bg-[#0D1A3D] text-[#EAD08B]"
                                      : "bg-[#0D1A3D] text-white"
                                    : "border border-[#DCE3EE] bg-white text-[#5B6C84] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Compact Items Snapshot so admin sees live distributor price recalculation */}
                    <div className="rounded-2xl border border-[#E5EBF3] bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0D1A3D]">
                          Order Items Snapshot
                        </p>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="cursor-pointer text-[11px] font-semibold text-[#8E6514] hover:text-[#0D1A3D]"
                        >
                          Edit items
                        </button>
                      </div>
                      <ul className="mt-2.5 divide-y divide-[#F1F5F9] text-xs tabular-nums">
                        {cartItems.map((item) => (
                          <li
                            key={item.pid}
                            className="flex items-center justify-between gap-3 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div className="relative flex h-10 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                                {item.product.images?.[0] ? (
                                  <img
                                    src={getCloudinaryUrl(item.product.images[0], "thumb")}
                                    alt={item.product.name}
                                    className="size-full object-cover object-[50%_18%]"
                                  />
                                ) : (
                                  <Package className="size-3.5 text-[#94A3B8]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#0D1A3D]">
                                  <strong className="font-semibold">
                                    {item.quantity}x
                                  </strong>{" "}
                                  {item.product.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B]">
                                  {item.product.sku && (
                                    <span className="font-mono">{item.product.sku}</span>
                                  )}
                                  <span>· {item.unitMeta?.formatLineMeta(item.quantity) || `${item.quantity * item.bundleSize} pcs`}</span>
                                  {item.isMoqOverride && (
                                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                                      MOQ override
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 font-semibold text-[#0D1A3D]">
                              {formatNaira(item.lineTotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E5EBF3] pt-2.5 text-xs tabular-nums">
                        <span className="text-[#64748B]">
                          Subtotal ({totalBundles} {totalBundles === 1 ? "bundle" : "bundles"} · {totalPieces} pieces)
                        </span>
                        <strong className="font-display text-sm font-bold text-[#0D1A3D]">
                          {formatNaira(subtotal)}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== STEP 3: DELIVERY ==================== */}
                {step === 3 && (
                  <div className="space-y-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#0D1A3D]">
                        Choose Delivery Method
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {DELIVERY_OPTIONS.map(({ id, label, hint, icon: Icon }) => {
                          const active = deliveryMethod === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => {
                                deliveryTouchedRef.current = true;
                                setDeliveryMethod(id);
                                if (id === "pickup") setDeliveryFee("");
                              }}
                              className={`flex cursor-pointer flex-row items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-colors active:scale-[0.98] sm:flex-col sm:items-start sm:gap-3 sm:p-4 ${
                                active
                                  ? "border-[#0D1A3D] bg-[#F4F7FC] ring-1 ring-[#0D1A3D]/20"
                                  : "border-[#DCE3EE] bg-white hover:border-[#9EB0C8]"
                              }`}
                            >
                              <span
                                className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors sm:size-9 ${
                                  active
                                    ? "bg-[#0D1A3D] text-white"
                                    : "bg-[#F1F5FA] text-[#526379]"
                                }`}
                              >
                                <Icon className="size-4.5 sm:size-4" strokeWidth={1.9} />
                              </span>
                              <div>
                                <p className="text-[13px] font-semibold text-[#0D1A3D]">
                                  {label}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                                  {hint}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Method-specific details card */}
                    <div className="space-y-4 rounded-2xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5 sm:p-5">
                      {deliveryMethod === "pickup" ? (
                        <div className="flex items-start gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                            <MapPin className="size-4" />
                          </span>
                          <div className="min-w-0 flex-1 space-y-3">
                            <div>
                              <p className="text-[13px] font-semibold text-[#0D1A3D]">
                                Humaiddan Stores Shop Pickup
                              </p>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                No delivery fee applies. Order will be marked ready for pickup once payment is confirmed.
                              </p>
                            </div>
                            <div>
                              <label
                                htmlFor="order-pickup-note"
                                className="block text-[11px] font-semibold text-[#5B6C84]"
                              >
                                Pickup note (optional)
                              </label>
                              <input
                                id="order-pickup-note"
                                type="text"
                                enterKeyHint="done"
                                value={deliveryNote}
                                onChange={(e) => setDeliveryNote(e.target.value)}
                                placeholder="e.g. Picking up Saturday morning, send gate code"
                                className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor="order-state"
                                className="text-[11px] font-semibold text-[#5B6C84]"
                              >
                                {deliveryMethod === "park"
                                  ? "Destination State"
                                  : "State / City"}
                              </label>
                              <div className="flex flex-wrap gap-1.5 sm:gap-1">
                                {QUICK_STATES.map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setStateInput(st)}
                                    className={`inline-flex min-h-8 cursor-pointer items-center rounded-full px-3 text-[11.5px] font-semibold transition-colors active:scale-[0.96] sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[10.5px] ${
                                      stateInput === st
                                        ? "bg-[#0D1A3D] text-white"
                                        : "bg-white text-[#526379] ring-1 ring-inset ring-[#DCE3EE] hover:text-[#0D1A3D]"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="mt-1.5">
                              <StateCitySelect
                                id="order-state"
                                value={stateInput}
                                onChange={(val) => setStateInput(val)}
                                placeholder={
                                  deliveryMethod === "park"
                                    ? "Select destination state…"
                                    : "Select state or city…"
                                }
                              />
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            {deliveryMethod === "park" ? (
                              <div>
                                <label
                                  htmlFor="order-park"
                                  className="block text-[11px] font-semibold text-[#5B6C84]"
                                >
                                  Preferred Park / Terminal
                                </label>
                                <input
                                  id="order-park"
                                  type="text"
                                  enterKeyHint="next"
                                  value={preferredPark}
                                  onChange={(e) => setPreferredPark(e.target.value)}
                                  placeholder="e.g. Ojota, Berger, Mile 2"
                                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
                                />
                              </div>
                            ) : (
                              <div>
                                <label
                                  htmlFor="order-address"
                                  className="block text-[11px] font-semibold text-[#5B6C84]"
                                >
                                  Street Address / Landmark
                                </label>
                                <input
                                  id="order-address"
                                  type="text"
                                  enterKeyHint="next"
                                  value={addressInput}
                                  onChange={(e) => setAddressInput(e.target.value)}
                                  placeholder="e.g. 14 Allen Avenue, Ikeja"
                                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
                                />
                              </div>
                            )}
                            <div>
                              <label
                                htmlFor="order-delivery-note"
                                className="block text-[11px] font-semibold text-[#5B6C84]"
                              >
                                Delivery note (optional)
                              </label>
                              <input
                                id="order-delivery-note"
                                type="text"
                                enterKeyHint="done"
                                value={deliveryNote}
                                onChange={(e) => setDeliveryNote(e.target.value)}
                                placeholder="e.g. Call buyer 30 mins before arrival"
                                className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Fee, Discount & Live Total Breakdown */}
                    <div className="grid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
                      <div className="space-y-3 rounded-2xl border border-[#E5EBF3] bg-white p-4">
                        <p className="text-xs font-semibold text-[#0D1A3D]">
                          Pricing Adjustments
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="order-delivery-fee"
                              className="block text-[11px] font-semibold text-[#5B6C84]"
                            >
                              Delivery Fee (₦)
                            </label>
                            <div className="relative mt-1.5">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#94A3B8]">
                                ₦
                              </span>
                              <input
                                id="order-delivery-fee"
                                type="text"
                                inputMode="numeric"
                                disabled={deliveryMethod === "pickup"}
                                value={
                                  deliveryMethod === "pickup"
                                    ? "0"
                                    : formatWithCommas(deliveryFee)
                                }
                                onChange={(e) => setDeliveryFee(stripDigits(e.target.value))}
                                placeholder="0"
                                className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-7 pr-3 text-xs font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10"
                              />
                            </div>
                          </div>
                          <div>
                            <label
                              htmlFor="order-discount"
                              className="block text-[11px] font-semibold text-[#5B6C84]"
                            >
                              Discount (₦)
                            </label>
                            <div className="relative mt-1.5">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#94A3B8]">
                                ₦
                              </span>
                              <input
                                id="order-discount"
                                type="text"
                                inputMode="numeric"
                                value={formatWithCommas(discount)}
                                onChange={(e) => setDiscount(stripDigits(e.target.value))}
                                placeholder="0"
                                className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-7 pr-3 text-xs font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
                              />
                            </div>
                          </div>
                        </div>

                        {deliveryMethod !== "pickup" && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] font-medium text-[#94A3B8] sm:text-[10.5px]">
                              Quick fee:
                            </span>
                            {QUICK_FEES.map((qf) => {
                              const active = stripDigits(deliveryFee) === qf.value;
                              return (
                                <button
                                  key={qf.label}
                                  type="button"
                                  onClick={() => setDeliveryFee(qf.value)}
                                  className={`inline-flex min-h-8 cursor-pointer items-center rounded-full px-3 text-[11.5px] font-semibold tabular-nums transition-colors active:scale-[0.96] sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[10.5px] ${
                                    active
                                      ? "bg-[#0D1A3D] text-white"
                                      : "bg-[#F4F7FC] text-[#526379] hover:bg-[#E7EEF8] hover:text-[#0D1A3D]"
                                  }`}
                                >
                                  {qf.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-[#E5EBF3] bg-[#F6F8FB] p-4 text-xs tabular-nums">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[#5B6C84]">
                            <span>Subtotal ({totalBundles} {totalBundles === 1 ? "bundle" : "bundles"})</span>
                            <span className="font-semibold text-[#0D1A3D]">
                              {formatNaira(subtotal)}
                            </span>
                          </div>
                          {discountNum > 0 && (
                            <div className="flex items-center justify-between text-emerald-700">
                              <span>Discount</span>
                              <span className="font-semibold">
                                -{formatNaira(discountNum)}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-[#5B6C84]">
                            <span>Delivery fee</span>
                            <span className="font-semibold text-[#0D1A3D]">
                              {deliveryNum === 0 ? "Free" : formatNaira(deliveryNum)}
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 flex items-baseline justify-between border-t border-[#DCE3EE] pt-3">
                          <span className="text-xs font-semibold text-[#0D1A3D]">
                            Order Total
                          </span>
                          <span className="font-display text-lg font-bold text-[#0D1A3D]">
                            {formatNaira(grandTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== STEP 4: PAYMENT ==================== */}
                {step === 4 && (
                  <div className="space-y-5">
                    {/* Payment Status Cards */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#0D1A3D]">
                        Payment Status
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {PAYMENT_STATUS_OPTIONS.map((ps) => {
                          const active = paymentStatus === ps.id;
                          const Icon = ps.icon;
                          return (
                            <button
                              key={ps.id}
                              type="button"
                              onClick={() => handleSelectPaymentStatus(ps.id)}
                              className={`flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl border p-3.5 text-left transition-colors active:scale-[0.98] ${
                                active
                                  ? ps.activeCard
                                  : "border-[#DCE3EE] bg-white hover:border-[#9EB0C8]"
                              }`}
                            >
                              <span
                                className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
                                  active
                                    ? ps.activeIcon
                                    : "bg-[#F1F5FA] text-[#526379]"
                                }`}
                              >
                                <Icon className="size-4" strokeWidth={1.9} />
                              </span>
                              <div>
                                <p
                                  className={`text-xs font-semibold leading-tight ${
                                    active ? ps.activeText : "text-[#0D1A3D]"
                                  }`}
                                >
                                  {ps.label}
                                </p>
                                <p className="mt-0.5 text-[10.5px] leading-snug text-[#64748B]">
                                  {ps.hint}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Payment Method + Transfer Reference + Part Payment */}
                    <div className="space-y-4 rounded-2xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5 sm:p-5">
                      <div>
                        <p className="text-[11px] font-semibold text-[#5B6C84]">
                          Payment Method
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => {
                            const active = paymentMethod === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => {
                                  payMethodTouchedRef.current = true;
                                  setPaymentMethod(id);
                                }}
                                className={`inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors active:scale-[0.98] sm:h-9 ${
                                  active
                                    ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                                    : "border-[#DCE3EE] bg-white text-[#526379] hover:border-[#9EB0C8] hover:text-[#0D1A3D]"
                                }`}
                              >
                                <Icon className="size-3.5 shrink-0" />
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Part Payment Amount + Quick Percentage Chips */}
                      {paymentStatus === "Part Payment" && (
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="order-part-amount"
                              className="text-xs font-semibold text-indigo-950"
                            >
                              Amount Paid So Far (₦)
                            </label>
                            <div className="flex items-center gap-1">
                              {[30, 50, 70].map((pct) => {
                                const calc = Math.round((grandTotal * pct) / 100);
                                return (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => setPartAmount(String(calc))}
                                    className="inline-flex min-h-8 cursor-pointer items-center rounded-full bg-white px-3 text-[11.5px] font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-600 hover:text-white hover:ring-indigo-600 active:scale-[0.96] sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[10.5px]"
                                  >
                                    {pct}%
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div className="mt-2 grid gap-3 sm:grid-cols-[1.2fr_0.8fr]">
                            <div className="relative">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-indigo-500">
                                ₦
                              </span>
                              <input
                                id="order-part-amount"
                                type="text"
                                inputMode="numeric"
                                value={formatWithCommas(partAmount)}
                                onChange={(e) => setPartAmount(stripDigits(e.target.value))}
                                placeholder="Enter deposit received"
                                className="h-11 w-full rounded-xl border border-indigo-300 bg-white pl-7 pr-3 text-sm font-bold text-indigo-950 tabular-nums placeholder:font-normal placeholder:text-indigo-300 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:h-10"
                              />
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2 ring-1 ring-inset ring-indigo-200/80">
                              <span className="text-[11px] font-medium text-[#64748B]">
                                Balance due
                              </span>
                              <span className="font-display text-sm font-bold text-[#0D1A3D] tabular-nums">
                                {formatNaira(partBalanceDue)}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Transfer / Receipt Reference (highlighted for Fully Paid & Part Payment) */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="order-transfer-ref"
                            className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#0D1A3D]"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Receipt className="size-3.5 text-[#64748B]" />
                              <span>
                                {paymentMethod === "POS"
                                  ? "POS Receipt / RRN Reference"
                                  : paymentMethod === "Cash"
                                    ? "Receipt Number (optional)"
                                    : "Transfer Reference"}
                              </span>
                            </span>
                            {needsReferencePrompt && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                Recommended
                              </span>
                            )}
                          </label>
                          <input
                            ref={transferRefInputRef}
                            id="order-transfer-ref"
                            type="text"
                            value={transferReference}
                            onChange={(e) => setTransferReference(e.target.value)}
                            placeholder={
                              paymentMethod === "Cash"
                                ? "e.g. CASH-1042"
                                : paymentMethod === "POS"
                                  ? "e.g. RRN-009283741"
                                  : "e.g. NIP / GTB / OPay ref or sender name"
                            }
                            className={`mt-1.5 h-11 w-full rounded-xl border bg-white px-3.5 font-mono text-xs text-[#0D1A3D] placeholder:font-sans placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 sm:h-10 ${
                              needsReferencePrompt && !transferReference.trim()
                                ? "border-emerald-300 focus:border-emerald-600 focus:ring-emerald-500/15"
                                : "border-[#DCE3EE] focus:border-[#0D1A3D] focus:ring-[#0D1A3D]/10"
                            }`}
                          />
                        </div>

                        {/* Receipt Upload */}
                        <div>
                          <span className="block text-[11px] font-semibold text-[#0D1A3D]">
                            Payment Receipt (optional)
                          </span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*,application/pdf"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = "";
                              void handleReceiptFile(f);
                            }}
                          />
                          <div className="mt-1.5">
                            {uploading ? (
                              <UploadProgress label="Uploading receipt" value={uploadPct} />
                            ) : receipt ? (
                              <div className="flex h-10 items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs">
                                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-emerald-900">
                                  <FileText className="size-3.5 shrink-0 text-emerald-700" />
                                  <span className="truncate">
                                    {receipt.originalName || "Receipt attached"}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setReceipt(null)}
                                  className="cursor-pointer rounded-full p-1 text-emerald-700 hover:bg-emerald-100 hover:text-rose-600"
                                >
                                  <X className="size-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#526379] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] active:scale-[0.98] sm:h-10"
                              >
                                <UploadCloud className="size-4" />
                                <span className="sm:hidden">Upload photo or PDF</span>
                                <span className="hidden sm:inline">Upload image or PDF</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Internal Note & Stock Deduction */}
                    <div className="grid gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/30 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                      <input
                        type="text"
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Internal note for staff (optional)…"
                        className="h-11 w-full rounded-xl border border-amber-200/80 bg-white px-3.5 text-xs text-[#5C4308] placeholder:text-[#9A7A2E]/65 focus:border-amber-500/70 focus:outline-none focus:ring-2 focus:ring-amber-400/15 sm:h-10"
                      />
                      <label className="flex min-h-10 cursor-pointer items-center justify-between gap-2.5 whitespace-nowrap px-1 text-xs font-medium text-[#334155] sm:justify-start">
                        <span>Deduct stock</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={deductStock}
                          onClick={() => setDeductStock((v) => !v)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors sm:h-5 sm:w-9 ${
                            deductStock ? "bg-[#0D1A3D]" : "bg-[#CBD5E1]"
                          }`}
                        >
                          <span
                            className={`inline-block size-4.5 rounded-full bg-white shadow-xs transition-transform sm:size-3.5 ${
                              deductStock ? "translate-x-[23px] sm:translate-x-[19px]" : "translate-x-[3px]"
                            }`}
                          />
                        </button>
                      </label>
                    </div>

                    {/* Compact Final Review Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3EE] bg-[#F6F8FB] px-4 py-3 text-xs text-[#526379]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <strong className="font-semibold text-[#0D1A3D]">
                          {customerDisplayName}
                        </strong>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span>{activeChannelMeta.label}</span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span>{activeDeliveryMeta.label}</span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                        <span className="tabular-nums">
                          {totalBundles} {totalBundles === 1 ? "bundle" : "bundles"} ({totalPieces} pieces)
                        </span>
                      </div>
                      {paymentStatus === "Part Payment" && partPaidNum > 0 && (
                        <span className="font-semibold text-indigo-700 tabular-nums">
                          {formatNaira(partPaidNum)} now · {formatNaira(partBalanceDue)} due
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Inline Error Banner */}
              {formError && (
                <div
                  role="alert"
                  className="mx-4 mb-2.5 flex items-start justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 sm:mx-6 sm:mb-3"
                >
                  <span className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormError("")}
                    aria-label="Dismiss error"
                    className="shrink-0 cursor-pointer rounded-full p-0.5 text-rose-600 hover:bg-rose-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              {/* Sticky Summary Footer */}
              <div className="shrink-0 border-t border-[#E5EBF3] bg-white px-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-16px_rgba(13,26,61,0.16)] sm:px-6 sm:py-4 sm:shadow-none">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="flex items-baseline justify-between tabular-nums sm:block">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#64748B] sm:text-[10px] sm:tracking-[0.1em] sm:text-[#8494AB]">
                      Total · {totalBundles} {totalBundles === 1 ? "bundle" : "bundles"} ({totalPieces} pieces)
                    </p>
                    <strong className="font-display text-xl font-bold leading-tight tracking-[-0.02em] text-[#0D1A3D]">
                      {formatNaira(grandTotal)}
                    </strong>
                  </div>

                  <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:flex-wrap">
                    {step === 1 ? (
                      <>
                        <Button
                          type="button"
                          variant="outlineWhite"
                          shape="pill"
                          disabled={submitting}
                          onClick={onClose}
                          className="h-12 px-4 text-xs font-semibold normal-case tracking-normal sm:h-10"
                        >
                          Cancel
                        </Button>
                        <button
                          type="submit"
                          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] sm:h-10 sm:flex-none sm:text-xs"
                        >
                          <span>Next: Customer</span>
                          <ArrowRight className="size-4 sm:size-3.5" />
                        </button>
                      </>
                    ) : step === 2 ? (
                      <>
                        <Button
                          type="button"
                          variant="outlineWhite"
                          shape="pill"
                          onClick={() => setStep(1)}
                          className="h-12 px-3.5 text-xs font-semibold normal-case tracking-normal sm:h-10 sm:px-4"
                        >
                          <ArrowLeft className="size-4 sm:mr-1 sm:size-3.5" />
                          <span className="hidden sm:inline">Back</span>
                        </Button>
                        {channel === "walkin" && hasCustomer && (
                          <button
                            type="button"
                            onClick={() => goToStep(4)}
                            className="inline-flex h-12 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] active:scale-[0.98] sm:h-10 sm:px-4"
                          >
                            <span>Skip to Pay</span>
                          </button>
                        )}
                        <button
                          type="submit"
                          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] sm:h-10 sm:flex-none sm:text-xs"
                        >
                          <span>Next: Delivery</span>
                          <ArrowRight className="size-4 sm:size-3.5" />
                        </button>
                      </>
                    ) : step === 3 ? (
                      <>
                        <Button
                          type="button"
                          variant="outlineWhite"
                          shape="pill"
                          onClick={() => setStep(2)}
                          className="h-12 px-4 text-xs font-semibold normal-case tracking-normal sm:h-10"
                        >
                          <ArrowLeft className="mr-1 size-4 sm:size-3.5" />
                          Back
                        </Button>
                        <button
                          type="submit"
                          className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] sm:h-10 sm:flex-none sm:text-xs"
                        >
                          <span>Next: Payment</span>
                          <ArrowRight className="size-4 sm:size-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="outlineWhite"
                          shape="pill"
                          disabled={submitting}
                          onClick={() => setStep(3)}
                          className="h-12 px-4 text-xs font-semibold normal-case tracking-normal sm:h-10"
                        >
                          <ArrowLeft className="mr-1 size-4 sm:size-3.5" />
                          Back
                        </Button>
                        <button
                          type="submit"
                          disabled={submitting || uploading || cartItems.length === 0}
                          className={`inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-[13px] font-semibold text-white shadow-xs transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:flex-none sm:px-6 sm:text-xs ${
                            channel === "whatsapp"
                              ? "bg-emerald-600 hover:bg-emerald-700"
                              : "bg-[#0D1A3D] hover:bg-[#162857]"
                          }`}
                        >
                          <Check className="size-4 sm:size-3.5" />
                          <span>
                            {submitting ? (
                              "Creating..."
                            ) : (
                              <>
                                <span className="sm:hidden">Create Order</span>
                                <span className="hidden sm:inline">
                                  Create {activeChannelMeta.label} Order
                                </span>
                              </>
                            )}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </form>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
