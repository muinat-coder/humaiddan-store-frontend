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
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  Landmark,
  MapPin,
  Minus,
  Package,
  Phone,
  PieChart,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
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
import { formatNaira, toProperCase } from "@/lib/format";
import {
  getBundleSize,
  getEffectivePricing,
  getMinOrderQtyForRole,
  getUnitMeta,
  getUnitPriceForRole,
} from "@/services";
import { CustomerLookupInput } from "@/components/admin/CustomerLookupInput";
import { OrderDocumentModal } from "@/components/admin/OrderDocumentModal";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { StateCitySelect } from "@/components/admin/StateCitySelect";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

const STEPS = [
  { id: 1, title: "Items" },
  { id: 2, title: "Customer" },
  { id: 3, title: "Delivery" },
  { id: 4, title: "Payment" },
];

const ORDER_CHANNELS = [
  { id: "whatsapp", label: "WhatsApp", icon: WhatsAppIcon, dot: "bg-emerald-500" },
  { id: "walkin", label: "Walk-in", icon: Store, dot: "bg-amber-500" },
  { id: "phone", label: "Phone", icon: Phone, dot: "bg-sky-500" },
  { id: "admin", label: "Other", icon: Package, dot: "bg-[#0D1A3D]" },
];

// Aligned with A5 Delivery Slip palette (Sage, Slate Blue, Navy)
const DELIVERY_OPTIONS = [
  {
    id: "pickup",
    label: "Shop Pickup",
    hint: "Humaiddan Stores Shop · Free",
    icon: MapPin,
    activeCard: "border-[#2F7A55] bg-[#EFF7F2] ring-1 ring-[#2F7A55]/25",
    activeIcon: "bg-[#2F7A55] text-white",
    activeText: "text-[#235E42]",
  },
  {
    id: "dispatch",
    label: "Dispatch Rider",
    hint: "Doorstep delivery · Lagos & environs",
    icon: Bike,
    activeCard: "border-[#2B5680] bg-[#EFF5FA] ring-1 ring-[#2B5680]/25",
    activeIcon: "bg-[#2B5680] text-white",
    activeText: "text-[#1E4266]",
  },
  {
    id: "park",
    label: "Park Delivery",
    hint: "Interstate waybill · Tue & Fri",
    icon: Truck,
    activeCard: "border-[#0D1A3D] bg-[#EEF2F8] ring-1 ring-[#0D1A3D]/25",
    activeIcon: "bg-[#0D1A3D] text-white",
    activeText: "text-[#0D1A3D]",
  },
];

function isComingSoonProduct(product) {
  return String(product?.stockStatus || "").trim() === "Coming Soon";
}

function buildQuickOrderProductOption(p, effectiveRole) {
  const price = getUnitPriceForRole({ ...p, quantity: 1 }, effectiveRole);
  const unitShort = getUnitMeta(p)?.shortLabel || "bundle";
  const issue = getProductAvailabilityIssue(p, 1);
  const stockNum = typeof p.totalStock === "number" ? Math.max(0, p.totalStock) : null;
  const lowLimit = Math.max(1, Number(p.lowStockThreshold) || 5);

  const badges = [];
  if (issue?.kind === "coming_soon") {
    badges.push({
      label: "Coming Soon",
      className: "bg-[#EEF2FA] text-[#233A68] ring-1 ring-inset ring-[#C9D6EC]",
    });
  } else if (issue?.kind === "out_of_stock" || stockNum === 0) {
    badges.push({
      label: "Out of stock",
      className: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    });
  } else if (issue?.kind === "unavailable") {
    badges.push({
      label: String(p.status || "Unavailable"),
      className: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
    });
  } else if (stockNum !== null) {
    const isLow = stockNum <= lowLimit;
    badges.push({
      label: `${stockNum} left`,
      className: isLow
        ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
        : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    });
  }

  const descParts = [p.sku || "No SKU"];
  if (price > 0) {
    descParts.push(`${formatNaira(price)} / ${unitShort}`);
  } else if (!isComingSoonProduct(p)) {
    descParts.push("Price unset");
  }

  return {
    value: p._id || p.id,
    label: p.name,
    description: descParts.join(" · "),
    image: p.images?.[0] || "",
    badges,
  };
}

function getProductAvailabilityIssue(product, qty = 1) {
  if (!product) {
    return { kind: "unavailable", message: "Product not found - remove or swap" };
  }
  const status = String(product.status || "Active").trim();
  const stockStatus = String(product.stockStatus || "In Stock").trim();
  if (status && status !== "Active") {
    return {
      kind: "unavailable",
      message: `${status} product - not available for sale`,
    };
  }
  if (stockStatus === "Coming Soon") {
    return {
      kind: "coming_soon",
      message: "Coming Soon - remove or change before continuing",
    };
  }
  if (stockStatus === "Out of Stock") {
    return {
      kind: "out_of_stock",
      message: "Out of stock - remove or change before continuing",
    };
  }
  if (typeof product.totalStock === "number") {
    if (product.totalStock <= 0) {
      return {
        kind: "out_of_stock",
        available: 0,
        message: "Out of stock (0 available) - remove or change",
      };
    }
    if (qty > product.totalStock) {
      return {
        kind: "over_stock",
        available: product.totalStock,
        message: `Only ${product.totalStock} available in stock`,
      };
    }
  }
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function formatUnitSummary(items = []) {
  let bundles = 0;
  let bales = 0;
  let pieces = 0;
  for (const item of items) {
    const qty = Number(item?.quantity || 0);
    const type = String(item?.unitMeta?.type || item?.unitType || "bundle").toLowerCase();
    if (type === "bale") bales += qty;
    else if (type === "piece") pieces += qty;
    else bundles += qty;
  }
  const parts = [];
  if (bundles > 0) parts.push(`${bundles} ${bundles === 1 ? "bundle" : "bundles"}`);
  if (bales > 0) parts.push(`${bales} ${bales === 1 ? "bale" : "bales"}`);
  if (pieces > 0) parts.push(`${pieces} ${pieces === 1 ? "piece" : "pieces"}`);
  return parts.join(", ");
}

/**
 * Parses natural shorthand lines like:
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

function findProductMatches(term, catalog = [], limit = 8) {
  const scored = [];
  for (const p of catalog) {
    const score = scoreProductMatch(term, p);
    if (score >= 40) {
      scored.push({ product: p, score });
    }
  }
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aAvail = !getProductAvailabilityIssue(a.product, 1) ? 1 : 0;
    const bAvail = !getProductAvailabilityIssue(b.product, 1) ? 1 : 0;
    if (bAvail !== aAvail) return bAvail - aAvail;
    return String(a.product.name || "").localeCompare(String(b.product.name || ""));
  });
  return scored.slice(0, limit);
}

function resolveAutoMatch(matches = []) {
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0].product;
  const top = matches[0];
  const second = matches[1];
  // Exact SKU match (100) is always unambiguous; exact full name (95) is unambiguous
  // unless another product also scored >= 90.
  if (top.score === 100) return top.product;
  if (top.score === 95 && second.score < 90) return top.product;
  return null;
}

export function QuickWhatsAppOrderModal({ open, onClose, onCreated }) {
  const mockProducts = useAdminStore((state) => state.products);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const role = useSessionStore((state) => state.role);
  const isStaff = role === "staff";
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

  // Step 1: Shorthand + Matched Items
  const [shorthand, setShorthand] = useState("");
  const [manualItems, setManualItems] = useState([]);
  const [lineOverrides, setLineOverrides] = useState({});
  const [qtyOverrides, setQtyOverrides] = useState({});
  const [pickerValue, setPickerValue] = useState("");

  // Step 2: Customer
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomerDraft, setNewCustomerDraft] = useState(null);
  const [pricingTierOverride, setPricingTierOverride] = useState("");

  // Step 3: Delivery & Adjustments
  const [deliveryMethod, setDeliveryMethod] = useState("dispatch");
  const [stateInput, setStateInput] = useState("Lagos");
  const [addressInput, setAddressInput] = useState("");
  const [preferredPark, setPreferredPark] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [discount, setDiscount] = useState("");

  // Step 4: Payment, Reference, Receipt & Options
  const [paymentStatus, setPaymentStatus] = useState(
    isStaff ? "Awaiting Verification" : "Paid"
  );
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [partAmount, setPartAmount] = useState("");
  const [transferReference, setTransferReference] = useState("");
  const [adminNote, setAdminNote] = useState("");

  // Optional Receipt Upload
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const [receipt, setReceipt] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  const [isFinePointer, setIsFinePointer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [duplicatePrompts, setDuplicatePrompts] = useState({}); // { [pid]: { addedQty, baseQty } }
  const [swapItemPid, setSwapItemPid] = useState("");
  const [adjustmentsOpen, setAdjustmentsOpen] = useState(false);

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
    setPaymentStatus(isStaff ? "Awaiting Verification" : "Paid");
    setPartAmount("");
    setTransferReference("");
    setAdminNote("");
    setReceipt(null);
    setUploading(false);
    setUploadPct(0);
    setFormError("");
    setCreatedOrder(null);
    setDocModalOpen(false);
    setDuplicatePrompts({});
    setSwapItemPid("");
    setAdjustmentsOpen(false);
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
  }

  // Parse shorthand lines live against catalog (multi-match aware!)
  const parsedLines = useMemo(() => {
    const rawLines = shorthand
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    return rawLines.map((raw, idx) => {
      const parsed = parseShorthandLine(raw);
      const overrideId = lineOverrides[idx];
      if (overrideId) {
        const overridden = catalog.find((p) => (p._id || p.id) === overrideId) || null;
        return {
          idx,
          raw,
          term: parsed?.term || raw,
          qty: parsed?.qty || 1,
          product: overridden,
          matches: overridden ? [{ product: overridden, score: 100 }] : [],
          isAmbiguous: false,
        };
      }
      const matches = parsed ? findProductMatches(parsed.term, catalog, 8) : [];
      const autoProduct = resolveAutoMatch(matches);
      return {
        idx,
        raw,
        term: parsed?.term || raw,
        qty: parsed?.qty || 1,
        product: autoProduct,
        matches,
        isAmbiguous: !autoProduct && matches.length > 1,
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
      map.set(pid, {
        product: line.product,
        quantity: nextQty,
        occurrences: (prev?.occurrences || 0) + 1,
        firstQty: prev ? prev.firstQty : line.qty,
        extraQty: prev ? prev.extraQty + line.qty : 0,
      });
    }
    for (const mi of manualItems) {
      const pid = mi.product._id || mi.product.id;
      const prev = map.get(pid);
      const nextQty = (prev?.quantity || 0) + mi.quantity;
      map.set(pid, {
        product: mi.product,
        quantity: nextQty,
        occurrences: (prev?.occurrences || 0) + 1,
        firstQty: prev ? prev.firstQty : mi.quantity,
        extraQty: prev ? prev.extraQty + mi.quantity : 0,
      });
    }

    return Array.from(map.entries()).map(([pid, entry]) => {
      const qty =
        qtyOverrides[pid] !== undefined
          ? Math.max(1, qtyOverrides[pid])
          : entry.quantity;
      const pricing = getEffectivePricing(entry.product, qty, effectiveRole);
      const unitPrice = pricing.unitPrice;
      const unitMeta = getUnitMeta(entry.product);
      const minReq = getMinOrderQtyForRole(entry.product, effectiveRole);
      const availabilityIssue = getProductAvailabilityIssue(entry.product, qty);
      return {
        pid,
        product: entry.product,
        quantity: qty,
        occurrences: entry.occurrences,
        firstQty: entry.firstQty,
        extraQty: entry.extraQty,
        unitPrice,
        baseUnitPrice: pricing.baseUnitPrice,
        volumeDiscountApplied: pricing.savingsPerUnit,
        volumeDiscountTier: pricing.unlockedTier,
        discountLabel: pricing.discountLabel,
        lineTotal: unitPrice * qty,
        unitMeta,
        bundleSize: getBundleSize(entry.product),
        minReq,
        isMoqOverride: isDistributor && qty < minReq,
        availabilityIssue,
      };
    });
  }, [parsedLines, manualItems, qtyOverrides, effectiveRole, isDistributor]);

  const ambiguousLines = parsedLines.filter((l) => l.isAmbiguous);
  const unmatchedLines = parsedLines.filter((l) => !l.product && !l.isAmbiguous);
  const unavailableItems = cartItems.filter((i) => Boolean(i.availabilityIssue));
  const subtotal = cartItems.reduce((s, i) => s + i.lineTotal, 0);
  const discountNum = isStaff ? 0 : Number(stripDigits(discount)) || 0;
  const deliveryNum = deliveryMethod === "pickup" ? 0 : Number(stripDigits(deliveryFee)) || 0;
  const grandTotal = Math.max(0, subtotal - discountNum + deliveryNum);
  const unitSummary = formatUnitSummary(cartItems);
  const moqOverrideCount = cartItems.filter((i) => i.isMoqOverride).length;
  const partPaidNum = Math.min(grandTotal, Number(stripDigits(partAmount)) || 0);
  const partBalanceDue = Math.max(0, grandTotal - partPaidNum);

  const hasCustomer = Boolean(
    selectedCustomer ||
      (newCustomerDraft &&
        String(newCustomerDraft.firstName || "").trim().length >= 2 &&
        (stripDigits(newCustomerDraft.phone).length >= 7 ||
          EMAIL_RE.test(String(newCustomerDraft.email || "").trim())))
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

  function validateStep1() {
    if (cartItems.length === 0) {
      setFormError("Type at least 1 product or pick one below before continuing.");
      return false;
    }
    if (ambiguousLines.length > 0) {
      setFormError(
        `Choose a product for "${ambiguousLines[0].raw}" (${ambiguousLines[0].matches.length} matches found) before continuing.`
      );
      return false;
    }
    if (unavailableItems.length > 0) {
      const first = unavailableItems[0];
      setFormError(
        `${first.product.name}: ${first.availabilityIssue.message}. Remove or change it to continue.`
      );
      return false;
    }
    setFormError("");
    return true;
  }

  function validateStep2() {
    if (!selectedCustomer && !newCustomerDraft) {
      setFormError("Select an existing customer or add a valid new buyer.");
      return false;
    }
    if (selectedCustomer) {
      const status = String(selectedCustomer.status || "").toLowerCase();
      if (
        !String(selectedCustomer.name || "").trim() ||
        selectedCustomer.isActive === false ||
        selectedCustomer.isDeleted === true ||
        ["archived", "blocked", "suspended", "deleted", "inactive"].includes(status)
      ) {
        setFormError("Selected customer account is inactive or invalid. Choose another user.");
        return false;
      }
      if (selectedCustomer.email && !EMAIL_RE.test(String(selectedCustomer.email).trim())) {
        setFormError("Selected customer has an invalid email address.");
        return false;
      }
    }
    if (newCustomerDraft) {
      const firstName = String(newCustomerDraft.firstName || "").trim();
      const phoneRaw = String(newCustomerDraft.phone || "").trim();
      const phoneDigits = stripDigits(phoneRaw);
      const email = String(newCustomerDraft.email || "").trim();
      if (firstName.length < 2) {
        setFormError("Enter a valid first name (at least 2 characters).");
        return false;
      }
      if (!phoneRaw && !email) {
        setFormError("Enter a phone number or an email address.");
        return false;
      }
      if (phoneRaw && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
        setFormError("Enter a valid phone number (7 to 15 digits).");
        return false;
      }
      if (email && !EMAIL_RE.test(email)) {
        setFormError("Enter a valid email address.");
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

  function updateLineQty(pid, nextQty) {
    const safeQty = Math.max(1, Math.floor(Number(nextQty) || 1));
    setQtyOverrides((prev) => ({ ...prev, [pid]: safeQty }));
    // Keep shorthand text box in sync when this product occupies a single line
    const matchingLines = parsedLines.filter(
      (l) => l.product && (l.product._id || l.product.id) === pid
    );
    if (matchingLines.length === 1) {
      const targetLine = matchingLines[0];
      const nextRawLines = parsedLines.map((l) =>
        l.idx === targetLine.idx ? `${l.term} ${safeQty}` : l.raw
      );
      setShorthand(nextRawLines.join("\n"));
    }
  }

  function addManualProduct(productId) {
    if (!productId) return;
    const prod = catalog.find((p) => (p._id || p.id) === productId);
    if (!prod) return;
    const pid = prod._id || prod.id;
    const existing = cartItems.find((i) => i.pid === pid);

    if (existing) {
      // Highlight existing item with Merge / Change option instead of silently duplicating
      setDuplicatePrompts((prev) => ({
        ...prev,
        [pid]: {
          baseQty: existing.quantity,
          addedQty: (prev[pid]?.addedQty || 0) + 1,
        },
      }));
      setPickerValue("");
      toast.info(`${prod.name} is already in this order - merge or change it below.`, {
        duration: 2400,
      });
      return;
    }

    // Append directly to the shorthand text box and pin lineOverride so line counts stay 1:1 aligned
    const existingRawLines = shorthand
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const nextIdx = existingRawLines.length;
    const nextLine = `${prod.name} 1`;
    setShorthand([...existingRawLines, nextLine].join("\n"));
    setLineOverrides((prev) => ({ ...prev, [nextIdx]: pid }));
    setPickerValue("");
    const issue = getProductAvailabilityIssue(prod, 1);
    if (issue) {
      toast.error(`${prod.name}: ${issue.message}`);
      setFormError(`${prod.name}: ${issue.message}. Remove or change it to continue.`);
    } else {
      setFormError("");
      if (!isFinePointer) {
        toast.success(`Added ${prod.name}`, { duration: 1400 });
      }
    }
  }

  function mergeDuplicateItem(pid, mergedQty) {
    const safeQty = Math.max(1, mergedQty);
    const prod = catalog.find((p) => (p._id || p.id) === pid);
    // Collapse any duplicate shorthand lines for this product into a single clean line
    const nextLines = [];
    const nextOverrides = {};
    let inserted = false;
    for (const line of parsedLines) {
      const linePid = line.product ? line.product._id || line.product.id : null;
      if (linePid === pid) {
        if (!inserted) {
          const newIdx = nextLines.length;
          nextLines.push(`${prod?.name || line.term} ${safeQty}`);
          nextOverrides[newIdx] = pid;
          inserted = true;
        }
        continue;
      }
      const newIdx = nextLines.length;
      nextLines.push(line.raw);
      if (lineOverrides[line.idx]) {
        nextOverrides[newIdx] = lineOverrides[line.idx];
      }
    }
    setManualItems((prev) => prev.filter((m) => (m.product._id || m.product.id) !== pid));
    if (!inserted && prod) {
      const newIdx = nextLines.length;
      nextLines.push(`${prod.name} ${safeQty}`);
      nextOverrides[newIdx] = pid;
    }
    setShorthand(nextLines.join("\n"));
    setLineOverrides(nextOverrides);
    setQtyOverrides((prev) => ({ ...prev, [pid]: safeQty }));
    setDuplicatePrompts((prev) => {
      const next = { ...prev };
      delete next[pid];
      return next;
    });
    setFormError("");
    toast.success("Merged into one item line");
  }

  function keepSingleItemQty(pid, keepQty) {
    mergeDuplicateItem(pid, Math.max(1, keepQty));
    setSwapItemPid("");
  }

  function replaceCartItem(oldPid, newPid) {
    if (!newPid || newPid === oldPid) {
      setSwapItemPid("");
      return;
    }
    const newProd = catalog.find((p) => (p._id || p.id) === newPid);
    if (!newProd) return;
    const oldItem = cartItems.find((i) => i.pid === oldPid);
    const carryQty = oldItem?.quantity || 1;

    // Replace directly inside shorthand & remap lineOverrides so lines stay aligned
    const nextLines = [];
    const nextOverrides = {};
    let replaced = false;
    for (const line of parsedLines) {
      const linePid = line.product ? line.product._id || line.product.id : null;
      if (linePid === oldPid) {
        if (!replaced) {
          const newIdx = nextLines.length;
          nextLines.push(`${newProd.name} ${carryQty}`);
          nextOverrides[newIdx] = newPid;
          replaced = true;
        }
        continue;
      }
      const newIdx = nextLines.length;
      nextLines.push(line.raw);
      if (lineOverrides[line.idx]) {
        nextOverrides[newIdx] = lineOverrides[line.idx];
      }
    }
    setManualItems((prev) => prev.filter((m) => (m.product._id || m.product.id) !== oldPid));
    if (!replaced) {
      const newIdx = nextLines.length;
      nextLines.push(`${newProd.name} ${carryQty}`);
      nextOverrides[newIdx] = newPid;
    }
    setShorthand(nextLines.join("\n"));
    setLineOverrides(nextOverrides);
    setQtyOverrides((prev) => {
      const next = { ...prev };
      delete next[oldPid];
      next[newPid] = carryQty;
      return next;
    });
    setSwapItemPid("");
    setDuplicatePrompts((prev) => {
      const next = { ...prev };
      delete next[oldPid];
      return next;
    });
    const issue = getProductAvailabilityIssue(newProd, carryQty);
    if (issue) {
      toast.error(`${newProd.name}: ${issue.message}`);
      setFormError(`${newProd.name}: ${issue.message}.`);
    } else {
      setFormError("");
      toast.success(`Changed to ${newProd.name}`);
    }
  }

  function removeCartItem(pid) {
    setManualItems((prev) => prev.filter((m) => (m.product._id || m.product.id) !== pid));
    // Rebuild BOTH shorthand and remapped lineOverrides so removed Coming Soon / overridden items never linger
    const nextLines = [];
    const nextOverrides = {};
    for (const line of parsedLines) {
      const linePid = line.product ? line.product._id || line.product.id : null;
      const overridePid = lineOverrides[line.idx];
      if (linePid === pid || overridePid === pid) {
        continue;
      }
      const newIdx = nextLines.length;
      nextLines.push(line.raw);
      if (overridePid) {
        nextOverrides[newIdx] = overridePid;
      }
    }
    setShorthand(nextLines.join("\n"));
    setLineOverrides(nextOverrides);
    setQtyOverrides((prev) => {
      const next = { ...prev };
      delete next[pid];
      return next;
    });
    setDuplicatePrompts((prev) => {
      const next = { ...prev };
      delete next[pid];
      return next;
    });
    setFormError((prev) => (prev && prev.toLowerCase().includes("coming soon") ? "" : prev));
    if (swapItemPid === pid) setSwapItemPid("");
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
        street: deliveryMethod === "pickup" ? "Humaiddan Stores Shop" : toProperCase(addressInput),
        city: deliveryMethod === "pickup" ? "Lagos" : toProperCase(stateInput),
        state: deliveryMethod === "pickup" ? "Lagos" : toProperCase(stateInput),
        preferredPark: deliveryMethod === "park" ? toProperCase(preferredPark) : "",
        notes: deliveryNote.trim(),
      },
      paymentMethod,
      paymentStatus: isStaff ? "Awaiting Verification" : paymentStatus,
      ...(!isStaff && paymentStatus === "Part Payment"
        ? { amountPaid: partPaidNum }
        : {}),
      transferReference: transferReference.trim(),
      receipt,
      discount: discountNum,
      deliveryFee: deliveryNum,
      deductStock: true,
      adminNote: adminNote.trim(),
      ...(selectedCustomer?.userId
        ? { userId: selectedCustomer.userId }
        : newCustomerDraft
          ? {
              createNewUser: true,
              newCustomer: {
                ...newCustomerDraft,
                title: toProperCase(newCustomerDraft.title || ""),
                firstName: toProperCase(newCustomerDraft.firstName || ""),
                lastName: toProperCase(newCustomerDraft.lastName || ""),
                businessName: toProperCase(newCustomerDraft.businessName || ""),
              },
            }
          : {
              customer: {
                name: toProperCase(selectedCustomer.name),
                email: selectedCustomer.email || "",
                phone: selectedCustomer.phone || "",
                businessName: toProperCase(selectedCustomer.businessName || ""),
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
      const mergedOrder = order
        ? { ...order, stockDeducted: Boolean(res?.meta?.stockDeducted ?? order?.stockDeducted) }
        : order;
      setCreatedOrder(mergedOrder);
      toast.success(
        `Order ${order?.orderRef || ""} created${order?.customer?.name ? ` for ${order.customer.name}` : ""}!`
      );
      onCreated?.(mergedOrder);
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

  const ChannelIcon = activeChannelMeta.icon;
  const currentStepTitle = STEPS[step - 1]?.title || "Items";
  const progressPct = createdOrder ? 100 : (step / STEPS.length) * 100;
  const createdIsPaid =
    String(createdOrder?.paymentStatus || "").toLowerCase() === "paid";

  return (
    <>
      <DialogPrimitive.Root
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !submitting && !docModalOpen) onClose?.();
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
          <DialogPrimitive.Content
            onKeyDown={handleKeyDown}
            className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-white focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[90dvh] sm:w-[min(96vw,740px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:border-[#DCE3EE] sm:shadow-[0_32px_70px_-20px_rgba(13,26,61,0.38)] lg:max-h-[88dvh] lg:w-[min(94vw,820px)] xl:w-[min(90vw,880px)]"
          >
            {/* Unified Slim Header Bar (52px mobile / 56px desktop) */}
            <header className="shrink-0 bg-[#0D1A3D] pt-[env(safe-area-inset-top)] text-white">
              <div className="flex h-[52px] items-center justify-between gap-2.5 px-3.5 sm:h-14 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  {!createdOrder && step > 1 ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep((s) => Math.max(1, s - 1))}
                      aria-label="Go back to previous step"
                      className="inline-flex size-9 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-[0.95] disabled:opacity-50"
                    >
                      <ArrowLeft className="size-4" />
                    </button>
                  ) : (
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${
                        createdOrder
                          ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/35"
                          : channel === "whatsapp"
                            ? "bg-emerald-500/20 text-emerald-300 ring-emerald-400/35"
                            : channel === "walkin"
                              ? "bg-amber-500/20 text-amber-300 ring-amber-400/35"
                              : channel === "phone"
                                ? "bg-sky-500/20 text-sky-300 ring-sky-400/35"
                                : "bg-white/12 text-[#EAD08B] ring-white/20"
                      }`}
                    >
                      {createdOrder ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <ChannelIcon className="size-4" />
                      )}
                    </span>
                  )}
                  <div className="min-w-0">
                    <DialogPrimitive.Title className="truncate font-display text-[15px] font-semibold leading-tight tracking-[-0.015em] text-white sm:text-base">
                      {createdOrder
                        ? `Order Created · ${createdOrder.orderRef}`
                        : `New Order · ${currentStepTitle}`}
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="sr-only">
                      {createdOrder
                        ? "Print, download, or view the newly created order."
                        : `Step ${step} of ${STEPS.length}: ${currentStepTitle} for ${activeChannelMeta.label} order`}
                    </DialogPrimitive.Description>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!createdOrder && (
                    <span className="inline-flex h-6 items-center rounded-full bg-white/12 px-2.5 text-[11px] font-semibold text-[#EAD08B] tabular-nums ring-1 ring-inset ring-white/15">
                      {step}/{STEPS.length}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onClose}
                    aria-label="Close modal"
                    className="inline-flex size-9 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white active:scale-[0.95] disabled:opacity-50"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              {/* Thin 3px Gold Progress Bar */}
              <div className="h-[3px] w-full bg-white/12" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
                <div
                  className="h-full bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B] transition-[width] duration-200 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </header>

            {createdOrder ? (
              (() => {
                const createdItems = Array.isArray(createdOrder.items) ? createdOrder.items : [];
                const createdUnits = formatUnitSummary(createdItems);
                const createdPayKey = String(createdOrder.paymentStatus || "").toLowerCase();
                const createdPayTone =
                  createdPayKey === "paid"
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : createdPayKey === "part payment"
                      ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                      : createdPayKey === "verified"
                        ? "bg-sky-50 text-sky-700 ring-sky-200"
                        : "bg-amber-50 text-amber-800 ring-amber-200";
                const createdDeliveryLabel =
                  createdOrder.deliveryMethod === "pickup"
                    ? "Shop Pickup"
                    : createdOrder.deliveryMethod === "park"
                      ? "Park Delivery"
                      : "Dispatch Rider";
                const createdSubtotal = Number(createdOrder.subtotal) || 0;
                const createdDeliveryFee = Number(createdOrder.deliveryFee) || 0;
                const createdDiscount = Number(createdOrder.discount) || 0;
                const createdTotal = Number(createdOrder.total) || 0;
                const createdPaid = Number(createdOrder.amountPaid) || 0;
                const createdBalance = Number(createdOrder.balanceDue) || 0;

                return (
                  <div className="flex min-h-0 flex-1 flex-col">
                    <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
                      {/* Success Banner with Order Number, Customer Name & Status Pills */}
                      <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-white to-sky-50/60 p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                              <CheckCircle2 className="size-6" strokeWidth={2.2} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-emerald-700">
                                Order created successfully
                              </p>
                              <p className="mt-0.5 font-display text-xl font-bold tracking-[-0.02em] text-[#0D1A3D] tabular-nums sm:text-2xl">
                                {createdOrder.orderRef}
                              </p>
                              <p className="mt-0.5 text-sm font-semibold text-[#1E293B]">
                                {createdOrder.customer?.name || "Customer"}
                                {createdOrder.customer?.businessName
                                  ? ` · ${createdOrder.customer.businessName}`
                                  : ""}
                              </p>
                              <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                                {[
                                  createdOrder.customer?.phone || "",
                                  createdDeliveryLabel,
                                  createdOrder.paymentMethod || "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 sm:max-w-[200px] sm:justify-end">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${createdPayTone}`}
                            >
                              {createdOrder.paymentStatus || "Awaiting Verification"}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-[#F1F5FA] px-2.5 py-1 text-[11px] font-semibold text-[#334155] ring-1 ring-inset ring-[#DCE4F0]">
                              {createdOrder.status || "Order Placed"}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${
                                createdOrder.stockDeducted
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-slate-50 text-slate-600 ring-slate-200"
                              }`}
                            >
                              {createdOrder.stockDeducted ? "Stock deducted" : "Stock not deducted"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Ordered Items Table */}
                      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                        {/* Desktop / Tablet Table */}
                        <table className="hidden w-full border-collapse text-left text-xs tabular-nums sm:table">
                          <thead>
                            <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                              <th
                                scope="col"
                                className="py-2.5 pl-4 pr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Item
                              </th>
                              <th
                                scope="col"
                                className="w-[78px] px-2 py-2.5 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Qty
                              </th>
                              <th
                                scope="col"
                                className="w-[104px] whitespace-nowrap px-2 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Unit Price
                              </th>
                              <th
                                scope="col"
                                className="w-[112px] whitespace-nowrap py-2.5 pl-2 pr-4 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Total
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8EEF5]">
                            {createdItems.map((item, idx) => {
                              const unitType = String(item?.unitType || "bundle").toLowerCase();
                              const qty = Number(item?.quantity) || 0;
                              const unitWord =
                                unitType === "piece"
                                  ? qty === 1 ? "piece" : "pieces"
                                  : unitType === "bale"
                                    ? qty === 1 ? "bale" : "bales"
                                    : qty === 1 ? "bundle" : "bundles";
                              const unitSub =
                                unitType === "piece"
                                  ? "Single piece"
                                  : unitType === "bale"
                                    ? item?.baleSizeLabel
                                      ? `Bale · ${item.baleSizeLabel}`
                                      : "Whole bale"
                                    : `${item?.bundleSize || 10} pcs/bundle`;
                              return (
                                <tr
                                  key={`${item?.productId || item?.sku || idx}-${idx}`}
                                  className="odd:bg-white even:bg-[#F8FAFC]"
                                >
                                  <td className="py-3 pl-4 pr-3 align-middle">
                                    <div className="flex items-center gap-3">
                                      <div className="flex h-11 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/8">
                                        {item?.image ? (
                                          <img
                                            src={getCloudinaryUrl(item.image, "thumb")}
                                            alt={item.name || "Product"}
                                            className="size-full object-cover object-[50%_18%]"
                                          />
                                        ) : (
                                          <Package className="size-4 text-[#94A3B8]" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#0D1A3D]">
                                          {item?.name || "Item"}
                                        </p>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B]">
                                          {item?.sku && (
                                            <span className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                                              {item.sku}
                                            </span>
                                          )}
                                          <span>{unitSub}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-2 py-3 text-center align-middle">
                                    <span className="inline-flex min-w-[30px] items-center justify-center rounded-full border border-[#DCE4F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-semibold text-[#0D1A3D]">
                                      {qty}
                                    </span>
                                    <p className="mt-0.5 text-[10px] text-[#64748B]">{unitWord}</p>
                                  </td>
                                  <td className="whitespace-nowrap px-2 py-3 text-right align-middle text-[12px] text-[#5B6C84]">
                                    {formatNaira(item?.unitPrice)}
                                  </td>
                                  <td className="whitespace-nowrap py-3 pl-2 pr-4 text-right align-middle font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                                    {formatNaira(item?.lineTotal)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Mobile List */}
                        <ul className="divide-y divide-[#E8EEF5] sm:hidden">
                          {createdItems.map((item, idx) => {
                            const unitType = String(item?.unitType || "bundle").toLowerCase();
                            const qty = Number(item?.quantity) || 0;
                            const unitWord =
                              unitType === "piece"
                                ? qty === 1 ? "piece" : "pieces"
                                : unitType === "bale"
                                  ? qty === 1 ? "bale" : "bales"
                                  : qty === 1 ? "bundle" : "bundles";
                            return (
                              <li
                                key={`mob-created-${item?.productId || idx}-${idx}`}
                                className="flex items-start justify-between gap-3 px-4 py-3 odd:bg-white even:bg-[#F8FAFC]"
                              >
                                <div className="flex min-w-0 items-start gap-2.5">
                                  <div className="flex h-11 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/8">
                                    {item?.image ? (
                                      <img
                                        src={getCloudinaryUrl(item.image, "thumb")}
                                        alt={item.name || "Product"}
                                        className="size-full object-cover object-[50%_18%]"
                                      />
                                    ) : (
                                      <Package className="size-4 text-[#94A3B8]" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#0D1A3D]">
                                      {item?.name || "Item"}
                                    </p>
                                    {item?.sku && (
                                      <span className="mt-0.5 inline-block rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                                        {item.sku}
                                      </span>
                                    )}
                                    <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                                      {qty} {unitWord} × {formatNaira(item?.unitPrice)}
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 font-display text-[13.5px] font-semibold text-[#0D1A3D] tabular-nums">
                                  {formatNaira(item?.lineTotal)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {/* Totals Breakdown Footer */}
                        <div className="space-y-1.5 border-t border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3 text-xs tabular-nums">
                          <div className="flex items-center justify-between text-[#526379]">
                            <span>Subtotal{createdUnits ? ` (${createdUnits})` : ""}</span>
                            <span className="font-medium text-[#0D1A3D]">
                              {formatNaira(createdSubtotal || createdTotal)}
                            </span>
                          </div>
                          {createdDeliveryFee > 0 && (
                            <div className="flex items-center justify-between text-[#526379]">
                              <span>Delivery fee</span>
                              <span className="font-medium text-sky-800">
                                +{formatNaira(createdDeliveryFee)}
                              </span>
                            </div>
                          )}
                          {createdDiscount > 0 && (
                            <div className="flex items-center justify-between text-[#526379]">
                              <span>Discount</span>
                              <span className="font-semibold text-emerald-700">
                                -{formatNaira(createdDiscount)}
                              </span>
                            </div>
                          )}
                          <div className="flex items-baseline justify-between border-t border-[#DCE4F0] pt-2">
                            <span className="font-semibold text-[#0D1A3D]">Total</span>
                            <strong className="font-display text-base font-bold text-[#0D1A3D]">
                              {formatNaira(createdTotal)}
                            </strong>
                          </div>
                          {createdPaid > 0 && createdBalance > 0 && (
                            <div className="flex items-center justify-between pt-0.5 text-[11.5px]">
                              <span className="font-medium text-emerald-700">
                                Paid: {formatNaira(createdPaid)}
                              </span>
                              <span className="font-semibold text-amber-700">
                                Balance due: {formatNaira(createdBalance)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Sticky Actions Footer */}
                    <footer className="shrink-0 space-y-2.5 border-t border-[#E5EBF3] bg-white px-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setDocModalOpen(true)}
                          className="inline-flex h-11 w-full cursor-pointer touch-manipulation select-none items-center justify-center gap-2 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98]"
                        >
                          <Printer className="size-4" />
                          <span>
                            Print / Download {createdIsPaid ? "Receipt" : "Invoice"}
                          </span>
                        </button>
                        <Link
                          href={`/admin/orders/${encodeURIComponent(createdOrder.orderRef)}`}
                          onClick={onClose}
                          className="inline-flex h-11 w-full touch-manipulation select-none items-center justify-center gap-2 rounded-xl border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] active:scale-[0.98]"
                        >
                          <span>View Order</span>
                          <ArrowRight className="size-4" />
                        </Link>
                      </div>
                      <Button
                        type="button"
                        variant="outlineWhite"
                        shape="pill"
                        onClick={resetAll}
                        className="h-10 w-full touch-manipulation select-none text-xs font-semibold normal-case tracking-normal"
                      >
                        Add Another Order
                      </Button>
                    </footer>
                  </div>
                );
              })()
            ) : (
              <form
                noValidate
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                onSubmit={handleFormSubmit}
                className="flex min-h-0 flex-1 flex-col"
              >
                {/* Compact Clickable Step Bar (tablet, POS, laptop, desktop) */}
                <div className="hidden shrink-0 items-center gap-1 border-b border-[#E8EEF5] bg-[#FAFBFD] px-5 py-2 sm:flex">
                  {STEPS.map((s, idx) => {
                    const isCurrent = step === s.id;
                    const isDone = step > s.id;
                    return (
                      <div key={s.id} className="flex flex-1 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => goToStep(s.id)}
                          className={`inline-flex h-7 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold transition-colors ${
                            isCurrent
                              ? "bg-[#0D1A3D] text-white"
                              : isDone
                                ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "text-[#64748B] hover:bg-[#EEF2F7] hover:text-[#0D1A3D]"
                          }`}
                        >
                          <span
                            className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                              isCurrent
                                ? "bg-white/20 text-[#EAD08B]"
                                : isDone
                                  ? "bg-emerald-600 text-white"
                                  : "bg-[#E2E8F0] text-[#475569]"
                            }`}
                          >
                            {isDone ? <Check className="size-2.5" strokeWidth={3} /> : s.id}
                          </span>
                          <span className="truncate">{s.title}</span>
                        </button>
                        {idx < STEPS.length - 1 && (
                          <span aria-hidden="true" className="h-px w-2 shrink-0 bg-[#DCE3EE]" />
                        )}
                      </div>
                    );
                  })}
                </div>
                {/* Scrollable Step Body */}
                <div
                  ref={scrollBodyRef}
                  className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3.5 py-3.5 sm:px-5 sm:py-4"
                >
                  {/* ==================== STEP 1: ITEMS ==================== */}
                  {step === 1 && (
                    <div className="space-y-3.5">
                      {/* Single-row Channel Chip Strip */}
                      <div
                        role="radiogroup"
                        aria-label="Order channel"
                        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
                      >
                        {ORDER_CHANNELS.map(({ id, label, icon: Icon, dot }) => {
                          const active = channel === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => handleSelectChannel(id)}
                              className={`inline-flex h-9 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors active:scale-[0.97] ${
                                active
                                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white shadow-[0_4px_10px_-6px_rgba(13,26,61,0.5)]"
                                  : "border-[#DCE3EE] bg-[#F8FAFC] text-[#475569] hover:border-[#9EB0C8] hover:text-[#0D1A3D]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`size-1.5 shrink-0 rounded-full ${active ? "bg-[#EAD08B]" : dot}`}
                              />
                              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* 1. Order Text Box FIRST & Expanded by Default */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="wa-shorthand"
                            className="text-xs font-semibold text-[#0D1A3D]"
                          >
                            Paste or type order text
                          </label>
                          <span className="text-[11px] text-[#64748B] tabular-nums">
                            {loadingCatalog
                              ? "Loading…"
                              : parsedLines.length > 0
                                ? `${parsedLines.length} ${parsedLines.length === 1 ? "line" : "lines"} · ${cartItems.length} matched`
                                : `${catalog.length} products`}
                          </span>
                        </div>
                        <textarea
                          id="wa-shorthand"
                          name="hmd_ord_lines"
                          rows={4}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          data-lpignore="true"
                          data-1p-ignore="true"
                          data-bwignore="true"
                          data-form-type="other"
                          value={shorthand}
                          onChange={(e) => {
                            setShorthand(e.target.value);
                            setLineOverrides({});
                          }}
                          placeholder={`pat pat 2\nadult jeans x3\ndrs-001 1`}
                          className="w-full rounded-xl border border-[#CBD5E1] bg-[#FAFBFD] px-3.5 py-2.5 font-mono text-base leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:text-sm"
                        />
                        <p className="text-[11px] text-[#64748B]">
                          1 item per line with quantity (for example: <span className="font-mono text-[#475569]">pat pat 2</span>). Short words with multiple matches let you pick below.
                        </p>
                      </div>

                      {/* 2. Tap to Search / Add Product directly below */}
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-[#5B6C84]">
                          Or search and add a product
                        </span>
                        <Select
                          value={pickerValue}
                          onValueChange={addManualProduct}
                          placeholder={
                            loadingCatalog
                              ? "Loading products…"
                              : "+ Tap to search & add product…"
                          }
                          searchPlaceholder="Search product name or SKU…"
                          searchable
                          size="default"
                          shape="rounded"
                          popoverWidth="auto"
                          className="h-11 w-full text-sm sm:h-10 sm:text-xs"
                          options={catalog
                            .filter((p) => !isComingSoonProduct(p))
                            .map((p) => buildQuickOrderProductOption(p, effectiveRole))}
                        />
                      </div>

                      {moqOverrideCount > 0 && (
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#475569] ring-1 ring-inset ring-slate-200">
                            <AlertTriangle className="size-3 text-[#64748B]" />
                            <span>
                              {moqOverrideCount} {moqOverrideCount === 1 ? "item is" : "items are"} below the usual distributor minimum (allowed for manual orders)
                            </span>
                          </span>
                        </div>
                      )}

                      {ambiguousLines.length > 0 && (
                        <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/75 p-3">
                          <p className="text-[11.5px] font-semibold text-sky-950">
                            Multiple matches found for {ambiguousLines.length}{" "}
                            {ambiguousLines.length === 1 ? "line" : "lines"} — choose the right product:
                          </p>
                          {ambiguousLines.map((al) => (
                            <div
                              key={`amb-${al.idx}`}
                              className="space-y-2 rounded-xl border border-sky-200/80 bg-white p-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="rounded bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-900 ring-1 ring-inset ring-sky-200">
                                    {al.raw}
                                  </span>
                                  <span className="text-[11px] text-[#64748B] tabular-nums">
                                    Qty {al.qty} · {al.matches.length} matches
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextLines = [];
                                    const nextOverrides = {};
                                    for (const line of parsedLines) {
                                      if (line.idx === al.idx) continue;
                                      const newIdx = nextLines.length;
                                      nextLines.push(line.raw);
                                      if (lineOverrides[line.idx]) {
                                        nextOverrides[newIdx] = lineOverrides[line.idx];
                                      }
                                    }
                                    setShorthand(nextLines.join("\n"));
                                    setLineOverrides(nextOverrides);
                                  }}
                                  className="cursor-pointer text-[11px] font-semibold text-[#64748B] hover:text-rose-600"
                                >
                                  Remove line
                                </button>
                              </div>
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {al.matches.map(({ product: mp }) => {
                                  const mpId = mp._id || mp.id;
                                  const mpPrice = getUnitPriceForRole(
                                    { ...mp, quantity: al.qty },
                                    effectiveRole
                                  );
                                  const mpIssue = getProductAvailabilityIssue(mp, al.qty);
                                  const mpUnit = getUnitMeta(mp)?.shortLabel || "bundle";
                                  return (
                                    <button
                                      key={mpId}
                                      type="button"
                                      onClick={() => {
                                        setLineOverrides((prev) => ({
                                          ...prev,
                                          [al.idx]: mpId,
                                        }));
                                        setFormError("");
                                      }}
                                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                                        mpIssue
                                          ? "border-[#E5EBF3] bg-[#F8FAFC] opacity-75 hover:border-amber-300"
                                          : "border-[#DCE3EE] bg-white hover:border-[#0D1A3D] hover:bg-[#F4F7FC]"
                                      }`}
                                    >
                                      <div className="flex h-10 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9] ring-1 ring-black/5">
                                        {mp.images?.[0] ? (
                                          <img
                                            src={getCloudinaryUrl(mp.images[0], "thumb")}
                                            alt={mp.name}
                                            className="size-full object-cover object-[50%_18%]"
                                          />
                                        ) : (
                                          <Package className="size-3.5 text-[#94A3B8]" />
                                        )}
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                                          {mp.name}
                                        </p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B] tabular-nums">
                                          {mp.sku && <span className="font-mono">{mp.sku}</span>}
                                          {mpPrice > 0 && !isComingSoonProduct(mp) && (
                                            <span>
                                              · {formatNaira(mpPrice)}/{mpUnit}
                                            </span>
                                          )}
                                          {mpIssue ? (
                                            <span className="rounded bg-rose-50 px-1 py-0.5 text-[9.5px] font-semibold text-rose-700">
                                              {mpIssue.kind === "coming_soon"
                                                ? "Coming Soon"
                                                : mpIssue.kind === "out_of_stock"
                                                  ? "Out of stock"
                                                  : "Check stock"}
                                            </span>
                                          ) : typeof mp.totalStock === "number" ? (
                                            <span className="rounded bg-emerald-50 px-1 py-0.5 text-[9.5px] font-semibold text-emerald-700">
                                              {mp.totalStock} left
                                            </span>
                                          ) : null}
                                        </p>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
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
                                className="w-full min-w-[200px] sm:w-auto"
                                options={catalog
                                  .filter((p) => !isComingSoonProduct(p))
                                  .map((p) => buildQuickOrderProductOption(p, effectiveRole))}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Matched Items List (with availability, stock, and duplicate highlights) */}
                      {cartItems.length > 0 && (
                        <ul className="divide-y divide-[#EDF1F7] overflow-hidden rounded-xl border border-[#DCE3EE] bg-white">
                          {cartItems.map((item) => {
                            const dupPrompt = duplicatePrompts[item.pid];
                            const hasMultiLineDup = item.occurrences > 1 && !dupPrompt;
                            const isHighlightedDup = Boolean(dupPrompt) || hasMultiLineDup;
                            const issue = item.availabilityIssue;
                            const mergedQty = dupPrompt
                              ? dupPrompt.baseQty + dupPrompt.addedQty
                              : item.quantity;
                            const isSwapping = swapItemPid === item.pid;

                            return (
                              <li
                                key={item.pid}
                                className={`flex flex-col gap-2.5 px-3 py-3 transition-colors sm:px-3.5 sm:py-2.5 ${
                                  issue
                                    ? "bg-rose-50/75 ring-1 ring-inset ring-rose-300"
                                    : isHighlightedDup
                                      ? "bg-[#FBF8F2] ring-2 ring-inset ring-[#C9A24B]/60"
                                      : ""
                                }`}
                              >
                                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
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
                                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                                        {item.product.sku && (
                                          <span className="font-mono font-medium text-[#475569]">
                                            {item.product.sku}
                                          </span>
                                        )}
                                        <span>
                                          · {formatNaira(item.unitPrice)} /{" "}
                                          {item.unitMeta?.shortLabel || "bundle"}
                                        </span>
                                        {item.volumeDiscountApplied > 0 && (
                                          <>
                                            <span className="text-[#94A3B8] line-through tabular-nums">
                                              {formatNaira(item.baseUnitPrice)}
                                            </span>
                                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                              {item.discountLabel || "Bulk discount"}
                                            </span>
                                          </>
                                        )}
                                        {typeof item.product.totalStock === "number" && !issue && (
                                          <span className="text-[#475569] tabular-nums">
                                            · {item.product.totalStock} in stock
                                          </span>
                                        )}
                                        {item.isMoqOverride && !issue && (
                                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                                            Below MOQ ({item.minReq})
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between gap-2.5 pl-[52px] sm:shrink-0 sm:justify-end sm:pl-0">
                                    <div className="inline-flex items-center rounded-full border border-[#DCE3EE] bg-white p-0.5">
                                      <button
                                        type="button"
                                        onClick={() => updateLineQty(item.pid, item.quantity - 1)}
                                        aria-label="Decrease quantity"
                                        className="inline-flex size-8 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-[#F3F5F9] active:scale-[0.92] sm:size-7"
                                      >
                                        <Minus className="size-3.5" />
                                      </button>
                                      <span className="min-w-7 text-center text-sm font-bold text-[#0D1A3D] tabular-nums sm:text-xs">
                                        {item.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateLineQty(item.pid, item.quantity + 1)}
                                        aria-label="Increase quantity"
                                        className="inline-flex size-8 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-[#F3F5F9] active:scale-[0.92] sm:size-7"
                                      >
                                        <Plus className="size-3.5" />
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                      <span className="min-w-[78px] text-right font-display text-sm font-bold text-[#0D1A3D] tabular-nums sm:text-xs">
                                        {formatNaira(item.lineTotal)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => removeCartItem(item.pid)}
                                        aria-label={`Remove ${item.product.name}`}
                                        className="inline-flex size-8 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-rose-50 hover:text-rose-600 active:scale-[0.92] sm:size-7"
                                      >
                                        <Trash2 className="size-4 sm:size-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Availability / Stock Alert Bar */}
                                {issue && (
                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-2.5 py-2 text-[11px] font-medium text-rose-800">
                                    <span className="inline-flex items-center gap-1.5">
                                      <AlertTriangle className="size-3.5 shrink-0 text-rose-600" />
                                      <span>{issue.message}</span>
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {issue.kind === "over_stock" && issue.available > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => updateLineQty(item.pid, issue.available)}
                                          className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-[#CFD8E6] bg-[#F3F5F9] px-2.5 text-[11px] font-semibold text-[#0D1A3D] active:scale-[0.97]"
                                        >
                                          Set to {issue.available}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSwapItemPid(isSwapping ? "" : item.pid)
                                        }
                                        className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-[#BDD3F2] bg-[#EEF4FC] px-2.5 text-[11px] font-semibold text-[#1D4ED8] active:scale-[0.97]"
                                      >
                                        Change
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeCartItem(item.pid)}
                                        className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-700 active:scale-[0.97]"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* Duplicate Product Highlight Bar: Merge or Change */}
                                {!issue && isHighlightedDup && (
                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9BE7F] bg-white px-2.5 py-2 text-[11px] font-medium text-[#7F6122]">
                                    <span className="inline-flex items-center gap-1.5">
                                      <AlertTriangle className="size-3.5 shrink-0 text-[#B8913E]" />
                                      <span>
                                        {dupPrompt
                                          ? `Already in order (${dupPrompt.baseQty} + ${dupPrompt.addedQty})`
                                          : `Listed ${item.occurrences} times (${item.firstQty} + ${item.extraQty})`}
                                      </span>
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => mergeDuplicateItem(item.pid, mergedQty)}
                                        className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-[#B7DEC9] bg-[#EFF7F2] px-2.5 text-[11px] font-semibold text-[#235E42] active:scale-[0.97]"
                                      >
                                        Merge ({mergedQty})
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          keepSingleItemQty(
                                            item.pid,
                                            dupPrompt ? dupPrompt.baseQty : item.firstQty
                                          )
                                        }
                                        className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#475569] active:scale-[0.97]"
                                      >
                                        Keep {dupPrompt ? dupPrompt.baseQty : item.firstQty}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSwapItemPid(isSwapping ? "" : item.pid)
                                        }
                                        className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-lg border border-[#BDD3F2] bg-[#EEF4FC] px-2.5 text-[11px] font-semibold text-[#1D4ED8] active:scale-[0.97]"
                                      >
                                        Change
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* Inline Swap Product Picker */}
                                {isSwapping && (
                                  <div className="rounded-lg border border-[#DCE3EE] bg-white p-2">
                                    <Select
                                      value=""
                                      onValueChange={(newPid) => replaceCartItem(item.pid, newPid)}
                                      placeholder="Pick replacement product…"
                                      searchPlaceholder="Search available products…"
                                      searchable
                                      size="sm"
                                      popoverWidth="auto"
                                      className="w-full"
                                      options={catalog
                                        .filter((p) => {
                                          const candidateId = p._id || p.id;
                                          return (
                                            candidateId !== item.pid &&
                                            !getProductAvailabilityIssue(p, 1)
                                          );
                                        })
                                        .map((p) => buildQuickOrderProductOption(p, effectiveRole))}
                                    />
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* ==================== STEP 2: CUSTOMER ==================== */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#0D1A3D]">
                              Assign Customer
                            </p>
                            <p className="mt-0.5 text-xs text-[#64748B]">
                              Search by name, phone, or email, or add a new buyer.
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${
                              effectiveRole === "premium_wholesale"
                                ? "bg-[#0D1A3D] text-[#EAD08B] ring-[#C9A24B]/40"
                                : effectiveRole === "wholesale"
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-[#F8FAFC] text-[#5B6C84] ring-[#DCE3EE]"
                            }`}
                          >
                            {effectiveRole === "premium_wholesale"
                              ? "Premium pricing"
                              : effectiveRole === "wholesale"
                                ? "Distributor pricing"
                                : "Standard pricing"}
                            {pricingTierOverride ? " · override" : ""}
                          </span>
                        </div>

                        <CustomerLookupInput
                          autoFocus={false}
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

                        {/* Items Snapshot Card (detached from table, directly before Price tier) */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#CFDCEF] bg-[#EEF4FB] px-3.5 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <OrderThumbStack
                              items={cartItems.map((i) => ({
                                image: i.product.images?.[0] || "",
                                name: i.product.name,
                              }))}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-display text-[13px] font-semibold text-[#0D1A3D]">
                                  Items Snapshot
                                </p>
                                <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-white px-1.5 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#CFDCEF] tabular-nums">
                                  {cartItems.length}
                                </span>
                              </div>
                              <p className="truncate text-[11px] text-[#475569] tabular-nums">
                                {unitSummary ? `${unitSummary} · ` : ""}
                                {formatNaira(subtotal)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="inline-flex h-8 shrink-0 cursor-pointer touch-manipulation select-none items-center rounded-full border border-[#C6D5EA] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] transition-colors active:scale-[0.96] hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                          >
                            Edit items
                          </button>
                        </div>

                        {/* Pricing Tier Override */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EDF5] pt-3">
                          <span className="text-[11px] font-medium text-[#5B6C84]">
                            Price tier
                          </span>
                          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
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
                                  className={`inline-flex h-8 shrink-0 cursor-pointer touch-manipulation select-none items-center rounded-full px-3 text-[11px] font-semibold transition-colors active:scale-[0.96] ${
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

                        {/* Walk-in shortcut link moved out of footer */}
                        {channel === "walkin" && hasCustomer && (
                          <button
                            type="button"
                            onClick={() => goToStep(4)}
                            className="inline-flex cursor-pointer touch-manipulation select-none items-center gap-1 text-xs font-semibold text-[#0D1A3D] underline-offset-4 hover:underline"
                          >
                            <span>Skip delivery, go straight to payment</span>
                            <ArrowRight className="size-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Ordered Items Table (standalone, matches /admin/orders/[id]) */}
                      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                        {/* Desktop / Tablet Table (matches Ordered Items) */}
                        <table className="hidden w-full border-collapse text-left text-xs tabular-nums sm:table">
                          <thead>
                            <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                              <th
                                scope="col"
                                className="py-2.5 pl-4 pr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Item
                              </th>
                              <th
                                scope="col"
                                className="w-[74px] px-2 py-2.5 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Qty
                              </th>
                              <th
                                scope="col"
                                className="w-[100px] whitespace-nowrap px-2 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Unit Price
                              </th>
                              <th
                                scope="col"
                                className="w-[108px] whitespace-nowrap py-2.5 pl-2 pr-4 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#526379]"
                              >
                                Total
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8EEF5]">
                            {cartItems.map((item) => {
                              const unitWord =
                                item.quantity === 1
                                  ? item.unitMeta?.labelLower || "bundle"
                                  : item.unitMeta?.pluralLower || "bundles";
                              return (
                                <tr
                                  key={item.pid}
                                  className="odd:bg-white even:bg-[#F8FAFC] transition-colors hover:bg-[#EBF2FC]"
                                >
                                  <td className="py-3 pl-4 pr-3 align-middle">
                                    <div className="flex items-center gap-3">
                                      <div className="relative flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/8">
                                        {item.product.images?.[0] ? (
                                          <img
                                            src={getCloudinaryUrl(item.product.images[0], "thumb")}
                                            alt={item.product.name}
                                            className="size-full object-cover object-[50%_18%]"
                                          />
                                        ) : (
                                          <Package className="size-4 text-[#94A3B8]" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#0D1A3D]">
                                          {item.product.name}
                                        </p>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B]">
                                          {item.product.sku && (
                                            <span className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                                              {item.product.sku}
                                            </span>
                                          )}
                                          <span>
                                            {item.unitMeta?.type === "piece"
                                              ? "Single piece"
                                              : item.unitMeta?.type === "bale"
                                                ? item.unitMeta?.baleSizeLabel
                                                  ? `Bale · ${item.unitMeta.baleSizeLabel}`
                                                  : "Whole bale"
                                                : `${item.unitMeta?.bundleSize || item.product.bundleSize || 10} pcs/bundle`}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-2 py-3 text-center align-middle">
                                    <span className="inline-flex min-w-[30px] items-center justify-center rounded-full border border-[#DCE4F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-semibold text-[#0D1A3D]">
                                      {item.quantity}
                                    </span>
                                    <p className="mt-0.5 text-[10px] text-[#64748B]">{unitWord}</p>
                                  </td>
                                  <td className="whitespace-nowrap px-2 py-3 text-right align-middle text-[12px] text-[#5B6C84]">
                                    <span className="font-semibold text-[#0D1A3D]">
                                      {formatNaira(item.unitPrice)}
                                    </span>
                                    {item.volumeDiscountApplied > 0 && (
                                      <span className="block text-[10px] text-[#94A3B8] line-through">
                                        {formatNaira(item.baseUnitPrice)}
                                      </span>
                                    )}
                                    <span className="block text-[10px] text-[#94A3B8]">
                                      / {item.unitMeta?.labelLower || "bundle"}
                                    </span>
                                    {item.volumeDiscountApplied > 0 && (
                                      <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                        {item.discountLabel || "Bulk discount"}
                                      </span>
                                    )}
                                  </td>
                                  <td className="whitespace-nowrap py-3 pl-2 pr-4 text-right align-middle font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                                    {formatNaira(item.lineTotal)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Mobile List */}
                        <ul className="divide-y divide-[#E8EEF5] sm:hidden">
                          {cartItems.map((item) => {
                            const unitWord =
                              item.quantity === 1
                                ? item.unitMeta?.labelLower || "bundle"
                                : item.unitMeta?.pluralLower || "bundles";
                            return (
                              <li
                                key={`mob-snap-${item.pid}`}
                                className="flex items-start justify-between gap-3 px-4 py-3 odd:bg-white even:bg-[#F8FAFC]"
                              >
                                <div className="flex min-w-0 items-start gap-3">
                                  <div className="relative flex h-12 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/8">
                                    {item.product.images?.[0] ? (
                                      <img
                                        src={getCloudinaryUrl(item.product.images[0], "thumb")}
                                        alt={item.product.name}
                                        className="size-full object-cover object-[50%_18%]"
                                      />
                                    ) : (
                                      <Package className="size-4 text-[#94A3B8]" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#0D1A3D]">
                                      {item.product.name}
                                    </p>
                                    {item.product.sku && (
                                      <span className="mt-1 inline-block rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4]">
                                        {item.product.sku}
                                      </span>
                                    )}
                                    <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                                      {item.quantity} {unitWord} × {formatNaira(item.unitPrice)}
                                      {item.volumeDiscountApplied > 0 && (
                                        <span className="ml-1.5 font-semibold text-emerald-700">
                                          ({item.discountLabel || "Bulk discount"})
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 font-display text-[13.5px] font-semibold text-[#0D1A3D] tabular-nums">
                                  {formatNaira(item.lineTotal)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        {/* Summary Footer */}
                        <div className="flex items-baseline justify-between border-t border-[#DCE4F0] bg-[#F7F9FC] px-4 py-3 text-xs tabular-nums">
                          <span className="font-semibold text-[#475569]">
                            Subtotal{unitSummary ? ` (${unitSummary})` : ""}
                          </span>
                          <strong className="font-display text-[15px] font-bold text-[#0D1A3D]">
                            {formatNaira(subtotal)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ==================== STEP 3: DELIVERY ==================== */}
                  {step === 3 && (
                    <div className="space-y-4">
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {DELIVERY_OPTIONS.map(({ id, label, hint, icon: Icon, activeCard, activeIcon, activeText }) => {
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
                              className={`flex cursor-pointer touch-manipulation select-none flex-row items-center gap-3 rounded-xl border p-3 text-left transition-colors active:scale-[0.98] sm:flex-col sm:items-start sm:gap-2.5 sm:p-3.5 ${
                                active
                                  ? activeCard
                                  : "border-[#DCE3EE] bg-white hover:border-[#9EB0C8]"
                              }`}
                            >
                              <span
                                className={`flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                  active
                                    ? activeIcon
                                    : "bg-[#F1F5FA] text-[#526379]"
                                }`}
                              >
                                <Icon className="size-4" strokeWidth={1.9} />
                              </span>
                              <div>
                                <p
                                  className={`text-[13px] font-semibold ${
                                    active ? activeText : "text-[#0D1A3D]"
                                  }`}
                                >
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

                      <div className="space-y-3.5 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5 sm:p-4">
                        {deliveryMethod === "pickup" ? (
                          <div className="space-y-2.5">
                            <p className="text-[13px] font-semibold text-[#0D1A3D]">
                              Humaiddan Stores Shop Pickup
                            </p>
                            <p className="text-xs text-[#64748B]">
                              No delivery fee applies. Order will be ready for pickup once payment is confirmed.
                            </p>
                            <div>
                              <label
                                htmlFor="order-pickup-note"
                                className="block text-[11px] font-semibold text-[#5B6C84]"
                              >
                                Pickup note (optional)
                              </label>
                              <input
                                id="order-pickup-note"
                                name="hmd_pickup_note"
                                type="text"
                                autoComplete="off"
                                autoCorrect="off"
                                spellCheck={false}
                                data-lpignore="true"
                                data-1p-ignore="true"
                                data-form-type="other"
                                enterKeyHint="done"
                                value={deliveryNote}
                                onChange={(e) => setDeliveryNote(e.target.value)}
                                placeholder="e.g. Picking up Saturday morning"
                                className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-xs"
                              />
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
                                <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                                  {QUICK_STATES.map((st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => setStateInput(st)}
                                      className={`inline-flex h-7 shrink-0 cursor-pointer touch-manipulation select-none items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors active:scale-[0.96] ${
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
                                    name="hmd_park_term"
                                    type="text"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    data-lpignore="true"
                                    data-1p-ignore="true"
                                    data-form-type="other"
                                    enterKeyHint="next"
                                    value={preferredPark}
                                    onChange={(e) => setPreferredPark(e.target.value)}
                                    placeholder="e.g. Ojota, Berger, Mile 2"
                                    className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-xs"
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
                                    name="hmd_deliv_loc"
                                    type="text"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    data-lpignore="true"
                                    data-1p-ignore="true"
                                    data-form-type="other"
                                    enterKeyHint="next"
                                    value={addressInput}
                                    onChange={(e) => setAddressInput(e.target.value)}
                                    placeholder="e.g. 14 Allen Avenue, Ikeja"
                                    className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-xs"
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
                                  name="hmd_deliv_note"
                                  type="text"
                                  autoComplete="off"
                                  autoCorrect="off"
                                  spellCheck={false}
                                  data-lpignore="true"
                                  data-1p-ignore="true"
                                  data-form-type="other"
                                  enterKeyHint="done"
                                  value={deliveryNote}
                                  onChange={(e) => setDeliveryNote(e.target.value)}
                                  placeholder="e.g. Call 30 mins before arrival"
                                  className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-xs"
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Collapsible Accordion: Delivery Fee & Discount (hidden by default, 2 separate color-coded cards) */}
                      <div
                        className={`overflow-hidden rounded-xl border transition-colors shadow-[0_1px_3px_rgba(13,26,61,0.04)] ${
                          adjustmentsOpen || deliveryNum > 0 || discountNum > 0
                            ? "border-sky-200 bg-gradient-to-r from-sky-50/90 via-indigo-50/35 to-emerald-50/75"
                            : "border-sky-200/90 bg-gradient-to-r from-sky-50/80 via-[#F8FAFF] to-emerald-50/60"
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={adjustmentsOpen}
                          onClick={() => setAdjustmentsOpen((v) => !v)}
                          className="flex min-h-[54px] w-full cursor-pointer touch-manipulation select-none items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/35 sm:px-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm">
                              <Receipt className="size-4" strokeWidth={2} />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[13px] font-semibold text-[#0D1A3D]">
                                  Delivery fee &amp; discount
                                </span>
                                {deliveryNum > 0 && (
                                  <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10.5px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200 tabular-nums">
                                    +{formatNaira(deliveryNum)} fee
                                  </span>
                                )}
                                {discountNum > 0 && (
                                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 tabular-nums">
                                    -{formatNaira(discountNum)} off
                                  </span>
                                )}
                                {deliveryNum === 0 && discountNum === 0 && (
                                  <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/80">
                                    Optional
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-[#526379]">
                                {deliveryMethod === "pickup"
                                  ? isStaff
                                    ? "Shop pickup has no delivery fee"
                                    : "Shop pickup is free · add an optional discount"
                                  : isStaff
                                    ? "Add dispatch or rider delivery charge"
                                    : "Set rider delivery fee or apply a buyer discount"}
                              </p>
                            </div>
                          </div>
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-sky-700 ring-1 ring-sky-200/80">
                            <ChevronDown
                              className={`size-4 transition-transform duration-200 ${
                                adjustmentsOpen ? "rotate-180" : ""
                              }`}
                            />
                          </span>
                        </button>

                        {adjustmentsOpen && (
                          <div className="space-y-3 border-t border-sky-200/70 bg-white/75 p-3.5 sm:p-4">
                            {/* Line 1: Delivery Fee */}
                            <div className="space-y-2 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <label
                                  htmlFor="order-delivery-fee"
                                  className="flex items-center gap-1.5 text-[11.5px] font-semibold text-sky-900"
                                >
                                  <Truck className="size-3.5 text-sky-600" strokeWidth={2} />
                                  <span>Delivery Fee (₦)</span>
                                </label>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                                    deliveryNum > 0
                                      ? "bg-sky-600 text-white"
                                      : "bg-white text-sky-700 ring-1 ring-inset ring-sky-200"
                                  }`}
                                >
                                  {deliveryMethod === "pickup"
                                    ? "Pickup · Free"
                                    : deliveryNum === 0
                                      ? "Free"
                                      : `+${formatNaira(deliveryNum)}`}
                                </span>
                              </div>
                              <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-sky-600 sm:text-xs">
                                  ₦
                                </span>
                                <input
                                  id="order-delivery-fee"
                                  name="hmd_deliv_fee"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="off"
                                  data-lpignore="true"
                                  data-1p-ignore="true"
                                  data-form-type="other"
                                  disabled={deliveryMethod === "pickup"}
                                  value={
                                    deliveryMethod === "pickup"
                                      ? "0"
                                      : formatWithCommas(deliveryFee)
                                  }
                                  onChange={(e) => setDeliveryFee(stripDigits(e.target.value))}
                                  placeholder="0"
                                  className="h-11 w-full rounded-xl border border-sky-200 bg-white pl-7 pr-3 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:cursor-not-allowed disabled:bg-sky-100/50 disabled:opacity-70 sm:h-10 sm:text-xs"
                                />
                              </div>
                              {deliveryMethod !== "pickup" && (
                                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                                  <span className="shrink-0 text-[11px] font-medium text-sky-800/75">
                                    Quick:
                                  </span>
                                  {QUICK_FEES.map((qf) => {
                                    const active = stripDigits(deliveryFee) === qf.value;
                                    return (
                                      <button
                                        key={qf.label}
                                        type="button"
                                        onClick={() => setDeliveryFee(qf.value)}
                                        className={`inline-flex h-7 shrink-0 cursor-pointer touch-manipulation select-none items-center rounded-full px-2.5 text-[11px] font-semibold tabular-nums transition-colors active:scale-[0.96] ${
                                          active
                                            ? "bg-sky-600 text-white shadow-sm ring-1 ring-sky-600"
                                            : "bg-white text-sky-800 ring-1 ring-inset ring-sky-200 hover:bg-sky-100"
                                        }`}
                                      >
                                        {qf.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Line 2: Discount (Admin only) */}
                            {!isStaff && (
                              <div className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <label
                                    htmlFor="order-discount"
                                    className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-900"
                                  >
                                    <Wallet className="size-3.5 text-emerald-600" strokeWidth={2} />
                                    <span>Discount (₦)</span>
                                  </label>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                                      discountNum > 0
                                        ? "bg-emerald-600 text-white"
                                        : "bg-white text-emerald-700 ring-1 ring-inset ring-emerald-200"
                                    }`}
                                  >
                                    {discountNum > 0 ? `-${formatNaira(discountNum)}` : "None"}
                                  </span>
                                </div>
                                <div className="relative">
                                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-600 sm:text-xs">
                                    ₦
                                  </span>
                                  <input
                                    id="order-discount"
                                    name="hmd_ord_disc"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    data-lpignore="true"
                                    data-1p-ignore="true"
                                    data-form-type="other"
                                    value={formatWithCommas(discount)}
                                    onChange={(e) => setDiscount(stripDigits(e.target.value))}
                                    placeholder="0"
                                    className="h-11 w-full rounded-xl border border-emerald-200 bg-white pl-7 pr-3 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:h-10 sm:text-xs"
                                  />
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-amber-50/75 px-3 py-2 text-xs tabular-nums">
                              <span className="text-[#5C4308]">
                                Subtotal: <strong className="font-semibold text-[#0D1A3D]">{formatNaira(subtotal)}</strong>
                              </span>
                              <div className="flex flex-wrap items-center gap-2.5">
                                {discountNum > 0 && (
                                  <span className="font-semibold text-emerald-700">
                                    Discount: -{formatNaira(discountNum)}
                                  </span>
                                )}
                                <span className={deliveryNum > 0 ? "font-semibold text-sky-800" : "font-semibold text-emerald-700"}>
                                  Delivery: {deliveryNum === 0 ? "Free" : `+${formatNaira(deliveryNum)}`}
                                </span>
                                <span className="rounded-full bg-[#0D1A3D] px-2.5 py-0.5 text-[11px] font-bold text-white">
                                  {formatNaira(grandTotal)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ==================== STEP 4: PAYMENT ==================== */}
                  {step === 4 && (
                    <div className="space-y-4">
                      {/* Payment Status Cards (Staff create orders strictly as Awaiting Verification) */}
                      {isStaff ? (
                        <div className="rounded-xl border border-[#E6CFA0] bg-[#FEFBF3] p-4 text-xs text-[#5C4308]">
                          <p className="font-semibold text-[#0D1A3D]">
                            Payment status: Awaiting Verification
                          </p>
                          <p className="mt-1 leading-relaxed text-[#6B5D42]">
                            Staff orders are always submitted as pending verification. An administrator will verify transfer proofs and approve payment.
                          </p>
                        </div>
                      ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {PAYMENT_STATUS_OPTIONS.map((ps) => {
                          const active = paymentStatus === ps.id;
                          const Icon = ps.icon;
                          return (
                            <button
                              key={ps.id}
                              type="button"
                              onClick={() => handleSelectPaymentStatus(ps.id)}
                              className={`flex cursor-pointer touch-manipulation select-none flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors active:scale-[0.98] ${
                                active
                                  ? ps.activeCard
                                  : "border-[#DCE3EE] bg-white hover:border-[#9EB0C8]"
                              }`}
                            >
                              <span
                                className={`flex size-7 items-center justify-center rounded-lg transition-colors ${
                                  active
                                    ? ps.activeIcon
                                    : "bg-[#F1F5FA] text-[#526379]"
                                }`}
                              >
                                <Icon className="size-3.5" strokeWidth={2} />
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
                      )}

                      {/* Payment Method + Ref + Receipt */}
                      <div className="space-y-3.5 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5 sm:p-4">
                        <div>
                          <p className="text-[11px] font-semibold text-[#5B6C84]">
                            Payment Method
                          </p>
                          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                                  className={`inline-flex h-10 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors active:scale-[0.98] ${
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

                        {!isStaff && paymentStatus === "Part Payment" && (
                          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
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
                                      className="inline-flex h-7 cursor-pointer touch-manipulation select-none items-center rounded-full bg-white px-2.5 text-[11px] font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200 hover:bg-indigo-600 hover:text-white active:scale-[0.96]"
                                    >
                                      {pct}%
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            <div className="mt-2 grid gap-2.5 sm:grid-cols-[1.2fr_0.8fr]">
                              <div className="relative">
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-indigo-500">
                                  ₦
                                </span>
                                <input
                                  id="order-part-amount"
                                  name="hmd_part_amt"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="off"
                                  data-lpignore="true"
                                  data-1p-ignore="true"
                                  data-form-type="other"
                                  value={formatWithCommas(partAmount)}
                                  onChange={(e) => setPartAmount(stripDigits(e.target.value))}
                                  placeholder="Enter deposit received"
                                  className="h-11 w-full rounded-xl border border-indigo-300 bg-white pl-7 pr-3 text-base font-bold text-indigo-950 tabular-nums placeholder:font-normal placeholder:text-indigo-300 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:h-10 sm:text-sm"
                                />
                              </div>
                              <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 ring-1 ring-inset ring-indigo-200/80">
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

                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="order-transfer-ref"
                              className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0D1A3D]"
                            >
                              <Receipt className="size-3.5 text-[#64748B]" />
                              <span>
                                {paymentMethod === "POS"
                                  ? "POS Reference (optional)"
                                  : paymentMethod === "Cash"
                                    ? "Receipt Number (optional)"
                                    : "Transfer Reference (optional)"}
                              </span>
                            </label>
                            <input
                              ref={transferRefInputRef}
                              id="order-transfer-ref"
                              name="hmd_tx_ref"
                              type="text"
                              autoComplete="off"
                              autoCorrect="off"
                              spellCheck={false}
                              data-lpignore="true"
                              data-1p-ignore="true"
                              data-form-type="other"
                              enterKeyHint="done"
                              value={transferReference}
                              onChange={(e) => setTransferReference(e.target.value)}
                              placeholder={
                                paymentMethod === "Cash"
                                  ? "e.g. CASH-1042"
                                  : paymentMethod === "POS"
                                    ? "e.g. RRN-009283741"
                                    : "e.g. NIP / sender name"
                              }
                              className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 font-mono text-base text-[#0D1A3D] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10 sm:text-xs"
                            />
                          </div>

                          <div>
                            <span className="block text-[11px] font-semibold text-[#0D1A3D]">
                              Payment Proof (optional)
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
                            <div className="mt-1">
                              {uploading ? (
                                <UploadProgress label="Uploading receipt" value={uploadPct} />
                              ) : receipt ? (
                                <div className="flex h-11 items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs sm:h-10">
                                  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-emerald-900">
                                    <FileText className="size-3.5 shrink-0 text-emerald-700" />
                                    <span className="truncate">
                                      {receipt.originalName || "Receipt attached"}
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setReceipt(null)}
                                    className="cursor-pointer touch-manipulation rounded-full p-1 text-emerald-700 hover:bg-emerald-100 hover:text-rose-600"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => fileInputRef.current?.click()}
                                  className="flex h-11 w-full cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#526379] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] active:scale-[0.98] sm:h-10"
                                >
                                  <UploadCloud className="size-4" />
                                  <span>Upload photo or PDF</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Internal Note (standalone calm card) */}
                      <div className="space-y-2 rounded-xl border border-[#E3EAF4] bg-[#F8FAFC] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="quick-order-internal-note"
                            className="flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]"
                          >
                            <FileText className="size-3.5 text-[#526379]" strokeWidth={2} />
                            <span>Internal note</span>
                          </label>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#64748B] ring-1 ring-inset ring-[#DCE3EE]">
                            Optional · Staff &amp; admin only
                          </span>
                        </div>
                        <textarea
                          id="quick-order-internal-note"
                          name="hmd_int_note"
                          rows={2}
                          autoComplete="off"
                          spellCheck={false}
                          data-lpignore="true"
                          data-1p-ignore="true"
                          data-form-type="other"
                          value={adminNote}
                          onChange={(e) => setAdminNote(e.target.value)}
                          placeholder="Add packing notes, transfer remarks, or follow-up details…"
                          className="w-full resize-none rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 text-base leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:text-xs"
                        />
                      </div>

                      {/* Compact Summary Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#DCE3EE] bg-[#F6F8FB] px-3.5 py-2.5 text-xs text-[#526379]">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <strong className="font-semibold text-[#0D1A3D]">
                            {customerDisplayName}
                          </strong>
                          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                          <span>{activeChannelMeta.label}</span>
                          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                          <span>{activeDeliveryMeta.label}</span>
                          {unitSummary && (
                            <>
                              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                              <span className="tabular-nums">{unitSummary}</span>
                            </>
                          )}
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
                    className="mx-3.5 mb-2 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 sm:mx-5"
                  >
                    <span className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                      <span>{formError}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormError("")}
                      aria-label="Dismiss error"
                      className="shrink-0 cursor-pointer touch-manipulation rounded-full p-0.5 text-rose-600 hover:bg-rose-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                )}

                {/* Single-Row Sticky Footer */}
                <footer className="shrink-0 border-t border-[#E5EBF3] bg-white px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_18px_-14px_rgba(13,26,61,0.16)] sm:px-5 sm:py-3 sm:shadow-none">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 tabular-nums">
                      <p className="truncate text-[10.5px] font-medium text-[#64748B]">
                        {unitSummary || "No items yet"}
                      </p>
                      <strong className="block font-display text-lg font-bold leading-tight tracking-[-0.02em] text-[#0D1A3D] sm:text-xl">
                        {formatNaira(grandTotal)}
                      </strong>
                    </div>

                    {step < 4 ? (
                      <button
                        type="submit"
                        className="inline-flex h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98]"
                      >
                        <span>Next</span>
                        <ArrowRight className="size-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={submitting || uploading || cartItems.length === 0}
                        className={`inline-flex h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-white shadow-xs transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                          channel === "whatsapp"
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-[#0D1A3D] hover:bg-[#162857]"
                        }`}
                      >
                        <Check className="size-4" />
                        <span>{submitting ? "Creating..." : "Create Order"}</span>
                      </button>
                    )}
                  </div>
                </footer>
              </form>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Consolidated Print / Download Modal opened directly from Order Created screen */}
      {createdOrder && (
        <OrderDocumentModal
          open={docModalOpen}
          onOpenChange={setDocModalOpen}
          orders={[createdOrder]}
          defaultTab={createdIsPaid ? "receipt" : "invoice"}
          defaultMode="print"
          defaultFormat="80mm"
        />
      )}
    </>
  );
}
