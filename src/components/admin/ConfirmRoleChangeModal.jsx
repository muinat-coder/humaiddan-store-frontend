"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const ROLE_META = {
  retail: {
    label: "Standard Buyer",
    badge: "bg-[#F7F9FC] text-[#0D1A3D] ring-[#DCE3EE]",
    summary:
      "Standard buyer access with receipt downloads once payment is confirmed.",
  },
  wholesale_applicant: {
    label: "Distributor Applicant",
    badge: "bg-[#FAF6EC] text-[#7A6126] ring-[#E2D4B0]",
    summary:
      "Moves this account to Distributor Applicant - hidden from the public Distributors directory and unapproved, while keeping the account active.",
  },
  wholesale: {
    label: "Distributor",
    badge: "bg-sky-50 text-sky-800 ring-sky-200",
    summary:
      "Unlocks distributor tier pricing, Quick Order Sheet, CSV export, and invoice PDFs.",
  },
  premium_wholesale: {
    label: "Premium Distributor",
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    summary:
      "Unlocks priority distributor discounts (extra 8% off trade tiers), Quick Order Sheet, and invoice PDFs.",
  },
  staff: {
    label: "Staff",
    badge: "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]",
    summary:
      "Grants access to the Staff Workspace to manage products, categories, and reviews, plus view-only access to inventory, pricing, and promotions (no orders, payments, users, shipping, audit logs, or product deletion).",
  },
  admin: {
    label: "Admin",
    badge: "bg-[#0D1A3D] text-[#EAD08B] ring-[#0D1A3D]",
    summary:
      "Grants full administrator access including orders, payments, revenue reports, settings, and user role management.",
    warning: true,
  },
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ConfirmRoleChangeModal({
  open,
  customer,
  nextRole,
  submitting = false,
  onCancel,
  onConfirm,
}) {
  if (!customer || !nextRole) return null;

  const currentRole = customer.role || "retail";
  const fromMeta = ROLE_META[currentRole] || ROLE_META.retail;
  const toMeta = ROLE_META[nextRole] || {
    label: nextRole,
    badge: "bg-[#F7F9FC] text-[#0D1A3D] ring-[#DCE3EE]",
    summary: "Updates this user's permissions across Humaiddan Stores.",
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen && !submitting) onCancel?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
          {/* Header */}
          <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
            <div className="flex items-start gap-3.5 pr-8">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B] ring-1 ring-white/15">
                {toMeta.warning ? (
                  <ShieldAlert className="size-4" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <ShieldCheck className="size-4" strokeWidth={1.8} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-lg font-semibold leading-snug text-white">
                  Confirm role change
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-white/70">
                  Review the permission update before applying it.
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              disabled={submitting}
              aria-label="Close confirmation dialog"
              className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Body */}
          <div className="space-y-5 p-6">
            {/* User Identity */}
            <div className="flex items-center gap-3 rounded-xl border border-[#E7ECF4] bg-[#F7F9FC] p-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-xs font-semibold text-[#EAD08B]">
                {getInitials(customer.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0D1A3D]">
                  {customer.name}
                </p>
                <p className="truncate text-xs text-[#64748B]">
                  {customer.businessName
                    ? `${customer.businessName} · ${customer.email}`
                    : customer.email}
                </p>
              </div>
            </div>

            {/* Transition */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${fromMeta.badge}`}
              >
                {fromMeta.label}
              </span>
              <ArrowRight className="size-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${toMeta.badge}`}
              >
                {toMeta.label}
              </span>
            </div>

            {/* Effect Summary */}
            <div
              className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                toMeta.warning
                  ? "border-[#EADCC0] bg-[#FEFBF3] text-[#6B5D42]"
                  : "border-[#E7ECF4] bg-white text-[#475569]"
              }`}
            >
              <p>{toMeta.summary}</p>
              {toMeta.warning && (
                <p className="mt-1.5 font-semibold text-[#8E6514]">
                  Only assign Admin to trusted store owners.
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={submitting}
              onClick={onCancel}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              shape="pill"
              disabled={submitting}
              onClick={onConfirm}
              className="h-9 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
            >
              {submitting ? "Updating…" : "Confirm change"}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
