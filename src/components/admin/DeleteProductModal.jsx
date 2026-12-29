"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Archive,
  Layers,
  MessageSquareText,
  Package,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { Button } from "@/components/ui/button";

export function DeleteProductModal({
  open,
  product,
  deleting = false,
  onClose,
  onConfirm,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [impact, setImpact] = useState(null);
  const [loadingImpact, setLoadingImpact] = useState(false);

  useEffect(() => {
    if (!open || !product) {
      setImpact(null);
      return;
    }
    if (!liveApi) {
      setImpact({
        orders: 0,
        reviews: Number(product.reviewCount) || 0,
        collections: Array.isArray(product.collections) ? product.collections.length : 0,
      });
      return;
    }

    let active = true;
    setLoadingImpact(true);
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const pid = product._id || product.id;
        const res = await adminApi.getProductImpact(pid, token);
        if (active && res?.data) {
          setImpact(res.data);
        }
      } catch {
        if (active) setImpact(null);
      } finally {
        if (active) setLoadingImpact(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [open, product, liveApi, getValidAccessToken]);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !deleting) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,480px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
          {product && (
            <>
              <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={onClose}
                  aria-label="Close modal"
                  className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <X className="size-4" />
                </button>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-200 ring-1 ring-inset ring-rose-400/30">
                    <Archive className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 pr-6">
                    <DialogPrimitive.Title className="font-display text-base font-semibold text-white">
                      Remove Product from Storefront
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="mt-0.5 text-xs text-white/75">
                      Safe, non-destructive archive - historical data stays intact.
                    </DialogPrimitive.Description>
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-6">
                {/* Product Snapshot */}
                <div className="flex items-center gap-3.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#EEF2F7] ring-1 ring-black/6">
                    {product.images?.[0] ? (
                      <img
                        src={getCloudinaryUrl(product.images[0], "thumb")}
                        alt={product.name}
                        className="size-full object-cover object-[50%_18%]"
                      />
                    ) : (
                      <Package className="m-auto mt-4 size-4 text-[#94A3B8]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                      {product.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      <span className="font-mono">{product.sku}</span>
                      {product.categoryName ? ` · ${product.categoryName}` : ""}
                    </p>
                  </div>
                </div>

                {/* Live Impact Check */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Records Protected & Kept Intact
                  </p>
                  {loadingImpact ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F4F6FA]" />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                      <div className="rounded-xl border border-[#E5EBF3] bg-white px-3 py-2.5 text-center">
                        <ShoppingBag className="mx-auto size-4 text-[#0D1A3D]" strokeWidth={1.7} />
                        <p className="mt-1 font-display text-base font-bold text-[#0D1A3D]">
                          {impact ? impact.orders : "-"}
                        </p>
                        <p className="text-[10.5px] text-[#64748B]">Past orders</p>
                      </div>
                      <div className="rounded-xl border border-[#E5EBF3] bg-white px-3 py-2.5 text-center">
                        <MessageSquareText className="mx-auto size-4 text-[#8E6514]" strokeWidth={1.7} />
                        <p className="mt-1 font-display text-base font-bold text-[#0D1A3D]">
                          {impact ? impact.reviews : "-"}
                        </p>
                        <p className="text-[10.5px] text-[#64748B]">Reviews</p>
                      </div>
                      <div className="rounded-xl border border-[#E5EBF3] bg-white px-3 py-2.5 text-center">
                        <Layers className="mx-auto size-4 text-sky-700" strokeWidth={1.7} />
                        <p className="mt-1 font-display text-base font-bold text-[#0D1A3D]">
                          {impact ? impact.collections : Array.isArray(product.collections) ? product.collections.length : 0}
                        </p>
                        <p className="text-[10.5px] text-[#64748B]">Collections</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Reassurance Callout */}
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-3.5 py-3 text-xs leading-relaxed text-emerald-950">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <p>
                    This product will be moved to <strong>Archived</strong> and hidden from shoppers immediately. Its images, past orders, receipts, and sales reports remain safely preserved, and you can restore it anytime.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outlineWhite"
                    shape="pill"
                    disabled={deleting}
                    onClick={onClose}
                    className="h-10 px-5 text-xs font-semibold normal-case tracking-normal"
                  >
                    Cancel
                  </Button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={onConfirm}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Archive className="size-3.5" aria-hidden="true" />
                    <span>{deleting ? "Archiving..." : "Delete & Archive"}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
