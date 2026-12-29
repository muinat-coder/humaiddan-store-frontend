"use client";

import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Landmark,
  Receipt,
  ShieldCheck,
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
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, toProperCase } from "@/lib/format";
import { CustomerLookupInput } from "@/components/admin/CustomerLookupInput";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { Button } from "@/components/ui/button";
import { UploadProgress } from "@/components/ui/upload-progress";

const STANDALONE_TYPES = [
  { id: "deposit", label: "Deposit", defaultTitle: "Store deposit" },
  { id: "balance", label: "Balance", defaultTitle: "Order balance settlement" },
  { id: "delivery_fee", label: "Delivery", defaultTitle: "Delivery fee payment" },
  { id: "credit", label: "Credit", defaultTitle: "Account credit" },
  { id: "custom", label: "Custom", defaultTitle: "" },
];

const PAYMENT_METHODS = [
  { id: "Bank Transfer", label: "Transfer", icon: Landmark },
  { id: "POS", label: "POS", icon: CreditCard },
  { id: "Cash", label: "Cash", icon: Banknote },
  { id: "Deposit", label: "Deposit", icon: Wallet },
];

const PAYMENT_STATUSES = [
  {
    id: "Awaiting Verification",
    label: "Awaiting",
    hint: "Not confirmed yet",
    icon: Clock,
    activeCard: "border-amber-500 bg-amber-50/70 ring-1 ring-amber-500/25",
    activeIcon: "bg-amber-500 text-white",
    activeText: "text-amber-900",
  },
  {
    id: "Verified",
    label: "Verified",
    hint: "Proof checked",
    icon: ShieldCheck,
    activeCard: "border-sky-600 bg-sky-50/70 ring-1 ring-sky-500/25",
    activeIcon: "bg-sky-600 text-white",
    activeText: "text-sky-900",
  },
  {
    id: "Paid",
    label: "Fully Paid",
    hint: "Money received",
    icon: CheckCircle2,
    activeCard: "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/25",
    activeIcon: "bg-emerald-600 text-white",
    activeText: "text-emerald-900",
  },
];

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(val) {
  const d = stripDigits(val);
  if (!d) return "";
  return Number(d).toLocaleString("en-NG");
}

export function RecordPaymentModal({ open, onClose, onSaved }) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomerDraft, setNewCustomerDraft] = useState(null);
  const [mode, setMode] = useState("standalone"); // "order" | "standalone"
  const [openOrders, setOpenOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrderRef, setSelectedOrderRef] = useState("");
  const [type, setType] = useState("deposit");
  const [title, setTitle] = useState("Store deposit");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [status, setStatus] = useState("Paid");
  const [transferReference, setTransferReference] = useState("");
  const [note, setNote] = useState("");
  const [confirmOrder, setConfirmOrder] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [proofError, setProofError] = useState("");

  // Optional Cloudinary payment proof upload
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const [receipt, setReceipt] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  function resetAll() {
    abortRef.current?.abort();
    setSelectedCustomer(null);
    setNewCustomerDraft(null);
    setMode("standalone");
    setOpenOrders([]);
    setSelectedOrderRef("");
    setType("deposit");
    setTitle("Store deposit");
    setAmount("");
    setPaymentMethod("Bank Transfer");
    setStatus("Paid");
    setTransferReference("");
    setNote("");
    setConfirmOrder(true);
    setReceipt(null);
    setUploading(false);
    setUploadPct(0);
    setFormError("");
    setOrdersError("");
    setProofError("");
  }

  useEffect(() => {
    if (!open) resetAll();
  }, [open]);

  // Load selected customer's unpaid/part-paid orders automatically
  useEffect(() => {
    if (!open || !selectedCustomer || !liveApi) {
      setOpenOrders([]);
      setSelectedOrderRef("");
      return;
    }
    let active = true;
    setLoadingOrders(true);
    setOrdersError("");
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) {
          if (active) setOrdersError("Session expired. Sign in again to load unpaid orders.");
          return;
        }
        const res = await adminApi.getCustomerOpenOrders(
          {
            userId: selectedCustomer.userId || "",
            email: selectedCustomer.email || "",
            phone: selectedCustomer.phone || "",
          },
          token
        );
        if (active) {
          const list = res?.data || [];
          setOpenOrders(list);
          if (list.length > 0 && mode === "order" && !selectedOrderRef) {
            setSelectedOrderRef(list[0].orderRef);
            setAmount(String(list[0].balanceDue || list[0].total || ""));
          }
        }
      } catch (err) {
        if (active) {
          setOpenOrders([]);
          setOrdersError(err?.message || "Could not load unpaid orders.");
        }
      } finally {
        if (active) setLoadingOrders(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedCustomer, liveApi, getValidAccessToken]);

  async function handleFileSelect(file) {
    if (!file) return;
    setProofError("");
    const isAllowed =
      file.type === "application/pdf" || String(file.type || "").startsWith("image/");
    if (!isAllowed) {
      const msg = "Payment proof must be a PDF or JPG/PNG/WebP image.";
      setProofError(msg);
      toast.error(msg);
      return;
    }
    if (file.size > UPLOAD_LIMITS_MB.receipt * 1024 * 1024) {
      const msg = `Files must be ${UPLOAD_LIMITS_MB.receipt} MB or smaller.`;
      setProofError(msg);
      toast.error(msg);
      return;
    }
    if (!liveApi) {
      setProofError("Proof upload requires a live backend connection.");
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
      toast.success("Payment proof uploaded");
    } catch (err) {
      if (!isAbortError(err)) {
        const msg = err.message || "Could not upload payment proof.";
        setProofError(msg);
        toast.error(msg);
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!selectedCustomer && !newCustomerDraft) {
      setFormError("Select an existing customer or add a new buyer first.");
      return;
    }
    if (newCustomerDraft) {
      if (!String(newCustomerDraft.firstName || "").trim()) {
        setFormError("Enter the customer's first name.");
        return;
      }
      if (
        !String(newCustomerDraft.phone || "").trim() &&
        !String(newCustomerDraft.email || "").trim()
      ) {
        setFormError("Provide either a phone number or an email address.");
        return;
      }
    }

    if (mode === "standalone" && !String(title || "").trim()) {
      setFormError("Enter a short description for this payment.");
      return;
    }
    const numericAmount = Number(stripDigits(amount)) || 0;
    if (numericAmount <= 0) {
      setFormError("Enter an amount received greater than ₦0.");
      return;
    }
    if (mode === "order" && !selectedOrderRef) {
      setFormError("Select the order you want to apply this payment to.");
      return;
    }
    if (uploading) {
      setFormError("Wait for the payment proof upload to finish.");
      return;
    }

    const payload = {
      mode,
      type: mode === "order" ? "order_payment" : type,
      title:
        mode === "order"
          ? `Payment for ${selectedOrderRef}`
          : title.trim() || "Custom payment",
      amount: numericAmount,
      paymentMethod,
      status,
      transferReference: transferReference.trim(),
      receipt,
      note: note.trim(),
      source: "custom",
      confirmOrder,
      ...(mode === "order" ? { orderRef: selectedOrderRef } : {}),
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
                firstName: toProperCase(selectedCustomer.firstName || ""),
                lastName: toProperCase(selectedCustomer.lastName || ""),
                email: selectedCustomer.email || "",
                phone: selectedCustomer.phone || "",
                businessName: toProperCase(selectedCustomer.businessName || ""),
              },
            }),
    };

    if (!liveApi) {
      toast.success("Payment recorded (demo mode)");
      onSaved?.({ payment: null, order: null });
      onClose?.();
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createPaymentRecord(payload, token);
      const ref = res?.data?.paymentRef || "Payment";
      toast.success(
        mode === "order"
          ? `${ref} applied to ${selectedOrderRef}`
          : `${ref} recorded for ${res?.data?.customer?.name || "customer"}`
      );
      onSaved?.(res);
      onClose?.();
    } catch (err) {
      const msg = err.message || "Could not record payment.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const numericAmount = Number(stripDigits(amount)) || 0;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !saving) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[92dvh] sm:w-[min(96vw,640px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-[0_32px_70px_-20px_rgba(13,26,61,0.38)]">
          <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            {/* Refined Midnight Navy Header */}
            <div className="shrink-0 bg-[#0D1A3D] px-4 pb-3.5 pt-2.5 text-white sm:px-6 sm:py-4">
              <span
                aria-hidden="true"
                className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#EAD08B] ring-1 ring-inset ring-white/20 sm:size-10">
                    <Landmark className="size-4.5 sm:size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <DialogPrimitive.Title className="truncate font-display text-[16px] font-semibold tracking-[-0.015em] text-white sm:text-[17px]">
                      Record Payment
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="truncate text-[11.5px] text-white/70">
                      Link to an order or log a deposit, balance, or custom payment.
                    </DialogPrimitive.Description>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={onClose}
                  aria-label="Close modal"
                  className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white active:scale-[0.96] sm:size-8"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            {/* Signature Champagne Gold Hairline */}
            <div className="h-[2.5px] w-full shrink-0 bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B]" />

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:space-y-5 sm:px-6 sm:py-5">
              {/* Customer Lookup */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                    Customer
                  </p>
                  {openOrders.length > 0 && (
                    <span className="rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                      {openOrders.length} open {openOrders.length === 1 ? "order" : "orders"}
                    </span>
                  )}
                </div>
                <CustomerLookupInput
                  autoFocus={!selectedCustomer && !newCustomerDraft}
                  value={selectedCustomer}
                  newCustomerDraft={newCustomerDraft}
                  onSelectExisting={(cust) => {
                    setSelectedCustomer(cust);
                    setNewCustomerDraft(null);
                    setFormError("");
                  }}
                  onSelectNewDraft={(draft) => {
                    setSelectedCustomer(null);
                    setNewCustomerDraft(draft);
                    setMode("standalone");
                    setFormError("");
                  }}
                  onClear={() => {
                    setSelectedCustomer(null);
                    setNewCustomerDraft(null);
                    setOpenOrders([]);
                    setSelectedOrderRef("");
                  }}
                />
              </div>

              {/* Payment Type */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#DCE3EE] bg-[#F4F7FC] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("order");
                      if (openOrders.length > 0 && !selectedOrderRef) {
                        setSelectedOrderRef(openOrders[0].orderRef);
                        setAmount(String(openOrders[0].balanceDue || openOrders[0].total || ""));
                      }
                    }}
                    disabled={Boolean(newCustomerDraft)}
                    className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      mode === "order"
                        ? "bg-[#0D1A3D] text-white shadow-xs"
                        : "text-[#5B6C84] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Receipt className="size-3.5" />
                    <span>Apply to Order</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("standalone")}
                    className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      mode === "standalone"
                        ? "bg-[#0D1A3D] text-white shadow-xs"
                        : "text-[#5B6C84] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Wallet className="size-3.5" />
                    <span>Standalone / Custom</span>
                  </button>
                </div>

                {/* Mode A: Existing Order Picker */}
                {mode === "order" && (
                  <div>
                    {!selectedCustomer ? (
                      <p className="rounded-xl border border-dashed border-[#DCE3EE] bg-white px-4 py-4 text-center text-xs text-[#64748B]">
                        Select an existing customer above to load their unpaid orders.
                      </p>
                    ) : loadingOrders ? (
                      <div className="h-20 animate-pulse rounded-xl bg-white ring-1 ring-[#E3EAF4]" />
                    ) : ordersError ? (
                      <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                        <span>{ordersError}</span>
                      </div>
                    ) : openOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#DCE3EE] bg-white px-4 py-4 text-center text-xs text-[#64748B]">
                        No unpaid orders found for {selectedCustomer.name}. Use{" "}
                        <button
                          type="button"
                          onClick={() => setMode("standalone")}
                          className="cursor-pointer font-semibold text-[#0D1A3D] underline underline-offset-2"
                        >
                          Standalone / Custom
                        </button>{" "}
                        to log a deposit instead.
                      </div>
                    ) : (
                      <ul className="max-h-44 space-y-2 overflow-y-auto">
                        {openOrders.map((o) => {
                          const active = selectedOrderRef === o.orderRef;
                          return (
                            <li key={o.orderRef}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrderRef(o.orderRef);
                                  setAmount(String(o.balanceDue || o.total || ""));
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                                  active
                                    ? "border-[#0D1A3D] bg-white ring-1 ring-[#0D1A3D]"
                                    : "border-[#E3EAF4] bg-white/75 hover:border-[#9EB0C8] hover:bg-white"
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <OrderThumbStack items={o.items} size="sm" />
                                  <div className="min-w-0">
                                    <p className="font-mono text-xs font-semibold text-[#0D1A3D]">
                                      {o.orderRef}
                                    </p>
                                    <p className="text-[11px] text-[#64748B]">
                                      {o.paymentStatus} · Total {formatNaira(o.total)}
                                    </p>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right tabular-nums">
                                  <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
                                    Due
                                  </p>
                                  <p className="font-display text-sm font-bold text-[#0D1A3D]">
                                    {formatNaira(o.balanceDue)}
                                  </p>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {/* Mode B: Standalone Custom Description */}
                {mode === "standalone" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {STANDALONE_TYPES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setType(t.id);
                            if (t.defaultTitle) setTitle(t.defaultTitle);
                          }}
                          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                            type === t.id
                              ? "bg-[#0D1A3D] text-[#EAD08B]"
                              : "bg-white text-[#526379] ring-1 ring-inset ring-[#DCE3EE] hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label
                        htmlFor="rp-title"
                        className="block text-[11px] font-semibold text-[#5B6C84]"
                      >
                        Description / Title
                      </label>
                      <input
                        id="rp-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Deposit toward upcoming Pat Pat order"
                        className="mt-1 h-10 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base sm:text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Details */}
              <div className="space-y-4 border-t border-[#EEF2F7] pt-5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rp-amount"
                      className="block text-[11px] font-semibold text-[#0D1A3D]"
                    >
                      Amount Received (₦)
                    </label>
                    <div className="relative mt-1">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B]">
                        ₦
                      </span>
                      <input
                        id="rp-amount"
                        type="text"
                        inputMode="numeric"
                        required
                        value={formatWithCommas(amount)}
                        onChange={(e) => setAmount(stripDigits(e.target.value))}
                        placeholder="50,000"
                        className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-white pl-8 pr-3.5 text-base font-bold text-[#0D1A3D] tabular-nums placeholder:font-normal placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rp-ref"
                      className="block text-[11px] font-semibold text-[#0D1A3D]"
                    >
                      Transfer Reference{" "}
                      <span className="font-normal text-[#64748B]">(optional)</span>
                    </label>
                    <input
                      id="rp-ref"
                      type="text"
                      value={transferReference}
                      onChange={(e) => setTransferReference(e.target.value)}
                      placeholder="e.g. MP20261226..."
                      className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 font-mono text-base sm:text-xs text-[#0D1A3D] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                    />
                  </div>
                </div>

                {/* Method Pills */}
                <div>
                  <p className="text-[11px] font-semibold text-[#5B6C84]">Payment Method</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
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

                {/* Status Cards */}
                <div>
                  <p className="text-[11px] font-semibold text-[#5B6C84]">Payment Status</p>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {PAYMENT_STATUSES.map((s) => {
                      const active = status === s.id;
                      const Icon = s.icon;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setStatus(s.id)}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                            active
                              ? s.activeCard
                              : "border-[#DCE3EE] bg-white hover:border-[#9EB0C8]"
                          }`}
                        >
                          <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${
                              active
                                ? s.activeIcon
                                : "bg-[#F1F5FA] text-[#64748B]"
                            }`}
                          >
                            <Icon className="size-3.5" strokeWidth={2} />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-semibold leading-tight ${
                                active ? s.activeText : "text-[#0D1A3D]"
                              }`}
                            >
                              {s.label}
                            </p>
                            <p className="truncate text-[10.5px] text-[#64748B]">
                              {s.hint}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Proof Upload */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#5B6C84]">
                    Payment proof
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      void handleFileSelect(f);
                    }}
                  />
                  {uploading ? (
                    <div className="rounded-xl border border-[#DCE3EE] bg-white p-3">
                      <UploadProgress label="Uploading payment proof" value={uploadPct} />
                    </div>
                  ) : receipt ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-emerald-900">
                        <FileText className="size-4 shrink-0 text-emerald-700" />
                        <span className="truncate">
                          {receipt.originalName || "Payment proof attached"}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setReceipt(null)}
                        className="cursor-pointer rounded-full p-1 text-emerald-700 hover:bg-emerald-100"
                        aria-label="Remove proof"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAFBFD] px-4 text-xs font-semibold text-[#526379] transition-colors hover:border-[#0D1A3D] hover:bg-white hover:text-[#0D1A3D]"
                    >
                      <UploadCloud className="size-4" />
                      <span>Upload image or PDF</span>
                    </button>
                  )}
                  {proofError && (
                    <p role="alert" className="flex items-center gap-1.5 text-[11px] font-medium text-rose-700">
                      <AlertCircle className="size-3.5 shrink-0 text-rose-600" />
                      <span>{proofError}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Compact Soft-Yellow Internal Note & Confirm Toggle */}
              <div className="space-y-3">
                <input
                  id="rp-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Internal staff note (optional)…"
                  className="h-10 w-full rounded-xl border border-amber-200/80 bg-amber-50/40 px-3.5 text-base sm:text-xs text-[#5C4308] placeholder:text-[#9A7A2E]/70 focus:border-amber-500/70 focus:bg-amber-50/60 focus:outline-none focus:ring-2 focus:ring-amber-400/15"
                />

                {mode === "order" && (
                  <label className="flex cursor-pointer items-center justify-between gap-3 px-0.5 text-xs text-[#334155]">
                    <span>Move order to <strong>Confirmed</strong></span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={confirmOrder}
                      onClick={() => setConfirmOrder((v) => !v)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        confirmOrder ? "bg-[#0D1A3D]" : "bg-[#CBD5E1]"
                      }`}
                    >
                      <span
                        className={`inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform ${
                          confirmOrder ? "translate-x-[19px]" : "translate-x-[3px]"
                        }`}
                      />
                    </button>
                  </label>
                )}
              </div>
            </div>

            {/* Inline Error Banner */}
            {formError && (
              <div
                role="alert"
                className="mx-6 mb-3 flex items-start justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                <span className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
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

            {/* Sticky White Summary Footer */}
            <div className="shrink-0 border-t border-[#E5EBF3] bg-white px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:py-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <div className="flex items-baseline justify-between tabular-nums sm:block">
                  <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8494AB]">
                    Amount · {paymentMethod}
                  </p>
                  <strong className="font-display text-lg font-bold leading-tight tracking-[-0.02em] text-[#0D1A3D] sm:text-xl">
                    {formatNaira(numericAmount)}
                  </strong>
                </div>

                <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                  <Button
                    type="button"
                    variant="outlineWhite"
                    shape="pill"
                    disabled={saving}
                    onClick={onClose}
                    className="h-11 px-4 text-xs font-semibold normal-case tracking-normal sm:h-10"
                  >
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 sm:h-10 sm:flex-none"
                  >
                    <Check className="size-3.5" />
                    <span>{saving ? "Saving..." : "Record Payment"}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
