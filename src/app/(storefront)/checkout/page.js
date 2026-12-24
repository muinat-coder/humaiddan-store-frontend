"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Landmark,
  MapPin,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useAdminStore } from "@/store/useAdminStore";
import { getBundleSize, getUnitPriceForRole } from "@/services";
import { getBagTotals } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { NIGERIAN_STATES, STORE_INFO } from "@/lib/constants";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { FileUploader } from "@/components/ui/file-uploader";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const STEPS = [
  { id: 1, label: "Delivery" },
  { id: 2, label: "Payment" },
  { id: 3, label: "Details" },
  { id: 4, label: "Review" },
];

const stepTitleClass =
  "font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight font-semibold tracking-[-0.025em] text-primary-950";
const stepActionsClass = "mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-3 border-t border-gray-300 pt-5 sm:mt-8 sm:flex sm:justify-between sm:pt-6";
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
    note: "The delivery app sets the rider fee. It is not included in your bank transfer.",
    feeType: "app",
  },
  {
    id: "park",
    value: "park",
    label: "Park delivery outside Lagos",
    shortLabel: "Park delivery outside Lagos",
    icon: Box,
    shippingDisplay: "Agreed with driver",
    description:
      "We help coordinate waybill delivery to a motor park near you outside Lagos.",
    note: "Agree the waybill fee directly with the driver. It is not included in your bank transfer.",
    feeType: "negotiated",
  },
];

function splitName(fullName = "") {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, discountCode, clearCart } = useCartStore();
  const { user, role } = useSessionStore();
  const addOrder = useAdminStore((state) => state.addOrder);

  const initialName = role === "guest" ? { firstName: "", lastName: "" } : splitName(user.name);

  const [step, setStep] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const stepHeadingRef = useRef(null);
  const shouldFocusStep = useRef(false);
  const [deliveryMethod, setDeliveryMethod] = useState("pickup");
  const [receipt, setReceipt] = useState(null);
  const [skipReceipt, setSkipReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [preferredDate, setPreferredDate] = useState(null);

  const [details, setDetails] = useState({
    firstName: initialName.firstName,
    lastName: initialName.lastName,
    email: user.email || "",
    phone: user.phone || "",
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

  if (items.length === 0) {
    return (
      <div className="bg-gray-100 py-14">
        <div className="site-container">
          <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white shadow-xs">
            <EmptyState
              title="No items in checkout"
              description="Add products to your shopping bag before checking out."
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
  const { itemCount, subtotal, discount } = getBagTotals(
    items,
    role,
    discountCode,
    "standard",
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

  function handleContinueFromPayment() {
    if (!receipt && !skipReceipt) {
      setReceiptError("Choose a payment receipt, or select the demo option below to continue without one.");
      return;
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

  const totalPieces = items.reduce(
    (sum, item) => sum + item.quantity * getBundleSize(item),
    0,
  );

  const itemLines = items
    .map((item, index) => {
      const bSize = getBundleSize(item);
      return `${index + 1}. ${item.name} x${item.quantity} ${item.quantity === 1 ? "bundle" : "bundles"} (${item.quantity * bSize} pcs) - ${formatNaira(
        getUnitPriceForRole(item, role) * item.quantity,
      )}`;
    })
    .join("\n");

  const deliverySummaryLines = [
    `Delivery Method: ${activeDelivery.shortLabel}`,
    fullName ? `Name: ${fullName}` : null,
    details.phone ? `Phone: ${details.phone}` : null,
    details.email ? `Email: ${details.email}` : null,
    deliveryMethod === "pickup" ? `Pickup At: ${STORE_INFO.address}` : null,
    deliveryMethod === "dispatch"
      ? `Address: ${[details.street, details.city, details.state].filter(Boolean).join(", ")}`
      : null,
    deliveryMethod === "park"
      ? `Destination: ${[details.city, details.state].filter(Boolean).join(", ")} (Nearest Park: ${details.nearestPark || "-"})`
      : null,
    receipt
      ? `Payment Receipt: ${receipt.name} (attach in WhatsApp)`
      : skipReceipt
        ? "Payment Receipt: Skipped (Testing)"
        : null,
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
    skipReceipt && !receipt
      ? "This is a demo order. No payment receipt was provided."
      : activeDelivery.feeType === "app"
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

  function handlePlaceOrder() {
    const orderId = `HMD-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    addOrder({
      id: orderId,
      customerId: "demo-checkout",
      customerName: fullName || "Customer",
      customerType:
        role === "wholesale" || role === "premium_wholesale"
          ? "Wholesale"
          : "Trade Buyer",
      date: new Date().toISOString().slice(0, 10),
      status: "Pending",
      paymentStatus: "Pending",
      paymentMethod: `Bank Transfer (${STORE_INFO.bankAccount.bankName})`,
      shippingZone:
        deliveryMethod === "pickup"
          ? "Shop Pickup (Abulegba)"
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
        variant: `Bundle of ${getBundleSize(item)} pcs`,
        qty: item.quantity,
        unitPrice: getUnitPriceForRole(item, role),
      })),
    });

    clearCart();
    toast.success("Demo order placed");
    router.push(`/checkout/confirmation?order=${orderId}&total=${total}`);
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
    <div className="min-h-[calc(100vh-140px)] bg-gray-100 py-6 md:py-12">
      <div className="site-container max-w-5xl max-sm:w-[calc(100%-2rem)]">
        <nav aria-label="Checkout progress" className="mx-auto max-w-xl">
          <ol className="grid grid-cols-4">
            {STEPS.map(({ id, label }) => {
              const isCompleted = id < step;
              const isCurrent = id === step;
              return (
                <li key={id} className="relative not-last:after:absolute not-last:after:top-4 not-last:after:left-1/2 not-last:after:w-full not-last:after:border-t not-last:after:border-gray-300">
                  <button
                    type="button"
                    disabled={!isCompleted}
                    onClick={() => goToStep(id)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Step ${id}: ${label}${isCompleted ? ", completed" : ""}`}
                    className={`relative z-10 flex min-h-14 w-full flex-col items-center gap-2 rounded-md text-xs font-medium ${
                      isCurrent ? "font-semibold text-primary-900" : isCompleted ? "cursor-pointer text-primary-500 hover:underline" : "text-gray-600"
                    }`}
                  >
                    <span aria-hidden="true" className={`grid size-8 place-items-center rounded-full border tabular-nums ${
                      isCurrent ? "border-primary-500 bg-primary-500 text-white" : isCompleted ? "border-primary-200 bg-primary-50" : "border-gray-300 bg-gray-100"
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
            className="row-start-1 flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-left text-primary-900 lg:hidden"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <ShoppingBag aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
              Order summary
              <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${summaryOpen ? "rotate-180" : ""}`} />
            </span>
            <span className="text-right text-sm font-semibold tabular-nums sm:text-base">
              <span className="block text-xs font-medium text-gray-600">Pay now</span>
              {formatNaira(total)}
            </span>
          </button>

          <div className="row-start-3 min-w-0 lg:col-start-1 lg:row-start-1">
            <div
              key={step}
              className="rounded-xl border border-gray-300 bg-white p-4 sm:p-8"
            >
              {/* STEP 1: SELECT DELIVERY METHOD */}
              {step === 1 && (
                <div>
                  <div className="flex items-center gap-2.5">
                    <Box
                      aria-hidden="true"
                      className="size-6 shrink-0 text-primary-500"
                      strokeWidth={1.85}
                    />
                    <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                      How should we deliver your order?
                    </h1>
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
                      variant={activeDelivery.feeType === "free" ? "success" : "info"}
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
                      onClick={() => goToStep(2)}
                      className={stepButtonClass}
                    >
                      <span>Continue to payment</span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 2: BANK TRANSFER PAYMENT + RECEIPT UPLOAD */}
              {step === 2 && (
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
                        Transfer the amount shown below and add your receipt.
                      </p>
                    </div>
                  </div>

                  {/* Premium Official Humaiddan Stores Account Card */}
                  <div className="mt-5 overflow-hidden rounded-lg border border-gray-300 bg-white">
                    {/* Deep Royal Navy Card Header */}
                    <div className="bg-primary-900 px-4 py-4 text-white sm:px-6">
                      <p className="text-xs font-medium text-accent-200">Transfer to</p>
                      <p className="mt-1 font-display text-lg font-semibold">{STORE_INFO.bankAccount.bankName}</p>
                    </div>

                    {/* Account Details Body */}
                    <div className="space-y-3 p-4 sm:p-6">
                      <div>
                        <p className="text-xs text-gray-600">Account name</p>
                        <p className="mt-1 font-semibold text-gray-900">
                          {STORE_INFO.bankAccount.accountName}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">
                            Account number
                          </p>
                          <p className="mt-0.5 font-sans text-[1.18rem] font-bold tracking-[0.04em] text-primary-500 tabular-nums sm:text-2xl">
                            {STORE_INFO.bankAccount.accountNumber}
                          </p>
                        </div>
                        <CopyButton
                          value={STORE_INFO.bankAccount.accountNumber}
                          label="Copy"
                          variant="light"
                          className="min-h-10 shrink-0 px-3.5 text-xs tracking-normal normal-case"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-lg border border-accent-200 bg-accent-50 px-3.5 py-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-accent-800">
                            Amount to transfer
                          </p>
                          <p className="mt-0.5 font-sans text-[1.18rem] font-bold tracking-[-0.015em] text-primary-500 tabular-nums sm:text-xl">
                            {formatNaira(total)}
                          </p>
                        </div>
                        <CopyButton
                          value={String(total)}
                          label="Copy"
                          variant="light"
                          className="min-h-10 shrink-0 px-3.5 text-xs tracking-normal normal-case"
                        />
                      </div>

                      <p className="text-xs leading-relaxed text-gray-600">
                        Use your full name as the transfer reference.
                      </p>
                    </div>
                  </div>

                  {/* Selected Delivery Method Read-only Strip */}
                  <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50/80 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-xs font-medium text-gray-600">
                        <activeDelivery.icon className="size-3.5 text-primary-500" />
                        <span>Delivery method</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="text-xs font-semibold text-primary-500 underline decoration-accent-500 underline-offset-4 hover:text-accent-700 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-gray-900">
                      {activeDelivery.shortLabel}
                    </p>
                    <FormAlert
                      variant={activeDelivery.feeType === "free" ? "success" : "info"}
                      className="mt-3 p-3"
                    >
                      {activeDelivery.note}
                    </FormAlert>
                  </div>

                  {/* Receipt Upload */}
                  <div className="mt-5 space-y-3">
                    <FileUploader
                      id="payment-receipt"
                      label="Payment receipt"
                      helperText="PDF, JPG, PNG or HEIC, up to 2 MB"
                      required={!skipReceipt}
                      disabled={skipReceipt}
                      accept=".pdf,.png,.jpg,.jpeg,.heic"
                      maxSizeMB={2}
                      value={receipt}
                      onChange={(fileData) => {
                        setReceipt(fileData);
                        if (fileData) {
                          setReceiptError("");
                          setSkipReceipt(false);
                        }
                      }}
                      error={receiptError}
                    />

                    <div className="rounded-xl border border-gray-200 bg-gray-50/80 px-4 py-3">
                      <Checkbox
                        id="skip-receipt"
                        checked={skipReceipt}
                        onChange={(checked) => {
                          setSkipReceipt(checked);
                          if (checked) setReceiptError("");
                        }}
                        label="Continue without a receipt (demo only)"
                        description="Use this when testing checkout without making a transfer."
                      />
                    </div>

                    {skipReceipt && (
                      <FormAlert variant="warning" title="Receipt upload skipped">
                        You are continuing for testing without uploading a transfer receipt.
                      </FormAlert>
                    )}
                  </div>

                  {/* Step 2 Footer Buttons */}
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
                </div>
              )}

              {/* STEP 3: DYNAMIC DELIVERY / PICKUP INFORMATION */}
              {step === 3 && (
                <form noValidate onSubmit={(event) => {
                  event.preventDefault();
                  handleContinueFromDetails();
                }}>
                  <div className="flex items-center gap-2.5">
                    <Step3Icon
                      aria-hidden="true"
                      className="size-6 shrink-0 text-primary-500"
                      strokeWidth={1.85}
                    />
                    <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                      {step3Title}
                    </h1>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    Enter the contact details we should use for this order.
                  </p>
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
                        placeholder="906 465 7602"
                      />
                    </FormField>

                    {/* Method-specific fields */}
                    {deliveryMethod === "pickup" && (
                      <>
                        <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-4 sm:col-span-2">
                          <p className="text-xs font-medium text-accent-800">
                            Pickup address
                          </p>
                          <p className="mt-1 font-display text-sm font-bold leading-snug text-primary-500">
                            {STORE_INFO.address}
                          </p>
                          <p className="mt-1 text-xs font-medium text-gray-600">
                            Open {STORE_INFO.hours}
                          </p>
                          <a
                            href={STORE_INFO.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-primary-500 underline decoration-accent-500 underline-offset-4 hover:text-accent-700"
                          >
                            <span>Open in Google Maps</span>
                            <ArrowUpRight className="size-3.5" />
                          </a>
                        </div>

                        <div className="sm:col-span-2">
                          <FormField
                            id="pickupDate"
                            label="Preferred pickup date"
                            hint="Optional"
                          >
                            <DatePicker
                              id="pickupDate"
                              value={preferredDate}
                              onChange={setPreferredDate}
                              minDate={new Date()}
                              placeholder="Choose a date"
                            />
                          </FormField>
                        </div>
                      </>
                    )}

                    {deliveryMethod === "dispatch" && (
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
                            placeholder="e.g. Abulegba / Ikeja"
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
                  <div className="flex items-center gap-2.5">
                    <ClipboardCheck
                      aria-hidden="true"
                      className="size-6 shrink-0 text-primary-500"
                      strokeWidth={1.85}
                    />
                    <h1 ref={stepHeadingRef} tabIndex={-1} className={`${stepTitleClass} scroll-mt-24`}>
                      Review your order
                    </h1>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    Check your contact and payment details before placing your order.
                  </p>

                  {/* Summary Cards */}
                  <div className="mt-6 space-y-3">
                    {/* Delivery & Contact Summary */}
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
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
                        {details.phone}{details.email ? ` · ${details.email}` : ""}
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
                    </div>

                    {/* Payment & Receipt Summary */}
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-primary-900">
                          Bank transfer
                        </p>
                        <button
                          type="button"
                          onClick={() => goToStep(2)}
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
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-success-700">
                          <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                          <span className="min-w-0 wrap-anywhere">Receipt selected: {receipt.name}</span>
                        </p>
                      ) : skipReceipt ? (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-accent-800">
                          <span>Receipt upload skipped for testing</span>
                        </p>
                      ) : null}
                    </div>

                    {/* Items List */}
                    <div className="rounded-xl border border-gray-200 bg-white px-4">
                      <ul className="divide-y divide-gray-200 text-sm">
                        {items.map((item) => (
                          <li key={item.key} className="flex items-center gap-3 py-3">
                            <div className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                sizes="48px"
                                className="object-cover object-[50%_18%]"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-gray-900 wrap-anywhere">
                                {item.name}
                              </p>
                              <p className="text-[11px] font-semibold text-accent-800 tabular-nums">
                                {item.quantity} {item.quantity === 1 ? "bundle" : "bundles"} · {item.quantity * getBundleSize(item)} pcs total
                              </p>
                            </div>
                            <span className="shrink-0 font-sans font-bold text-primary-500 tabular-nums">
                              {formatNaira(
                                getUnitPriceForRole(item, role) * item.quantity,
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Step 4 Action Buttons */}
                  <div className={stepActionsClass}>
                    <Button
                      type="button"
                      variant="outline"
                      shape="rounded"
                      onClick={() => goToStep(3)}
                      className={backButtonClass}
                    >
                      <ArrowLeft className="size-4 shrink-0" />
                      <span>Back</span>
                    </Button>

                    <Button type="button" shape="rounded" onClick={handlePlaceOrder} className={stepButtonClass}>
                      <span>Place order</span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </Button>
                  </div>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary-500 underline decoration-gray-300 underline-offset-4 hover:decoration-primary-500"
                  >
                    <WhatsAppIcon className="size-4 shrink-0" />
                    Share order on WhatsApp
                  </a>
                  <p className="text-xs leading-relaxed text-gray-600">
                    If you&apos;re sending a payment receipt, attach it in WhatsApp.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Premium Sticky Order Summary Card with Product Thumbnails */}
          <aside
            id="checkout-order-summary"
            aria-labelledby="checkout-order-summary-title"
            className={`row-start-2 min-w-0 overflow-hidden rounded-xl border border-gray-300 bg-white lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:block ${summaryOpen ? "block" : "hidden"}`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-300 bg-gray-50 px-4 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <ShoppingBag aria-hidden="true" className="size-4 shrink-0 text-primary-500" strokeWidth={1.5} />
                <h2 id="checkout-order-summary-title" className="font-display text-base font-semibold text-primary-950">
                  Order summary
                </h2>
              </div>
              <span className="text-right text-xs font-medium text-gray-600 tabular-nums">
                {itemCount} {itemCount === 1 ? "bundle" : "bundles"}
              </span>
            </div>

            {/* Cart Items List with Thumbnails */}
            <ul className="divide-y divide-gray-300 px-4 sm:px-6 lg:max-h-[340px] lg:overflow-y-auto">
              {items.map((item) => {
                const bSize = getBundleSize(item);
                const itemTotalPieces = item.quantity * bSize;
                const itemLineTotal = getUnitPriceForRole(item, role) * item.quantity;
                return (
                  <li key={item.key} className="flex items-center gap-3 py-3">
                    <div className="relative shrink-0">
                      <div className="relative aspect-[4/5] w-14 overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-200/80">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover object-[50%_18%]"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-gray-900">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-600 tabular-nums">
                        {item.quantity} {item.quantity === 1 ? "bundle" : "bundles"} · {itemTotalPieces} pcs
                      </p>
                    </div>
                    <span className="shrink-0 font-sans text-[13px] font-bold text-primary-500 tabular-nums">
                      {formatNaira(itemLineTotal)}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Totals Breakdown */}
            <div className="border-t border-gray-300 bg-gray-50 p-4 sm:p-6">
              <dl className="space-y-2.5 text-sm tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-gray-600">
                    Subtotal ({totalPieces} pcs)
                  </dt>
                  <dd className="font-sans font-semibold text-gray-900">
                    {formatNaira(subtotal)}
                  </dd>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between gap-2 text-success-700">
                    <dt>Discount</dt>
                    <dd className="font-sans font-semibold">
                      -{formatNaira(discount)}
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-gray-600">Delivery</dt>
                  <dd className="text-right font-sans text-xs font-semibold text-gray-900">
                    {activeDelivery.shippingDisplay}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-gray-300 pt-4 tabular-nums">
                <span className="font-display text-base font-semibold text-primary-950">
                  Pay now
                </span>
                <span className="text-right font-sans text-2xl font-semibold text-primary-950">
                  {formatNaira(total)}
                </span>
              </div>

              {activeDelivery.feeType !== "free" && (
                <FormAlert variant="info" className="mt-3 p-3">
                  Delivery is paid separately and isn&apos;t included in this total.
                </FormAlert>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
