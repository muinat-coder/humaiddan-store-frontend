"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api-client";
import { formatNaira } from "@/lib/format";

const REFUND_METHODS = ["Bank Transfer", "Store Credit", "Cash"];

export function ProcessRefundModal({
  open,
  onOpenChange,
  order,
  token,
  getToken,
  onRefunded,
}) {
  const orderTotal = Math.max(0, Number(order?.total) || 0);
  const rawPaid = Math.max(0, Number(order?.amountPaid) || 0);
  const maxPaid =
    rawPaid > 0
      ? rawPaid
      : ["Paid", "Verified", "Refund Pending", "Partially Refunded"].includes(
            order?.paymentStatus
          )
        ? orderTotal
        : 0;
  const alreadyRefunded = ["partial", "completed"].includes(order?.refund?.status)
    ? Math.max(0, Number(order?.refund?.amount) || 0)
    : 0;
  const remaining = Math.max(0, maxPaid - alreadyRefunded);

  const [refundType, setRefundType] = useState("full");
  const [amountInput, setAmountInput] = useState("");
  const [method, setMethod] = useState("Bank Transfer");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [bankDetails, setBankDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !order) return;
    setRefundType("full");
    setAmountInput(remaining > 0 ? String(Math.round(remaining)) : "");
    setMethod("Bank Transfer");
    setReference("");
    setReason(order.refund?.reason || order.cancelReason || "");
    setBankDetails(order.refund?.bankDetails || "");
  }, [open, order, remaining]);

  function handleSelectType(nextType) {
    setRefundType(nextType);
    if (nextType === "full") {
      setAmountInput(remaining > 0 ? String(Math.round(remaining)) : "");
    } else if (Number(amountInput) >= remaining) {
      setAmountInput("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!order) return;
    const numericAmount = Math.round(
      Number(String(amountInput || "").replace(/[^\d.]/g, "")) || 0
    );
    if (numericAmount <= 0 || numericAmount > remaining) {
      toast.error(`Enter an amount between ₦1 and ${formatNaira(remaining)}.`);
      return;
    }
    if (reason.trim().length < 2) {
      toast.error("Please enter a reason for this refund.");
      return;
    }

    setSubmitting(true);
    try {
      const authToken = token || (getToken ? await getToken() : null);
      const res = await adminApi.processOrderRefund(
        order.id,
        {
          refundType,
          amount: numericAmount,
          method,
          reference: reference.trim(),
          reason: reason.trim(),
          bankDetails: bankDetails.trim(),
        },
        authToken
      );
      if (res?.data) {
        const isFull = res.data.paymentStatus === "Refunded";
        toast.success(
          isFull
            ? `Full refund of ${formatNaira(numericAmount)} recorded`
            : `Partial refund of ${formatNaira(numericAmount)} recorded`
        );
        onRefunded?.(res.data);
        onOpenChange(false);
      }
    } catch (err) {
      toast.error(err?.message || "Could not process refund.");
    } finally {
      setSubmitting(false);
    }
  }

  const parsedAmount = Math.round(
    Number(String(amountInput || "").replace(/[^\d.]/g, "")) || 0
  );
  const willKeep = Math.max(0, remaining - parsedAmount);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,480px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] bg-[#0D1A3D] px-5 py-4 text-white">
            <div>
              <DialogPrimitive.Title className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <RotateCcw className="size-4 text-[#EAD08B]" />
                <span>Process Refund</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-white/75">
                Order {order?.id} · {order?.customer?.name || "Customer"}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              disabled={submitting}
              aria-label="Close refund modal"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-3 text-xs tabular-nums">
              <div>
                <p className="text-[#64748B]">Paid amount</p>
                <p className="mt-0.5 font-display text-sm font-bold text-[#0D1A3D]">
                  {formatNaira(maxPaid)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#64748B]">Remaining refundable</p>
                <p className="mt-0.5 font-display text-sm font-bold text-rose-700">
                  {formatNaira(remaining)}
                </p>
              </div>
              {alreadyRefunded > 0 && (
                <p className="col-span-2 border-t border-[#E6ECF4] pt-2 text-[11px] text-[#5B6C84]">
                  Already refunded: <strong className="text-[#0D1A3D]">{formatNaira(alreadyRefunded)}</strong>
                </p>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                Refund Type
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
                {[
                  { id: "full", label: "Full Refund", hint: formatNaira(remaining) },
                  { id: "partial", label: "Partial Refund", hint: "Custom amount" },
                ].map((opt) => {
                  const active = refundType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectType(opt.id)}
                      className={`cursor-pointer rounded-lg px-3 py-2 text-left transition-colors ${
                        active
                          ? "bg-white text-[#0D1A3D] shadow-xs ring-1 ring-[#CBD5E1]"
                          : "text-[#64748B] hover:text-[#0D1A3D]"
                      }`}
                    >
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p className="text-[10.5px] opacity-80 tabular-nums">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                  Refund Amount (₦)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={remaining}
                  step="1"
                  required
                  disabled={refundType === "full" || submitting}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Enter amount"
                  className="h-10 w-full rounded-xl border border-[#D4DDE9] bg-white px-3 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none disabled:bg-[#F8FAFC] disabled:text-[#475569]"
                />
                {refundType === "partial" && parsedAmount > 0 && parsedAmount < remaining && (
                  <p className="mt-1 text-[10.5px] text-[#64748B] tabular-nums">
                    Retained after refund: {formatNaira(willKeep)}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                  Refund Method
                </span>
                <select
                  value={method}
                  disabled={submitting}
                  onChange={(e) => setMethod(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#D4DDE9] bg-white px-3 text-sm font-medium text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
                >
                  {REFUND_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                Reason for Refund <span className="text-rose-600">*</span>
              </span>
              <textarea
                rows={2}
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Item out of stock, customer requested cancellation, delivery fee retained..."
                className="w-full resize-none rounded-xl border border-[#D4DDE9] bg-white px-3 py-2 text-base sm:text-xs leading-relaxed text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                  Transfer / Ref ID
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Optional reference"
                  className="h-10 w-full rounded-xl border border-[#D4DDE9] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                  Customer Bank Details
                </span>
                <input
                  type="text"
                  maxLength={300}
                  value={bankDetails}
                  onChange={(e) => setBankDetails(e.target.value)}
                  placeholder="Bank · Account · Name"
                  className="h-10 w-full rounded-xl border border-[#D4DDE9] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#EDF1F7] pt-3.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting || remaining <= 0}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:opacity-50"
              >
                <RotateCcw className="size-3.5" />
                <span>
                  {submitting
                    ? "Processing..."
                    : refundType === "full"
                      ? `Refund ${formatNaira(remaining)}`
                      : parsedAmount > 0
                        ? `Refund ${formatNaira(parsedAmount)}`
                        : "Process partial refund"}
                </span>
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
