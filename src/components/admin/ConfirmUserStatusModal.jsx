"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle, CheckCircle2, Loader2, ShieldOff, X } from "lucide-react";

export function ConfirmUserStatusModal({
  open,
  customer,
  nextIsActive,
  submitting = false,
  onCancel,
  onConfirm,
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  if (!customer) return null;
  const deactivating = nextIsActive === false;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !submitting) onCancel?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,440px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_24px_60px_-20px_rgba(13,26,61,0.35)] focus:outline-none">
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EBF3] bg-[#F8FAFC] px-5 py-4">
            <div className="flex items-start gap-3">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                  deactivating
                    ? "bg-rose-50 text-rose-700 ring-rose-200"
                    : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                }`}
              >
                {deactivating ? (
                  <ShieldOff className="size-5" strokeWidth={1.9} />
                ) : (
                  <CheckCircle2 className="size-5" strokeWidth={1.9} />
                )}
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                  {deactivating ? "Deactivate account?" : "Reactivate account?"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  {customer.name}
                  {customer.email ? ` · ${customer.email}` : customer.phone ? ` · ${customer.phone}` : ""}
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onCancel}
              aria-label="Close"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#E8EEF5] hover:text-[#0D1A3D] disabled:opacity-50"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="space-y-4 p-5">
            {deactivating ? (
              <>
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/75 p-3 text-xs leading-relaxed text-rose-900">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                  <span>
                    All active sessions and access tokens will be cut off immediately. This account
                    will no longer be able to sign in or be assigned to new orders or payments,
                    and will still show as <strong>Deactivated</strong> at the bottom of search
                    results.
                  </span>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="deactivate-reason"
                    className="block text-[11.5px] font-semibold text-[#0D1A3D]"
                  >
                    Reason <span className="font-normal text-[#64748B]">(optional)</span>
                  </label>
                  <textarea
                    id="deactivate-reason"
                    rows={2}
                    maxLength={300}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Duplicate account, fraudulent order, requested closure…"
                    className="w-full resize-none rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/15 sm:text-xs"
                  />
                </div>
              </>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 p-3 text-xs leading-relaxed text-emerald-900">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <span>
                  This account will be restored to <strong>Active</strong> status. They can sign
                  in again and be assigned to new orders and payments. Previous tokens issued
                  before reactivation remain invalidated.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onCancel}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => onConfirm?.(reason.trim())}
                className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                  deactivating
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {submitting && <Loader2 className="size-3.5 animate-spin" />}
                <span>{deactivating ? "Deactivate Account" : "Reactivate Account"}</span>
              </button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
