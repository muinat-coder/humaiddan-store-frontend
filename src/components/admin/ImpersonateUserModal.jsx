"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Eye, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";

const REASON_PRESETS = [
  "Order assistance",
  "Verify pricing / tier",
  "Debug account issue",
  "Customer support",
];

export function ImpersonateUserModal({ open, onOpenChange, customer }) {
  const router = useRouter();
  const startImpersonation = useSessionStore((s) => s.startImpersonation);

  const [reason, setReason] = useState("");
  const [destination, setDestination] = useState("/dashboard");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason("");
    setDestination("/dashboard");
  }, [open]);

  async function handleStart(e) {
    e.preventDefault();
    const targetId = customer?.id || customer?._id;
    if (!targetId) return;
    const cleanReason = reason.trim();
    if (cleanReason.length < 2) {
      toast.error("Please enter a brief reason for impersonation.");
      return;
    }

    setSubmitting(true);
    try {
      await startImpersonation(String(targetId), cleanReason);
      toast.success(`Now viewing as ${customer.name || customer.email}`);
      onOpenChange(false);
      router.push(destination);
    } catch (err) {
      toast.error(err?.message || "Could not start impersonation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!submitting) onOpenChange(next);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] bg-[#0D1A3D] px-5 py-4 text-white">
            <div className="min-w-0">
              <DialogPrimitive.Title className="flex items-center gap-2 font-display text-base font-semibold text-white">
                <Eye className="size-4 text-[#EAD08B]" />
                <span>View as {customer?.name || "User"}</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-white/75">
                {customer?.email || "Customer account"}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              disabled={submitting}
              aria-label="Close impersonation modal"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <form onSubmit={handleStart} className="space-y-4 p-5">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#EADCC0] bg-[#FEFBF3] p-3 text-xs leading-relaxed text-[#6B5D42]">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#9A7A2E]" />
              <p>
                Every action you take (orders, profile edits, addresses) will be{" "}
                <strong className="text-[#0D1A3D]">recorded under your admin account</strong> in the Audit Log.
                Password changes and sign-out-all are blocked for safety. Session expires automatically in{" "}
                <strong className="text-[#0D1A3D]">30 minutes</strong> (refreshing returns to admin).
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                Reason <span className="text-rose-600">*</span>
              </span>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      reason === preset
                        ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                        : "border-[#DCE3EE] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly state why you are accessing this account..."
                className="w-full resize-none rounded-xl border border-[#D4DDE9] bg-white px-3 py-2 text-base sm:text-xs leading-relaxed text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                Start On
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "/dashboard", label: "User Dashboard", hint: "Orders, wishlist & profile" },
                  { id: "/", label: "Storefront", hint: "Live prices & cart view" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDestination(opt.id)}
                    className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                      destination === opt.id
                        ? "border-[#0D1A3D] bg-[#F4F6FC] ring-1 ring-[#0D1A3D]/20"
                        : "border-[#DCE3EE] bg-white hover:border-[#94A3B8]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#0D1A3D]">{opt.label}</p>
                    <p className="text-[10.5px] text-[#64748B]">{opt.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#EDF1F7] pt-3.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || reason.trim().length < 2}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#172959] disabled:opacity-50"
              >
                <Eye className="size-3.5 text-[#EAD08B]" />
                <span>{submitting ? "Starting..." : "Enter User View"}</span>
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
