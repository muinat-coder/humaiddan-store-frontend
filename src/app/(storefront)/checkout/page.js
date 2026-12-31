"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Landmark,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useAdminStore } from "@/store/useAdminStore";
import { getEffectivePricing, getUnitMeta, getUnitPriceForRole } from "@/services";
import { getBagTotals, getLinePricing, getProductQtyTotalsMap } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { trackBeginCheckout } from "@/lib/analytics";
import { NIGERIAN_STATES, STORE_INFO } from "@/lib/constants";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { isAbortError, uploadReceiptToCloudinary } from "@/lib/upload-client";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { FileUploader, formatFileSize } from "@/components/ui/file-uploader";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

const IS_DEV = process.env.NODE_ENV === "development";

const STEPS = [
  { id: 1, label: "Delivery" },
  { id: 2, label: "Payment" },
  { id: 3, label: "Details" },
  { id: 4, label: "Review" },
];

const stepTitleClass =
  "font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight font-semibold tracking-[-0.025em] text-primary-950";
const stepActionsClass = "mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-3 border-t border-gray-200/80 pt-5 sm:mt-8 sm:flex sm:justify-between sm:pt-6";
const stepButtonClass =
  "h-auto min-h-11 gap-2 px-3 py-2 text-center text-sm leading-tight font-semibold tracking-normal whitespace-normal normal-case sm:px-5";
const backButtonClass = `${stepButtonClass} border-gray-300 text-primary-500 hover:border-primary-500`;

const DELIVERY_METHODS = [
  {
    id: "pickup",
    value: "pickup",
    label: "Shop pickup",
    shortLabel: "Shop pickup",
    icon: Store,
    shippingDisplay: "Free",
    description: `Collect your order at ${STORE_INFO.address}.`,
    note: `Free pickup · ${STORE_INFO.hours}`,
    feeType: "free",
  },
  {
    id: "dispatch",
    value: "dispatch",
    label: "Lagos dispatch delivery",
    shortLabel: "Lagos dispatch delivery",
    icon: Truck,
    shippingDisplay: "Set by delivery app",
    description: "Have a rider deliver your order to your address within Lagos.",
    note: "Rider fee is set by the delivery app and paid directly to the rider.",
    feeType: "app",
  },
  {
    id: "park",
    value: "park",
    label: "Park delivery outside Lagos",
    shortLabel: "Park delivery outside Lagos",
    icon: Box,
    shippingDisplay: "Agreed with driver · Tue & Fri",
    description:
      "We coordinate waybill delivery to a motor park near you outside Lagos on Tuesdays and Fridays only.",
    note: "Park deliveries are dispatched on Tuesdays and Fridays only. Waybill fee is agreed directly with the driver at the park.",
    feeType: "negotiated",
  },
];

const CHECKOUT_DRAFT_KEY = "humaiddan-checkout-draft";

function splitName(fullName = "") {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

function getAddressKey(addr, idx) {
  return String(addr?._id || addr?.id || `${addr?.street || ""}-${addr?.city || ""}-${idx}`);
}

function normalizeText(value = "") {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function isSameAddress(a, b) {
  return (
    normalizeText(a?.street) === normalizeText(b?.street) &&
    normalizeText(a?.city) === normalizeText(b?.city) &&
    normalizeText(a?.state) === normalizeText(b?.state)
  );
}

function formatPreferredDate(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    discountCode,
    appliedPromo,
    clearCart,
    updateQuantity,
    removeItem,
    syncItemsFromServer,
  } = useCartStore();
  const {
    user,
    role,
    addresses: storeAddresses,
    addAddress,
    setUser,
    getValidAccessToken,
  } = useSessionStore();
  const addOrder = useAdminStore((state) => state.addOrder);

  const savedAddresses = useMemo(() => {
    if (role === "guest") return [];
    if (isApiConfigured()) {
      return Array.isArray(user?.addresses) ? user.addresses : [];
    }
    return Array.isArray(user?.addresses) && user.addresses.length > 0
      ? user.addresses
      : Array.isArray(storeAddresses)
        ? storeAddresses
        : [];
  }, [role, user?.addresses, storeAddresses]);

  const initialName = role === "guest" ? { firstName: "", lastName: "" } : splitName(user.name);

  const [step, setStep] = useState(1);
  const [paymentStage, setPaymentStage] = useState("transfer"); // "transfer" | "receipt"
  const [summaryOpen, setSummaryOpen] = useState(false);
  const stepHeadingRef = useRef(null);
  const shouldFocusStep = useRef(false);
  const draftHydratedRef = useRef(false);
  const addressInitRef = useRef(false);
  const checkoutTrackedRef = useRef(false);
  const [deliveryMethod, setDeliveryMethod] = useState("pickup");
  const [selectedAddressKey, setSelectedAddressKey] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(true);
  const [receipt, setReceipt] = useState(null);
  const [devSkipReceipt, setDevSkipReceipt] = useState(false);
  const isReceiptSkipped = IS_DEV && devSkipReceipt;
  const [receiptError, setReceiptError] = useState("");
  const [receiptUploadState, setReceiptUploadState] = useState({
    status: "idle",
    progress: 0,
    error: "",
  });
  const receiptAbortRef = useRef(null);
  const [orderError, setOrderError] = useState("");
  const [stockIssues, setStockIssues] = useState([]);
  const [stockCheckError, setStockCheckError] = useState("");
  const [checkingStock, setCheckingStock] = useState(false);
  const stockCheckSeqRef = useRef(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [submitLabel, setSubmitLabel] = useState("Place order");
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [receiptProgress, setReceiptProgress] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [preferredDate, setPreferredDate] = useState(null);

  const [details, setDetails] = useState({
    firstName: initialName.firstName,
    lastName: initialName.lastName,
    email: user.email || "",
    phone: user.phone || "",
    altPhone: "",
    state: "Lagos",
    city: "",
    street: "",
    nearestPark: "",
  });

  useEffect(() => {
    if (!shouldFocusStep.current) return;
    shouldFocusStep.current = false;
    stepHeadingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (checkoutTrackedRef.current || items.length === 0) return;
    const { subtotal: initSubtotal, discount: initDiscount } = getBagTotals(
      items,
      role,
      discountCode,
      appliedPromo
    );
    const sent = trackBeginCheckout(items, Math.max(0, initSubtotal - initDiscount));
    if (sent) checkoutTrackedRef.current = true;
  }, [items, role, discountCode, appliedPromo]);

  // Restore checkout progress & form fields after page refresh.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (typeof draft.step === "number" && draft.step >= 1 && draft.step <= 4) {
          setStep(draft.step);
        }
        if (draft.paymentStage === "transfer" || draft.paymentStage === "receipt") {
          setPaymentStage(draft.paymentStage);
        }
        if (["pickup", "dispatch", "park"].includes(draft.deliveryMethod)) {
          setDeliveryMethod(draft.deliveryMethod);
        }
        if (draft.details && typeof draft.details === "object") {
          setDetails((prev) => ({ ...prev, ...draft.details }));
        }
        if (draft.preferredDate) {
          const parsed = new Date(draft.preferredDate);
          setPreferredDate(Number.isNaN(parsed.getTime()) ? null : parsed);
        }
      }
    } catch {
      // Ignore corrupt sessionStorage entries.
    } finally {
      draftHydratedRef.current = true;
    }
  }, []);

  // Clear a previously picked weekend date if switching to store pickup (Mon–Fri only).
  useEffect(() => {
    if (deliveryMethod === "pickup" && preferredDate) {
      const d = preferredDate instanceof Date ? preferredDate : new Date(preferredDate);
      const day = d.getDay();
      if (day === 0 || day === 6) {
        setPreferredDate(null);
      }
    }
  }, [deliveryMethod, preferredDate]);

  // Persist checkout progress & form fields on every change.
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      window.sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({
          step,
          paymentStage,
          deliveryMethod,
          details,
          preferredDate,
        })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [step, paymentStage, deliveryMethod, details, preferredDate]);

  const cartCheckSignature = useMemo(
    () =>
      items
        .map(
          (item) =>
            `${item.productId}|${item.slug || ""}|${item.size || ""}|${item.color || ""}|${item.quantity}`
        )
        .join(";;"),
    [items]
  );

  const runLiveStockCheck = useCallback(async () => {
    const currentItems = itemsRef.current;
    if (!isApiConfigured() || currentItems.length === 0) {
      setStockIssues([]);
      setStockCheckError("");
      setCheckingStock(false);
      return { valid: true, issues: [] };
    }

    const seq = ++stockCheckSeqRef.current;
    setCheckingStock(true);
    setStockCheckError("");
    try {
      const authToken =
        role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
      const response = await commerceApi.validateCheckout(
        currentItems.map((item) => ({
          productId: item.productId,
          slug: item.slug || "",
          quantity: item.quantity,
          size: item.size || "",
          color: item.color || "",
        })),
        authToken
      );

      if (seq !== stockCheckSeqRef.current) {
        return { valid: true, issues: [] };
      }

      const data = response?.data || {};
      const liveItems = Array.isArray(data.items) ? data.items : [];
      const liveIssues = Array.isArray(data.issues) ? data.issues : [];

      if (liveItems.length > 0) {
        syncItemsFromServer(liveItems);
      }

      setStockIssues(liveIssues);
      if (liveIssues.length === 0) {
        setOrderError("");
      }
      return { valid: liveIssues.length === 0, issues: liveIssues };
    } catch (err) {
      if (seq !== stockCheckSeqRef.current) {
        return { valid: true, issues: [] };
      }
      setStockCheckError(
        err?.message || "Could not verify live stock right now. We will check again when you place your order."
      );
      return { valid: true, issues: [], error: err };
    } finally {
      if (seq === stockCheckSeqRef.current) {
        setCheckingStock(false);
      }
    }
  }, [role, getValidAccessToken, syncItemsFromServer]);

  useEffect(() => {
    if (!cartCheckSignature) {
      setStockIssues([]);
      setStockCheckError("");
      return;
    }
    runLiveStockCheck();
  }, [cartCheckSignature, runLiveStockCheck]);

  // Pre-fill details & select saved address for signed-in users (never overwrites user edits).
  useEffect(() => {
    if (role === "guest" || !user) return;
    const parsedName = splitName(user.name || "");
    const defaultAddr =
      savedAddresses.length > 0
        ? savedAddresses.find((a) => a.isDefault) || savedAddresses[0]
        : null;

    if (defaultAddr && !addressInitRef.current) {
      addressInitRef.current = true;
      const defaultIdx = savedAddresses.indexOf(defaultAddr);
      setSelectedAddressKey(getAddressKey(defaultAddr, defaultIdx >= 0 ? defaultIdx : 0));
      setUseNewAddress(false);
    }

    setDetails((prev) => {
      const nextPark =
        !prev.nearestPark && defaultAddr?.street?.startsWith("Park: ")
          ? defaultAddr.street.replace(/^Park:\s*/i, "").trim()
          : prev.nearestPark;
      return {
        ...prev,
        firstName: prev.firstName || parsedName.firstName || "",
        lastName: prev.lastName || parsedName.lastName || "",
        email: prev.email || user.email || "",
        phone: prev.phone || user.phone || defaultAddr?.phone || "",
        street: prev.street || defaultAddr?.street || "",
        city: prev.city || defaultAddr?.city || "",
        state: prev.state !== "Lagos" ? prev.state : defaultAddr?.state || prev.state,
        nearestPark: nextPark,
      };
    });
  }, [role, user, savedAddresses]);

  function applySavedAddress(addr, idx) {
    const key = getAddressKey(addr, idx);
    setSelectedAddressKey(key);
    setUseNewAddress(false);
    const extractedPark = addr?.street?.startsWith("Park: ")
      ? addr.street.replace(/^Park:\s*/i, "").trim()
      : "";
    setDetails((prev) => ({
      ...prev,
      street: addr?.street || "",
      city: addr?.city || "",
      state: addr?.state || "Lagos",
      phone: prev.phone || addr?.phone || "",
      nearestPark: extractedPark || prev.nearestPark,
    }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.street;
      delete next.city;
      delete next.state;
      return next;
    });
  }

  function handleStartNewAddress() {
    setUseNewAddress(true);
    setSelectedAddressKey(null);
    setSaveAddressToAccount(true);
    setDetails((prev) => ({
      ...prev,
      street: "",
      city: "",
      state: deliveryMethod === "dispatch" ? "Lagos" : prev.state,
    }));
  }

  async function persistAddressIfNew(token) {
    if (role === "guest" || !saveAddressToAccount) return;
    if (deliveryMethod !== "dispatch" && deliveryMethod !== "park") return;

    const rawStreet =
      deliveryMethod === "dispatch"
        ? details.street.trim()
        : details.street.trim() ||
          (details.nearestPark.trim() ? `Park: ${details.nearestPark.trim()}` : "");
    const rawCity = details.city.trim();
    const rawState = details.state.trim() || "Lagos";
    const rawRecipient = (fullName || user?.name || "").trim();
    const rawPhone = (details.phone || user?.phone || "").trim();

    if (
      rawStreet.length < 3 ||
      rawCity.length < 2 ||
      rawState.length < 2 ||
      rawRecipient.length < 2 ||
      rawPhone.replace(/\D/g, "").length < 7
    ) {
      return;
    }

    const candidate = {
      label: rawCity || (deliveryMethod === "park" ? "Motor Park" : "Delivery Address"),
      recipient: rawRecipient,
      phone: rawPhone,
      street: rawStreet,
      city: rawCity,
      state: rawState,
      isDefault: savedAddresses.length === 0,
    };

    if (savedAddresses.some((existing) => isSameAddress(existing, candidate))) {
      return;
    }

    if (isApiConfigured()) {
      try {
        const authToken = token || (await getValidAccessToken().catch(() => null));
        if (!authToken) return;
        const payload = [
          ...savedAddresses.map((addr) => ({
            label: addr.label || "Address",
            recipient: addr.recipient,
            phone: addr.phone,
            street: addr.street,
            city: addr.city,
            state: addr.state,
            isDefault: Boolean(addr.isDefault),
          })),
          candidate,
        ].slice(0, 10);
        const res = await commerceApi.updateMyAddresses(payload, authToken);
        if (res?.user) {
          setUser(res.user);
        }
      } catch {
        // Non-blocking: never prevent order confirmation if saving address fails.
      }
      return;
    }

    addAddress(candidate);
  }

  if (confirmedOrder) {
    const confirmHref = `/checkout/confirmation?order=${encodeURIComponent(
      confirmedOrder.orderRef
    )}&total=${encodeURIComponent(confirmedOrder.total)}`;
    return (
      <div className="bg-[#F7F6F3] py-16 sm:py-24">
        <div className="site-container">
          <div className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-[0_18px_48px_-28px_rgba(18,42,107,0.2)] sm:p-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-7" strokeWidth={2.1} aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-primary-950">
              Order placed!
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Opening your confirmation page for{" "}
              <strong className="font-mono font-semibold text-primary-950">
                {confirmedOrder.orderRef}
              </strong>
              ...
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-gray-500">
              <RefreshCw className="size-3.5 animate-spin text-primary-500" aria-hidden="true" />
              <span>Taking you to order confirmation</span>
            </div>
            <Link
              href={confirmHref}
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary-500 px-6 text-xs font-semibold text-white transition-colors hover:bg-primary-900"
            >
              <span>View order confirmation</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-gray-100 py-14">
        <div className="site-container">
          <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white shadow-xs">
            <EmptyState
              title="No items in checkout"
              description="Add products to your cart before checking out."
              actionLabel="Go to Shop"
              actionHref="/shop"
            />
          </div>
        </div>
      </div>
    );
  }

  const activeDelivery =
    DELIVERY_METHODS.find((m) => m.id === deliveryMethod) || DELIVERY_METHODS[0];
  const productQtyTotals = getProductQtyTotalsMap(items);
  const { subtotal, volumeDiscountTotal, discount } = getBagTotals(
    items,
    role,
    discountCode,
    appliedPromo,
  );
  const total = Math.max(0, subtotal - discount);

  function goToStep(nextStep) {
    if (nextStep === step) return;
    shouldFocusStep.current = true;
    setSummaryOpen(false);
    setStep(nextStep);
  }

  function updateField(field, value) {
    setDetails((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function startReceiptUpload(fileData) {
    if (!fileData?.file) return;
    setReceiptError("");

    if (!isApiConfigured()) {
      setReceipt(fileData);
      setReceiptUploadState({ status: "uploaded", progress: 100, error: "" });
      return;
    }

    if (receiptAbortRef.current) {
      receiptAbortRef.current.abort();
      receiptAbortRef.current = null;
    }
    const previousUploadId = receipt?.uploaded?.id || null;

    const controller = new AbortController();
    receiptAbortRef.current = controller;
    setReceipt({ ...fileData, uploaded: null, uploadedBytes: 0 });
    setReceiptUploadState({ status: "uploading", progress: 0, error: "" });

    try {
      const authToken =
        role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
      const uploaded = await uploadReceiptToCloudinary(fileData.file, {
        accessToken: authToken,
        signal: controller.signal,
        onProgress: (pct) => {
          if (receiptAbortRef.current === controller) {
            setReceiptUploadState({ status: "uploading", progress: pct, error: "" });
          }
        },
      });
      if (receiptAbortRef.current !== controller) return;
      receiptAbortRef.current = null;
      setReceipt({
        ...fileData,
        uploaded,
        uploadedBytes: uploaded.bytes || fileData.size,
      });
      setReceiptUploadState({ status: "uploaded", progress: 100, error: "" });
      toast.success("Receipt uploaded");

      // Best-effort cleanup of replaced upload owned by signed-in user
      if (previousUploadId && authToken) {
        commerceApi.deleteMyUpload(previousUploadId, authToken).catch(() => {});
      }
    } catch (err) {
      if (receiptAbortRef.current !== controller) return;
      receiptAbortRef.current = null;
      if (isAbortError(err)) {
        setReceiptUploadState({ status: "cancelled", progress: 0, error: "" });
        toast.info("Receipt upload stopped.");
      } else {
        const message = err?.message || "Could not upload receipt. Please try again.";
        setReceiptUploadState({ status: "error", progress: 0, error: message });
        toast.error(message);
      }
    }
  }

  function handleCancelReceiptUpload() {
    if (receiptAbortRef.current) {
      receiptAbortRef.current.abort();
      receiptAbortRef.current = null;
    }
    setReceiptUploadState({ status: "cancelled", progress: 0, error: "" });
  }

  async function handleDeleteReceipt() {
    if (receiptAbortRef.current) {
      receiptAbortRef.current.abort();
      receiptAbortRef.current = null;
    }
    const uploadId = receipt?.uploaded?.id || null;
    setReceipt(null);
    setReceiptError("");
    setReceiptUploadState({ status: "idle", progress: 0, error: "" });

    if (uploadId && isApiConfigured() && role !== "guest") {
      try {
        const token = await getValidAccessToken().catch(() => null);
        if (token) {
          await commerceApi.deleteMyUpload(uploadId, token);
        }
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  function handleContinueFromPayment() {
    if (!isReceiptSkipped) {
      if (!receipt) {
        setReceiptError("Please upload your payment receipt before continuing.");
        return;
      }
      if (isApiConfigured()) {
        if (receiptUploadState.status === "uploading") {
          setReceiptError("Please wait for your receipt upload to finish.");
          return;
        }
        if (receiptUploadState.status === "error" || receiptUploadState.status === "cancelled") {
          setReceiptError("Retry or replace your receipt before continuing.");
          return;
        }
      }
    }
    setReceiptError("");
    goToStep(3);
  }

  function validateStep3() {
    const errs = {};
    if (!details.firstName.trim()) errs.firstName = "Enter your first name.";
    if (!details.lastName.trim()) errs.lastName = "Enter your last name.";
    if (!details.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
      errs.email = "Enter a valid email address.";
    }
    if (!details.phone.trim() || details.phone.replace(/\D/g, "").length < 7) {
      errs.phone = "Enter a valid phone number.";
    }
    if (details.altPhone.trim() && details.altPhone.replace(/\D/g, "").length < 7) {
      errs.altPhone = "Enter a valid alternative phone number.";
    }
    if (deliveryMethod === "dispatch") {
      if (!details.city.trim()) errs.city = "Enter your city or area.";
      if (!details.street.trim()) errs.street = "Enter your street address and landmark.";
    }
    if (deliveryMethod === "park") {
      if (!details.state.trim()) errs.state = "Select your state.";
      if (!details.city.trim()) errs.city = "Enter your city or town.";
      if (!details.nearestPark.trim()) errs.nearestPark = "Enter the nearest park close to you.";
    }
    setFormErrors(errs);
    return Object.keys(errs)[0];
  }

  function handleContinueFromDetails() {
    const firstInvalidField = validateStep3();
    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
      return;
    }
    goToStep(4);
  }

  const fullName = `${details.firstName} ${details.lastName}`.trim();

  const totalPieces = items.reduce((sum, item) => {
    const meta = getUnitMeta(item);
    if (meta.type === "bale") return sum;
    return sum + item.quantity * meta.bundleSize;
  }, 0);

  const itemLines = items
    .map((item, index) => {
      const meta = getUnitMeta(item);
      return `${index + 1}. ${item.name} x${item.quantity} (${meta.formatQty(item.quantity)}) - ${formatNaira(
        getUnitPriceForRole(item, role) * item.quantity,
      )}`;
    })
    .join("\n");

  const deliverySummaryLines = [
    `Delivery Method: ${activeDelivery.shortLabel}`,
    fullName ? `Name: ${fullName}` : null,
    details.phone ? `Phone: ${details.phone}` : null,
    details.altPhone ? `Alt Phone: ${details.altPhone}` : null,
    details.email ? `Email: ${details.email}` : null,
    deliveryMethod === "pickup" ? `Pickup At: ${STORE_INFO.address}` : null,
    deliveryMethod === "dispatch"
      ? `Address: ${[details.street, details.city, details.state].filter(Boolean).join(", ")}`
      : null,
    deliveryMethod === "park"
      ? `Destination: ${[details.city, details.state].filter(Boolean).join(", ")} (Nearest Park: ${details.nearestPark || "-"})`
      : null,
    receipt ? `Payment Receipt: ${receipt.name} (attach in WhatsApp)` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappMessage = [
    "Hello Humaiddan Stores, I'd like to confirm my order and payment:",
    "",
    "ITEMS:",
    itemLines,
    "",
    discount > 0 ? `Subtotal: ${formatNaira(subtotal)}` : null,
    discount > 0 ? `Discount: -${formatNaira(discount)}` : null,
    `Shipping: ${activeDelivery.shippingDisplay}`,
    `Total: ${formatNaira(total)}`,
    "",
    deliverySummaryLines,
    "",
    `Paid to: ${STORE_INFO.bankAccount.bankName} / ${STORE_INFO.bankAccount.accountNumber} (${STORE_INFO.bankAccount.accountName})`,
    activeDelivery.feeType === "app"
      ? "Please confirm receipt so we can book dispatch delivery via the delivery app."
      : activeDelivery.feeType === "negotiated"
        ? "Please confirm receipt so we can coordinate delivery with the driver."
        : "Please confirm receipt so I know when my order is ready for pickup at your office.",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const whatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
    whatsappMessage,
  )}`;

  const receiptHelpMessage = [
    `Hello ${STORE_INFO.name}, I'm having trouble completing payment / uploading my receipt at checkout and need assistance.`,
    "",
    "ORDER SUMMARY:",
    itemLines,
    "",
    discount > 0 ? `Subtotal: ${formatNaira(subtotal)}` : null,
    discount > 0 ? `Discount: -${formatNaira(discount)}` : null,
    `Shipping: ${activeDelivery.shippingDisplay}`,
    `Estimated Total: ${formatNaira(total)}`,
    "",
    deliverySummaryLines,
    "",
    "Could you please help me confirm my transfer and complete this order?",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const receiptHelpWhatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
    receiptHelpMessage,
  )}`;

  function findCartItemForIssue(issue) {
    return items.find(
      (entry) =>
        (entry.productId === issue.productId || (issue.slug && entry.slug === issue.slug)) &&
        (entry.size || "") === (issue.size || "") &&
        (entry.color || "") === (issue.color || "")
    );
  }

  async function handleContinueFromDelivery() {
    const result = await runLiveStockCheck();
    if (!result.valid) {
      toast.error("Please update your cart items before proceeding to payment.");
      return;
    }
    goToStep(2);
  }

  async function handlePlaceOrder() {
    if (submittingOrder) return;
    setOrderError("");

    // Upload the receipt through the API before creating the order.
    if (isApiConfigured()) {
      const preCheck = await runLiveStockCheck();
      if (!preCheck.valid) {
        const firstMsg = preCheck.issues?.[0]?.message;
        setOrderError(
          firstMsg || "Some items in your cart no longer meet live stock or MOQ requirements."
        );
        return;
      }

      if (!receipt?.file && !isReceiptSkipped) {
        setOrderError("Please re-upload your payment receipt before placing your order.");
        return;
      }
      setSubmittingOrder(true);
      let didSucceed = false;
      try {
        const authToken =
          role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
        let uploadedReceipt = null;
        if (receipt && !isReceiptSkipped) {
          if (receipt.uploaded?.publicId) {
            uploadedReceipt = {
              publicId: receipt.uploaded.publicId,
              resourceType: receipt.uploaded.resourceType === "raw" ? "raw" : "image",
              format: receipt.uploaded.format || "",
              originalName: receipt.name || "",
            };
          } else if (receipt.file) {
            setSubmitLabel("Uploading receipt...");
            setReceiptProgress(0);
            const uploaded = await uploadReceiptToCloudinary(receipt.file, {
              accessToken: authToken,
              onProgress: setReceiptProgress,
            });
            setReceiptProgress(null);
            uploadedReceipt = {
              publicId: uploaded.publicId,
              resourceType: uploaded.resourceType === "raw" ? "raw" : "image",
              format: uploaded.format || "",
              originalName: receipt.name || "",
            };
          }
        }

        setSubmitLabel("Placing order...");
        const response = await commerceApi.createOrder(
          {
            customer: {
              name: fullName || "Customer",
              email: details.email || "",
              phone: details.phone || "",
              businessName: user?.businessName || "",
            },
            deliveryMethod,
            shippingAddress: {
              street: details.street || "",
              city: details.city || "",
              state: details.state || "",
              preferredPark: details.nearestPark || "",
              notes: [
                details.altPhone ? `Alt phone: ${details.altPhone}` : "",
                preferredDate ? `Preferred date: ${formatPreferredDate(preferredDate)}` : "",
              ]
                .filter(Boolean)
                .join(" · "),
            },
            items: items.map((item) => ({
              productId: item.productId,
              slug: item.slug || "",
              quantity: item.quantity,
              size: item.size || "",
              color: item.color || "",
            })),
            promoCode: discountCode || "",
            transferReference: fullName || "",
            receipt: uploadedReceipt,
          },
          authToken
        );

        const created = response?.data;
        const nextOrderRef = created?.orderRef || "";
        const nextTotal = Number(created?.total ?? total) || 0;
        await persistAddressIfNew(authToken);
        try {
          window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
        } catch {}
        didSucceed = true;
        // Set confirmedOrder BEFORE clearCart() so checkout never flashes "No items in checkout"
        setConfirmedOrder({ orderRef: nextOrderRef, total: nextTotal });
        clearCart();
        toast.success("Order placed!");
        router.replace(
          `/checkout/confirmation?order=${encodeURIComponent(nextOrderRef)}&total=${nextTotal}`
        );
      } catch (err) {
        setOrderError(err.message || "Could not place order. Please try again.");
        if (
          [
            "OUT_OF_STOCK",
            "OUT_OF_STOCK_FOR_MOQ",
            "INSUFFICIENT_STOCK",
            "MIN_ORDER_QTY",
            "MIN_DISTRIBUTOR_QTY",
            "ITEM_UNAVAILABLE",
          ].includes(err?.code)
        ) {
          runLiveStockCheck();
        }
      } finally {
        setReceiptProgress(null);
        if (!didSucceed) {
          setSubmittingOrder(false);
          setSubmitLabel("Place order");
        }
      }
      return;
    }

    // Stage 1 mock fallback (when NEXT_PUBLIC_API_URL is unset).
    const orderId = `HMD-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    addOrder({
      id: orderId,
      customerId: "demo-checkout",
      customerName: fullName || "Customer",
      customerType:
        role === "wholesale" || role === "premium_wholesale"
          ? "Wholesale"
          : "Standard Buyer",
      date: new Date().toISOString().slice(0, 10),
      status: "Pending",
      paymentStatus: "Pending",
      paymentMethod: `Bank Transfer (${STORE_INFO.bankAccount.bankName})`,
      shippingZone:
        deliveryMethod === "pickup"
          ? "Shop Pickup (Abule Egba)"
          : deliveryMethod === "park"
            ? `Park: ${details.nearestPark}, ${details.state}`
            : `${details.city}, ${details.state}`,
      subtotal,
      shippingFee: 0,
      discount,
      total,
      items: items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        variant: (() => {
          const meta = getUnitMeta(item);
          if (meta.type === "piece") return "Single piece";
          if (meta.type === "bale") {
            return meta.baleSizeLabel ? `Bale (${meta.baleSizeLabel})` : "Whole bale";
          }
          return `Bundle of ${meta.bundleSize} pcs`;
        })(),
        qty: item.quantity,
        unitPrice: getUnitPriceForRole(item, role),
      })),
    });

    await persistAddressIfNew(null);
    try {
      window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    } catch {}
    setConfirmedOrder({ orderRef: orderId, total });
    clearCart();
    toast.success("Demo order placed");
    router.replace(`/checkout/confirmation?order=${orderId}&total=${total}`);
  }

  const Step3Icon =
    deliveryMethod === "pickup"
      ? Store
      : deliveryMethod === "park"
        ? MapPin
        : Truck;
  const step3Title =
    deliveryMethod === "pickup"
      ? "Pickup details"
      : deliveryMethod === "park"
        ? "Park delivery details"
        : "Dispatch delivery details";

  return (
    <div className="min-h-[calc(100dvh-140px)] bg-[#F7F6F3] py-7 md:py-12">
      <div className="site-container max-w-5xl max-sm:w-[calc(100%-2rem)]">
        <nav aria-label="Checkout progress" className="relative mx-auto max-w-lg">
          {/* Connector track + animated navy progress fill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-4 h-[2px] -translate-y-1/2 rounded-full bg-gray-200/90"
          >
            <div
              className="h-full rounded-full bg-primary-500 transition-all duration-300 ease-out"
              style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
            />
          </div>
          <ol className="relative grid grid-cols-4">
            {STEPS.map(({ id, label }) => {
              const isCompleted = id < step;
              const isCurrent = id === step;
              return (
                <li key={id} className="relative">
                  <button
                    type="button"
                    disabled={!isCompleted}
                    onClick={() => goToStep(id)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Step ${id}: ${label}${isCompleted ? ", completed" : ""}`}
                    className={`relative z-10 flex min-h-14 w-full flex-col items-center gap-2 rounded-md text-xs font-medium transition-colors ${
                      isCurrent ? "font-semibold text-primary-950" : isCompleted ? "cursor-pointer text-primary-600 hover:text-primary-950" : "text-gray-400"
                    }`}
                  >
                    <span aria-hidden="true" className={`grid size-8 place-items-center rounded-full border text-xs font-semibold tabular-nums transition-all ${
                      isCurrent ? "border-primary-500 bg-primary-500 text-white ring-4 ring-primary-100" : isCompleted ? "border-primary-500 bg-white text-primary-600" : "border-gray-300 bg-white text-gray-400"
                    }`}>
                      {isCompleted ? <Check className="size-4" strokeWidth={1.75} /> : id}
                    </span>
                    <span>{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mt-4 grid items-start gap-4 lg:mt-8 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
          <button
            type="button"
            aria-expanded={summaryOpen}
            aria-controls="checkout-order-summary"
            onClick={() => setSummaryOpen(!summaryOpen)}
            className="row-start-1 flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3 text-left text-primary-900 shadow-[0_12px_32px_-24px_rgba(12,21,66,0.18)] lg:hidden"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <ShoppingBag aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
              Order summary
              <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${summaryOpen ? "rotate-180" : ""}`} />
            </span>
            <span className="text-right text-sm font-semibold text-primary-500 tabular-nums sm:text-base">
              <span className="block text-xs font-medium text-gray-600">
                {step >= 3 ? "Total" : "Pay now"}
              </span>
              {formatNaira(total)}
            </span>
          </button>

          <div className="row-start-3 min-w-0 lg:col-start-1 lg:row-start-1">
            {stockIssues.length > 0 && (
              <FormAlert
                variant="error"
                title="Live stock or minimum order issue"
                className="mb-4"
              >
                <p className="text-xs leading-relaxed text-red-900/90 sm:text-[13px]">
                  Available stock is checked in real time. Adjust or remove the items below before continuing.
                </p>
                <ul className="mt-3 space-y-2.5">
                  {stockIssues.map((issue, idx) => {
                    const matched = findCartItemForIssue(issue);
                    const canReduceToStock =
                      issue.code === "INSUFFICIENT_STOCK" &&
                      matched &&
                      issue.lineCountForProduct === 1 &&
                      issue.availableStock !== null &&
                      issue.availableStock >= issue.minRequiredQty;
                    const canRaiseToMin =
                      (issue.code === "MIN_ORDER_QTY" || issue.code === "MIN_DISTRIBUTOR_QTY") &&
                      matched &&
                      (issue.availableStock === null ||
                        issue.availableStock >= issue.minRequiredQty);
                    return (
                      <li
                        key={`${issue.productId}-${issue.size || ""}-${issue.color || ""}-${idx}`}
                        className="flex flex-col gap-2 rounded-lg border border-red-200/80 bg-white/90 px-3 py-2.5 text-xs text-gray-800 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="leading-snug">{issue.message}</span>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {canReduceToStock && (
                            <button
                              type="button"
                              onClick={() => updateQuantity(matched.key, issue.availableStock)}
                              className="cursor-pointer rounded-md border border-primary-200 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                            >
                              Update to {issue.availableStock}
                            </button>
                          )}
                          {canRaiseToMin && (
                            <button
                              type="button"
                              onClick={() => updateQuantity(matched.key, issue.minRequiredQty)}
                              className="cursor-pointer rounded-md border border-primary-200 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                            >
                              Set to min ({issue.minRequiredQty})
                            </button>
                          )}
                          {matched && (
                            <button
                              type="button"
                              onClick={() => removeItem(matched.key)}
                              className="cursor-pointer rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-100"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={checkingStock}
                    onClick={() => runLiveStockCheck()}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-semibold text-red-900 underline decoration-red-300 underline-offset-2 hover:decoration-red-500 disabled:opacity-60"
                  >
                    <RefreshCw className={`size-3.5 ${checkingStock ? "animate-spin" : ""}`} />
                    {checkingStock ? "Checking live stock..." : "Re-check stock"}
                  </button>
                  <Link
                    href="/cart"
                    className="text-[11.5px] font-medium text-red-800/80 underline decoration-red-200 underline-offset-2 hover:text-red-950"
                  >
                    Edit full cart
                  </Link>
                </div>
              </FormAlert>
            )}
            {stockIssues.length === 0 && stockCheckError && (
              <FormAlert variant="warning" className="mb-4">
                <span>{stockCheckError}</span>
              </FormAlert>
            )}
            <div
              key={step}
              className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_18px_50px_-34px_rgba(12,21,66,0.16)] sm:p-8"
            >
              {/* STEP 1: SELECT DELIVERY METHOD */}
              {step === 1 && (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 ring-1 ring-primary-100">
                      <Box
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.5}
                      />
                    </span>
                    <div>
                      <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                        Delivery method
                      </h1>
                      <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                        Choose shop pickup, Lagos dispatch rider, or interstate park delivery.
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 sm:mt-6">
                    <FormField
                      id="delivery-method"
                      label="Delivery method"
                      required
                    >
                      <Select
                        id="delivery-method"
                        value={deliveryMethod}
                        onValueChange={setDeliveryMethod}
                        options={DELIVERY_METHODS.map((opt) => ({
                          value: opt.value,
                          label: opt.label,
                          description: opt.shippingDisplay,
                          icon: opt.icon,
                        }))}
                      />
                    </FormField>

                    <p className="mt-3 text-xs leading-relaxed text-gray-600">
                      {activeDelivery.description}
                    </p>

                    <FormAlert
                      variant={
                        activeDelivery.feeType === "free"
                          ? "brand"
                          : activeDelivery.feeType === "negotiated"
                            ? "warning"
                            : "info"
                      }
                      className="mt-4"
                    >
                      {activeDelivery.note}
                    </FormAlert>
                  </div>

                  {/* Step 1 Footer Buttons */}
                  <div className={stepActionsClass}>
                    <Button
                      asChild
                      variant="outline"
                      shape="rounded"
                      className={backButtonClass}
                    >
                      <Link href="/cart">
                        <ArrowLeft className="size-4 shrink-0" />
                        <span>Back to cart</span>
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      shape="rounded"
                      disabled={checkingStock || stockIssues.length > 0}
                      onClick={handleContinueFromDelivery}
                      className={stepButtonClass}
                    >
                      <span>{checkingStock ? "Checking stock..." : "Continue to payment"}</span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 2: TWO-PHASE BANK TRANSFER -> RECEIPT & DELIVERY */}
              {step === 2 && paymentStage === "transfer" && (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 ring-1 ring-primary-100">
                      <Landmark aria-hidden="true" className="size-5" strokeWidth={1.5} />
                    </span>
                    <div>
                      <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                        Pay by bank transfer
                      </h1>
                      <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                        Transfer the exact amount below to our official account.
                      </p>
                    </div>
                  </div>

                  {/* Clean, Minimal Midnight Bank Details Card (No gradients or clutter) */}
                  <div className="mt-6 overflow-hidden rounded-2xl bg-[#0D1A3D] text-white shadow-[0_18px_40px_-28px_rgba(13,26,61,0.55)] ring-1 ring-white/10">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-6 sm:px-7">
                      <div>
                        <p className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
                          Bank
                        </p>
                        <p className="mt-0.5 font-display text-lg font-semibold tracking-[-0.01em] text-white">
                          {STORE_INFO.bankAccount.bankName}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/65">
                        <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                        <span>Official account</span>
                      </span>
                    </div>

                    <dl className="divide-y divide-white/10 border-t border-white/10">
                      {/* Account Number */}
                      <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-7">
                        <div className="min-w-0">
                          <dt className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
                            Account number
                          </dt>
                          <dd className="mt-1 font-sans text-[1.6rem] font-semibold tracking-[0.06em] text-[#EAD08B] tabular-nums sm:text-[1.9rem]">
                            {STORE_INFO.bankAccount.accountNumber}
                          </dd>
                        </div>
                        <CopyButton
                          value={STORE_INFO.bankAccount.accountNumber}
                          label="Copy"
                          variant="dark"
                          className="min-h-9 shrink-0 border-white/18 bg-white/8 px-3.5 text-[11px] font-medium tracking-[0.05em] text-white/90 hover:bg-white hover:text-[#0D1A3D]"
                        />
                      </div>

                      {/* Account Name */}
                      <div className="px-6 py-4 sm:px-7">
                        <dt className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
                          Account name
                        </dt>
                        <dd className="mt-1 text-[15px] font-medium text-white">
                          {STORE_INFO.bankAccount.accountName}
                        </dd>
                      </div>

                      {/* Amount to Transfer */}
                      <div className="flex items-center justify-between gap-4 bg-white/[0.04] px-6 py-5 sm:px-7">
                        <div className="min-w-0">
                          <dt className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
                            Amount to transfer
                          </dt>
                          <dd className="mt-1 font-sans text-[1.45rem] font-semibold tracking-[-0.02em] text-white tabular-nums sm:text-[1.65rem]">
                            {formatNaira(total)}
                          </dd>
                        </div>
                        <CopyButton
                          value={String(total)}
                          label="Copy"
                          variant="dark"
                          className="min-h-9 shrink-0 border-white/18 bg-white/8 px-3.5 text-[11px] font-medium tracking-[0.05em] text-white/90 hover:bg-white hover:text-[#0D1A3D]"
                        />
                      </div>
                    </dl>
                  </div>

                  <p className="mt-3.5 text-center text-xs text-gray-500">
                    Use your full name as the transfer reference. Only transfers to this account are verified.
                  </p>

                  {/* Phase 1 Actions */}
                  <div className={stepActionsClass}>
                    <Button
                      type="button"
                      variant="outline"
                      shape="rounded"
                      onClick={() => goToStep(1)}
                      className={backButtonClass}
                    >
                      <ArrowLeft className="size-4 shrink-0" />
                      <span>Back</span>
                    </Button>
                    <Button
                      type="button"
                      shape="rounded"
                      onClick={() => {
                        setPaymentStage("receipt");
                        shouldFocusStep.current = true;
                        stepHeadingRef.current?.focus();
                      }}
                      className={stepButtonClass}
                    >
                      <Check className="size-4 shrink-0" />
                      <span>I have completed the payment</span>
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && paymentStage === "receipt" && (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
                      <CheckCircle2 aria-hidden="true" className="size-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                        Confirm your payment
                      </h1>
                      <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                        Upload proof of your {formatNaira(total)} transfer to {STORE_INFO.bankAccount.bankName}.{" "}
                        <button
                          type="button"
                          onClick={() => setPaymentStage("transfer")}
                          className="cursor-pointer font-semibold text-primary-600 underline underline-offset-2 hover:text-primary-900"
                        >
                          View bank details
                        </button>
                      </p>
                    </div>
                  </div>

                  {/* Delivery Method Card with Semantic Tinted Alert */}
                  <div className="mt-6 rounded-2xl border border-gray-200/90 bg-[#FAF9F7] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary-600 ring-1 ring-gray-200">
                          <activeDelivery.icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-gray-500">
                            Delivery method
                          </p>
                          <p className="truncate text-sm font-semibold text-primary-950">
                            {activeDelivery.shortLabel}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-primary-600 transition-colors hover:border-primary-300 hover:bg-primary-50"
                      >
                        Change
                      </button>
                    </div>
                    <FormAlert
                      variant={
                        activeDelivery.feeType === "free"
                          ? "brand"
                          : activeDelivery.feeType === "negotiated"
                            ? "warning"
                            : "info"
                      }
                      className="mt-3.5"
                    >
                      {activeDelivery.note}
                    </FormAlert>
                  </div>

                  {/* Receipt Upload */}
                  <div className="mt-5 space-y-3">
                    <FileUploader
                      id="payment-receipt"
                      label="Payment receipt"
                      helperText="PDF, JPG, PNG, or WebP up to 2 MB. Uploads automatically when selected."
                      required={!isReceiptSkipped}
                      disabled={isReceiptSkipped}
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      maxSizeMB={2}
                      value={receipt}
                      uploadState={receiptUploadState}
                      onChange={(fileData) => {
                        if (!fileData) {
                          handleDeleteReceipt();
                          return;
                        }
                        startReceiptUpload(fileData);
                      }}
                      onDelete={handleDeleteReceipt}
                      onCancel={handleCancelReceiptUpload}
                      onRetry={() => receipt?.file && startReceiptUpload(receipt)}
                      error={receiptError}
                    />

                    {IS_DEV && (
                      <div className="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50/50 px-3 py-2">
                        <Checkbox
                          id="dev-skip-receipt"
                          checked={devSkipReceipt}
                          onChange={(checked) => {
                            setDevSkipReceipt(checked);
                            if (checked) setReceiptError("");
                          }}
                          label="Override receipt upload (development only)"
                          description="Only visible in local development. Hidden in production builds."
                        />
                      </div>
                    )}
                  </div>

                  {/* Phase 2 Actions */}
                  <div className={stepActionsClass}>
                    <Button
                      type="button"
                      variant="outline"
                      shape="rounded"
                      onClick={() => setPaymentStage("transfer")}
                      className={backButtonClass}
                    >
                      <ArrowLeft className="size-4 shrink-0" />
                      <span>Bank details</span>
                    </Button>
                    <Button
                      type="button"
                      shape="rounded"
                      onClick={handleContinueFromPayment}
                      className={stepButtonClass}
                    >
                      <span>
                        {deliveryMethod === "pickup"
                          ? "Continue to pickup details"
                          : "Continue to delivery details"}
                      </span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Button>
                  </div>

                  {/* Subtle WhatsApp help placed safely below action buttons */}
                  <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 border-t border-gray-100 pt-4 text-center text-xs text-gray-500">
                    <span>Having trouble uploading your receipt?</span>
                    <a
                      href={receiptHelpWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 transition-colors hover:text-[#15803D] hover:decoration-[#15803D]/60"
                    >
                      <WhatsAppIcon className="size-3 shrink-0 text-[#16A34A]/85" />
                      <span>Contact us on WhatsApp</span>
                    </a>
                  </p>
                </div>
              )}

              {/* STEP 3: DYNAMIC DELIVERY / PICKUP INFORMATION */}
              {step === 3 && (
                <form noValidate onSubmit={(event) => {
                  event.preventDefault();
                  handleContinueFromDetails();
                }}>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 ring-1 ring-primary-100">
                      <Step3Icon
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.5}
                      />
                    </span>
                    <div>
                      <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                        {step3Title}
                      </h1>
                      <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                        Enter the contact details we should use for this order.
                      </p>
                    </div>
                  </div>
                  {Object.keys(formErrors).length > 0 && (
                    <FormAlert
                      variant="error"
                      title="Check your details"
                      className="mt-4"
                    >
                      Please fill in the highlighted fields below before continuing.
                    </FormAlert>
                  )}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <FormField
                      id="firstName"
                      label="First name"
                      required
                      error={formErrors.firstName}
                    >
                      <Input
                        id="firstName"
                        autoComplete="given-name"
                        aria-describedby={formErrors.firstName ? "firstName-error" : undefined}
                        value={details.firstName}
                        onChange={(e) => updateField("firstName", e.target.value)}
                        error={Boolean(formErrors.firstName)}
                        placeholder="e.g. Amina"
                      />
                    </FormField>

                    <FormField
                      id="lastName"
                      label="Last name"
                      required
                      error={formErrors.lastName}
                    >
                      <Input
                        id="lastName"
                        autoComplete="family-name"
                        aria-describedby={formErrors.lastName ? "lastName-error" : undefined}
                        value={details.lastName}
                        onChange={(e) => updateField("lastName", e.target.value)}
                        error={Boolean(formErrors.lastName)}
                        placeholder="e.g. Bello"
                      />
                    </FormField>

                    <div className="sm:col-span-2">
                      <FormField
                        id="email"
                        label="Email"
                        required
                        error={formErrors.email}
                      >
                        <Input
                          id="email"
                          type="email"
                          autoComplete="email"
                          aria-describedby={formErrors.email ? "email-error" : undefined}
                          value={details.email}
                          onChange={(e) => updateField("email", e.target.value)}
                          error={Boolean(formErrors.email)}
                          placeholder="you@example.com"
                        />
                      </FormField>
                    </div>

                    <FormField
                      id="phone"
                      label="Phone number"
                      required
                      error={formErrors.phone}
                    >
                      <PhoneInput
                        id="phone"
                        autoComplete="tel"
                        aria-describedby={formErrors.phone ? "phone-error" : undefined}
                        value={details.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        error={Boolean(formErrors.phone)}
                        placeholder="e.g. +234 906 465 7602"
                      />
                    </FormField>

                    <FormField
                      id="altPhone"
                      label="Alternative phone number"
                      hint="Optional"
                      error={formErrors.altPhone}
                    >
                      <PhoneInput
                        id="altPhone"
                        autoComplete="tel-national"
                        aria-describedby={formErrors.altPhone ? "altPhone-error" : undefined}
                        value={details.altPhone}
                        onChange={(e) => updateField("altPhone", e.target.value)}
                        error={Boolean(formErrors.altPhone)}
                        placeholder="e.g. +234 802 123 4567"
                      />
                    </FormField>

                    {/* Method-specific fields */}
                    {deliveryMethod === "pickup" && (
                      <>
                        <div className="overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_1px_4px_rgba(13,26,61,0.04)] sm:col-span-2">
                          {/* Store Address & Hours */}
                          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
                            <div className="flex min-w-0 items-start gap-3.5">
                              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#D8E2F5]">
                                <MapPin className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8C6A1D]">
                                  Humaiddan Stores Shop
                                </p>
                                <p className="mt-1 font-display text-[14px] font-semibold leading-snug text-[#0D1A3D]">
                                  {STORE_INFO.address}
                                </p>
                                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                                  <Clock className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                                  <span>Open {STORE_INFO.hours}</span>
                                </p>
                              </div>
                            </div>

                            <CopyButton
                              value={STORE_INFO.address}
                              label="Copy address"
                              variant="light"
                              className="h-8 shrink-0 self-start border-[#DCE3EE] bg-[#F8FAFC] px-3 text-[10px] tracking-[0.1em] text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-white sm:self-center"
                            />
                          </div>

                          {/* Ride-App Drop-off Strip */}
                          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EDF1F7] bg-[#FBF9F4] px-4 py-3 sm:px-5">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#8C6A1D] ring-1 ring-inset ring-[#EADCC0]">
                                <Car className="size-4" strokeWidth={1.85} aria-hidden="true" />
                              </span>
                              <div className="min-w-0 text-xs leading-snug">
                                <p className="font-semibold text-[#0D1A3D]">
                                  Bolt, inDrive or any ride app
                                </p>
                                <p className="text-[11.5px] text-[#6B5D42]">
                                  Search for{" "}
                                  <strong className="font-semibold text-[#0D1A3D]">
                                    {STORE_INFO.rideSearchAddress}
                                  </strong>
                                </p>
                              </div>
                            </div>

                            <CopyButton
                              value={STORE_INFO.rideSearchAddress}
                              label="Copy"
                              variant="light"
                              className="h-8 shrink-0 border-[#E5D7B4] bg-white px-3 text-[10px] tracking-[0.1em] text-[#6B572B] hover:border-[#C9A24B] hover:bg-[#FFF9EA]"
                            />
                          </div>

                          {/* Action Buttons */}
                          <div className="grid grid-cols-2 gap-2.5 border-t border-[#EDF1F7] bg-[#F8FAFC] p-3 sm:flex sm:items-center sm:px-5 sm:py-3.5">
                            <a
                              href={STORE_INFO.directionsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#0D1A3D]/15 bg-white px-4 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                            >
                              <Navigation className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                              <span>Get Directions</span>
                              <ArrowUpRight className="hidden size-3.5 opacity-70 sm:inline" aria-hidden="true" />
                            </a>
                            <a
                              href={STORE_INFO.streetViewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] shadow-2xs transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                            >
                              <Eye className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                              <span>Street View</span>
                              <ArrowUpRight className="hidden size-3.5 opacity-70 sm:inline" aria-hidden="true" />
                            </a>
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <FormField
                            id="pickupDate"
                            label="Preferred pickup date"
                            hint="Mon–Fri only · Optional"
                          >
                            <DatePicker
                              id="pickupDate"
                              value={preferredDate}
                              onChange={setPreferredDate}
                              minDate={new Date()}
                              disableWeekends
                              placeholder="Choose a weekday"
                            />
                          </FormField>
                        </div>
                      </>
                    )}

                    {/* Saved Address Picker for Signed-in Users */}
                    {role !== "guest" &&
                      savedAddresses.length > 0 &&
                      (deliveryMethod === "dispatch" || deliveryMethod === "park") && (
                        <div className="sm:col-span-2">
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-primary-950">
                              Saved delivery addresses
                            </p>
                            {!useNewAddress ? (
                              <button
                                type="button"
                                onClick={handleStartNewAddress}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F5F6F8]"
                              >
                                <Plus className="size-3" aria-hidden="true" />
                                <span>Add another address</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const fallback =
                                    savedAddresses.find((a) => a.isDefault) ||
                                    savedAddresses[0];
                                  applySavedAddress(fallback, savedAddresses.indexOf(fallback));
                                }}
                                className="cursor-pointer text-[11px] font-semibold text-[#9A7A2E] underline underline-offset-4 hover:text-[#0D1A3D]"
                              >
                                Use saved address
                              </button>
                            )}
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {savedAddresses.map((addr, idx) => {
                              const key = getAddressKey(addr, idx);
                              const isSelected = !useNewAddress && selectedAddressKey === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => applySavedAddress(addr, idx)}
                                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                                    isSelected
                                      ? "border-[#0D1A3D] bg-[#EEF1F7]/65 ring-1 ring-[#0D1A3D]/15"
                                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-[#FAFBFD]"
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                      isSelected
                                        ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                                        : "border-gray-300 bg-white"
                                    }`}
                                  >
                                    {isSelected && <Check className="size-3" strokeWidth={2.5} />}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="text-xs font-semibold text-[#0D1A3D]">
                                        {addr.label || addr.city || "Saved Address"}
                                      </p>
                                      {addr.isDefault && (
                                        <span className="rounded-full bg-[#FBF6E8] px-2 py-0.5 text-[10px] font-semibold text-[#8F6D1F] ring-1 ring-[#C9A24B]/30">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-0.5 text-[11.5px] leading-snug text-gray-600">
                                      {addr.street}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-gray-500">
                                      {[addr.city, addr.state].filter(Boolean).join(", ")}
                                      {addr.phone ? ` · ${addr.phone}` : ""}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {deliveryMethod === "dispatch" && (
                      <>
                        {(role === "guest" || savedAddresses.length === 0 || useNewAddress) && (
                          <>
                            <FormField
                              id="state"
                              label="State"
                              required
                            >
                              <Select
                                id="state"
                                value={details.state}
                                onValueChange={(val) => updateField("state", val)}
                                options={NIGERIAN_STATES}
                              />
                            </FormField>

                            <FormField
                              id="city"
                              label="City / Area"
                              required
                              error={formErrors.city}
                            >
                              <Input
                                id="city"
                                value={details.city}
                                onChange={(e) => updateField("city", e.target.value)}
                                error={Boolean(formErrors.city)}
                                placeholder="e.g. Abule Egba / Ikeja"
                              />
                            </FormField>

                            <div className="sm:col-span-2">
                              <FormField
                                id="street"
                                label="Street address and nearest landmark"
                                required
                                error={formErrors.street}
                              >
                                <Input
                                  id="street"
                                  value={details.street}
                                  onChange={(e) => updateField("street", e.target.value)}
                                  error={Boolean(formErrors.street)}
                                  placeholder="House number, street name, and nearest landmark"
                                />
                              </FormField>
                            </div>

                            {role !== "guest" && (
                              <div className="sm:col-span-2">
                                <Checkbox
                                  id="saveAddressDispatch"
                                  checked={saveAddressToAccount}
                                  onChange={setSaveAddressToAccount}
                                  label="Save this address to my account"
                                  description="Automatically pre-fill this address the next time you check out."
                                />
                              </div>
                            )}
                          </>
                        )}

                        <div className="sm:col-span-2">
                          <FormField
                            id="dispatchDate"
                            label="Preferred delivery date"
                            hint="Optional"
                          >
                            <DatePicker
                              id="dispatchDate"
                              value={preferredDate}
                              onChange={setPreferredDate}
                              minDate={new Date()}
                              placeholder="Choose a date"
                            />
                          </FormField>
                        </div>
                      </>
                    )}

                    {deliveryMethod === "park" && (
                      <>
                        {(role === "guest" || savedAddresses.length === 0 || useNewAddress) && (
                          <>
                            <FormField
                              id="state"
                              label="State"
                              required
                              error={formErrors.state}
                            >
                              <Select
                                id="state"
                                value={details.state}
                                onValueChange={(val) => updateField("state", val)}
                                options={NIGERIAN_STATES}
                                error={Boolean(formErrors.state)}
                              />
                            </FormField>

                            <FormField
                              id="city"
                              label="City / Town"
                              required
                              error={formErrors.city}
                            >
                              <Input
                                id="city"
                                value={details.city}
                                onChange={(e) => updateField("city", e.target.value)}
                                error={Boolean(formErrors.city)}
                                placeholder="e.g. Ibadan, Abuja, Port Harcourt"
                              />
                            </FormField>
                          </>
                        )}

                        <div className="sm:col-span-2">
                          <FormField
                            id="nearestPark"
                            label="Nearest motor park"
                            required
                            error={formErrors.nearestPark}
                          >
                            <Input
                              id="nearestPark"
                              value={details.nearestPark}
                              onChange={(e) => updateField("nearestPark", e.target.value)}
                              error={Boolean(formErrors.nearestPark)}
                              placeholder="e.g. Ojota Park, Jibowu Park, Utako Park"
                            />
                          </FormField>
                          <p className="mt-1.5 text-xs text-gray-500">
                            Choose a motor park where you can collect your parcel.
                          </p>
                          {role !== "guest" &&
                            (savedAddresses.length === 0 || useNewAddress) && (
                              <div className="mt-3">
                                <Checkbox
                                  id="saveAddressPark"
                                  checked={saveAddressToAccount}
                                  onChange={setSaveAddressToAccount}
                                  label="Save this destination to my account"
                                  description="We'll show it automatically on your next checkout."
                                />
                              </div>
                            )}
                          <FormAlert variant="warning" className="mt-3">
                            Park deliveries leave Lagos on <strong>Tuesdays and Fridays only</strong>.
                          </FormAlert>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Step 3 Footer Buttons */}
                  <div className={stepActionsClass}>
                    <Button
                      type="button"
                      variant="outline"
                      shape="rounded"
                      onClick={() => goToStep(2)}
                      className={backButtonClass}
                    >
                      <ArrowLeft className="size-4 shrink-0" />
                      <span>Back</span>
                    </Button>
                    <Button
                      type="submit"
                      shape="rounded"
                      className={stepButtonClass}
                    >
                      <span>Review order</span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Button>
                  </div>
                </form>
              )}

              {/* STEP 4: REVIEW & COMPLETE ORDER */}
              {step === 4 && (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500 ring-1 ring-primary-100">
                      <ClipboardCheck
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.5}
                      />
                    </span>
                    <div>
                      <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                        Confirm your details
                      </h1>
                      <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                        Double-check your delivery and payment details before placing your order.
                      </p>
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <div className="mt-6 space-y-3">
                    {/* Delivery & Contact Summary */}
                    <div className="rounded-2xl border border-gray-200/80 bg-[#FAF9F7]/80 p-4 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-primary-900">
                          {activeDelivery.shortLabel}
                        </p>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="text-xs font-semibold text-primary-500 underline underline-offset-4 hover:text-accent-600 cursor-pointer"
                        >
                          Edit details
                        </button>
                      </div>
                      <p className="mt-1.5 font-semibold text-gray-900">
                        {fullName}
                      </p>
                      <p className="text-xs text-gray-600 wrap-anywhere">
                        {[details.phone, details.altPhone, details.email]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="mt-1 text-xs text-gray-700">
                        {deliveryMethod === "pickup" && STORE_INFO.address}
                        {deliveryMethod === "dispatch" &&
                          [details.street, details.city, details.state]
                            .filter(Boolean)
                            .join(", ")}
                        {deliveryMethod === "park" &&
                          `Park: ${details.nearestPark} · ${details.city}, ${details.state}`}
                      </p>
                      {preferredDate && (
                        <p className="mt-1.5 text-xs text-gray-600">
                          {deliveryMethod === "pickup"
                            ? "Preferred pickup date:"
                            : "Preferred delivery date:"}{" "}
                          <span className="font-medium text-primary-950">
                            {formatPreferredDate(preferredDate)}
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Payment & Receipt Summary */}
                    <div className="rounded-2xl border border-gray-200/80 bg-[#FAF9F7]/80 p-4 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-primary-900">
                          Bank transfer
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentStage(receipt ? "receipt" : "transfer");
                            goToStep(2);
                          }}
                          className="text-xs font-semibold text-primary-500 underline underline-offset-4 hover:text-accent-600 cursor-pointer"
                        >
                          Edit payment
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-gray-900 tabular-nums">
                        {STORE_INFO.bankAccount.bankName} ·{" "}
                        {STORE_INFO.bankAccount.accountNumber} ·{" "}
                        {STORE_INFO.bankAccount.accountName}
                      </p>
                      {receipt ? (
                        <div className="mt-3 flex items-center gap-3 rounded-xl border border-gray-200/80 bg-white p-2.5">
                          {receipt.previewUrl ? (
                            <a
                              href={receipt.previewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200/80 transition-opacity hover:opacity-85"
                              title="Open receipt preview"
                            >
                              <Image
                                src={receipt.previewUrl}
                                alt={`Uploaded receipt: ${receipt.name}`}
                                fill
                                unoptimized
                                sizes="56px"
                                className="object-cover"
                              />
                            </a>
                          ) : (
                            <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 ring-1 ring-gray-200/80">
                              <FileText className="size-6" strokeWidth={1.6} aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-gray-900">
                              {receipt.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-gray-500 tabular-nums">
                              {receipt.size ? formatFileSize(receipt.size) : "Payment proof"}
                              {receipt.previewUrl ? " · Click image to view" : ""}
                            </p>
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                              <CheckCircle2 aria-hidden="true" className="size-3" />
                              <span>Receipt attached</span>
                            </span>
                          </div>
                        </div>
                      ) : isReceiptSkipped ? (
                        <p className="mt-2 text-xs font-medium text-amber-700">
                          Receipt upload overridden (dev only)
                        </p>
                      ) : (
                        <FormAlert variant="warning" className="mt-3">
                          Your receipt was cleared when the page refreshed.{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentStage("receipt");
                              goToStep(2);
                            }}
                            className="cursor-pointer font-semibold underline underline-offset-2"
                          >
                            Re-upload receipt
                          </button>
                        </FormAlert>
                      )}
                    </div>
                  </div>

                  {/* Step 4 Action Buttons */}
                  {receiptProgress !== null && (
                    <div className="mt-5">
                      <UploadProgress label="Payment receipt" value={receiptProgress} />
                    </div>
                  )}
                  {orderError && (
                    <FormAlert
                      variant="error"
                      title="Order could not be placed"
                      message={orderError}
                      onClose={() => setOrderError("")}
                      className="mt-5"
                    />
                  )}
                  <div className={stepActionsClass}>
                    <Button
                      type="button"
                      variant="outline"
                      shape="rounded"
                      onClick={() => goToStep(3)}
                      disabled={submittingOrder}
                      className={backButtonClass}
                    >
                      <ArrowLeft className="size-4 shrink-0" />
                      <span>Back</span>
                    </Button>

                    <Button
                      type="button"
                      shape="rounded"
                      disabled={submittingOrder || checkingStock || stockIssues.length > 0}
                      onClick={handlePlaceOrder}
                      className={stepButtonClass}
                    >
                      <span>{checkingStock && !submittingOrder ? "Checking stock..." : submitLabel}</span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </Button>
                  </div>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 w-fit items-center gap-2 rounded-xl border border-[#25D366]/35 bg-[#EBFBF1] px-4 py-2 text-xs font-semibold text-[#126B36] transition-colors hover:border-[#1E9E50] hover:bg-[#1E9E50] hover:text-white sm:text-[13px]"
                    >
                      <WhatsAppIcon className="size-4 shrink-0" />
                      <span>Share order on WhatsApp</span>
                    </a>
                    <p className="text-[11.5px] leading-relaxed text-gray-500">
                      Attach your receipt inside WhatsApp if sharing.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Editorial Sticky Order Summary Card */}
          <aside
            id="checkout-order-summary"
            aria-labelledby="checkout-order-summary-title"
            className={`row-start-2 min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_20px_54px_-34px_rgba(12,21,66,0.16)] lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:block ${summaryOpen ? "block" : "hidden"}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-5 sm:px-6 sm:pt-6">
              <div>
                <h2
                  id="checkout-order-summary-title"
                  className="font-display text-base font-semibold tracking-[-0.015em] text-gray-900"
                >
                  Order summary
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 tabular-nums">
                  {items.length} {items.length === 1 ? "product" : "products"}
                  {totalPieces > 0 ? ` · ${totalPieces} pcs` : ""}
                </p>
              </div>
              <Link
                href="/cart"
                className="rounded-lg border border-gray-200/90 bg-[#FAF9F7] px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-100 hover:text-gray-900"
              >
                Edit cart
              </Link>
            </div>

            {/* Scrollable Line Items with Soft Bottom Fade */}
            <div className="relative border-t border-gray-100">
              <ul className="divide-y divide-gray-100 px-6 lg:max-h-[372px] lg:overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {items.map((item) => {
                  const meta = getUnitMeta(item);
                  const pricing = getLinePricing(item, items, role, productQtyTotals);
                  const itemLineTotal = pricing.lineTotal;
                  const baseLineTotal = pricing.baseLineTotal;
                  const hasVolumeDiscount =
                    pricing.unlockedTier !== "none" && pricing.savingsPerUnit > 0;
                  return (
                    <li key={item.key} className="flex items-center gap-3 py-3">
                      <div className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <Image
                          src={getCloudinaryUrl(item.image, "thumb")}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover object-[50%_18%]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 wrap-anywhere">
                          {item.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <p className="text-[11px] font-semibold text-accent-800 tabular-nums">
                            {meta.formatLineMeta(item.quantity)}
                          </p>
                          {hasVolumeDiscount && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              {pricing.discountLabel} (-{pricing.savingsPct}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right tabular-nums">
                        <span className="block font-sans text-sm font-bold text-primary-500">
                          {formatNaira(itemLineTotal)}
                        </span>
                        {hasVolumeDiscount && (
                          <span className="block text-[10.5px] text-gray-400 line-through">
                            {formatNaira(baseLineTotal)}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {items.length > 3 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-8 bg-gradient-to-t from-white via-white/80 to-transparent lg:block"
                />
              )}
            </div>

            {/* Totals Receipt Band */}
            <div className="border-t border-dashed border-gray-200 bg-[#FAF9F7] px-6 pb-5 pt-5">
              <dl className="space-y-2.5 text-[13px] tabular-nums">
                {volumeDiscountTotal > 0 && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/75 px-3 py-1.5 text-xs text-emerald-800">
                    <dt className="font-medium">Volume discount savings</dt>
                    <dd className="font-bold">-{formatNaira(volumeDiscountTotal)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-gray-500">
                    Subtotal{volumeDiscountTotal > 0 ? " (after bulk discount)" : ""}
                  </dt>
                  <dd className="font-medium text-gray-900">{formatNaira(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-emerald-700">
                      <span>Discount</span>
                      {discountCode ? (
                        <span className="rounded bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-emerald-800">
                          {discountCode}
                        </span>
                      ) : null}
                    </dt>
                    <dd className="font-semibold text-emerald-700">
                      -{formatNaira(discount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-gray-500">Delivery</dt>
                  <dd className="text-right text-xs font-medium text-gray-800">
                    {activeDelivery.shippingDisplay}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-200/80 pt-4 tabular-nums">
                <div>
                  <span className="block font-display text-[15px] font-semibold text-gray-900">
                    {step >= 3 ? "Total" : "Pay now"}
                  </span>
                  {activeDelivery.feeType !== "free" && (
                    <span className="block text-[11px] text-gray-500">
                      Excludes delivery fee
                    </span>
                  )}
                </div>
                <span className="text-right font-sans text-[1.6rem] font-semibold tracking-[-0.025em] text-primary-500">
                  {formatNaira(total)}
                </span>
              </div>
            </div>

            {/* Quiet Reassurance Footer */}
            <div className="flex items-center justify-center gap-1.5 border-t border-gray-100 bg-white px-6 py-3 text-[11px] text-gray-500">
              <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Verified bank transfer · Humaiddan Stores</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
