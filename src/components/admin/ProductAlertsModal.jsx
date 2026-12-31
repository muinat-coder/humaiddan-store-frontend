"use client";

import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Bell, ExternalLink, X } from "lucide-react";
import { ProductAlertsPanel } from "@/components/admin/ProductAlertsPanel";

export function ProductAlertsModal({
  open,
  onOpenChange,
  productId,
  productName,
  productSlug,
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[86dvh] sm:w-[min(94vw,760px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E6ECF4] bg-[#0D1A3D] px-5 py-3.5 text-white">
            <div className="min-w-0">
              <DialogPrimitive.Title className="flex items-center gap-2 truncate font-display text-sm font-semibold text-white sm:text-base">
                <Bell className="size-4 shrink-0 text-[#EAD08B]" />
                <span className="truncate">{productName || "Product Waitlist"}</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-[11px] text-white/70">
                Shoppers waiting to be notified when this item is available.
              </DialogPrimitive.Description>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {productId && (
                <Link
                  href={`/admin/waitlist/${encodeURIComponent(productId)}`}
                  onClick={() => onOpenChange?.(false)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <ExternalLink className="size-3" />
                  <span className="hidden sm:inline">Full page</span>
                </Link>
              )}
              <DialogPrimitive.Close
                aria-label="Close waitlist modal"
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
            {open && productId && (
              <ProductAlertsPanel
                productId={productId}
                productName={productName}
                productSlug={productSlug}
              />
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
