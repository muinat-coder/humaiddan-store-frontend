"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingCart, X } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitMeta, getUnitPriceForRole } from "@/services";
import { getBagTotals, getProductQtyTotalsMap } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { STORE_INFO } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { CartLineItem } from "@/components/storefront/CartLineItem";
import { Button } from "@/components/ui/button";

function buildWhatsAppCartMessage(items, role, subtotal, totalPieces) {
  const lines = items.map((entry) => {
    const unitMeta = getUnitMeta(entry);
    const unitPrice = getUnitPriceForRole(entry, role);
    return `- ${entry.name} (${entry.sku}): ${unitMeta.formatQty(entry.quantity)} - ${formatNaira(unitPrice * entry.quantity)}`;
  });
  const pcsLine = totalPieces > 0 ? `\nExact Pieces: ${totalPieces}` : "";
  return encodeURIComponent(
    `Hello ${STORE_INFO.name}, I'd like to confirm this wholesale order:\n${lines.join("\n")}${pcsLine}\nSubtotal: ${formatNaira(subtotal)}\nPlease confirm availability and delivery fee.`,
  );
}

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, addItem } =
    useCartStore();
  const role = useSessionStore((state) => state.role);
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [dragX, setDragX] = useState(0);
  const touchStartRef = useRef(null);

  useEffect(() => {
    let rafId;
    let closeTimer;

    if (isOpen) {
      setRendered(true);
      rafId = requestAnimationFrame(() => {
        rafId = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      closeTimer = setTimeout(() => setRendered(false), 320);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!rendered) return null;

  function handleTouchStart(event) {
    if (event.touches.length !== 1) return;
    const t = event.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, locked: null };
  }

  function handleTouchMove(event) {
    const start = touchStartRef.current;
    if (!start || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (start.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.locked = Math.abs(dx) > Math.abs(dy) && dx > 0 ? "x" : "y";
    }
    if (start.locked !== "x") return;

    setDragX(Math.max(0, dx));
  }

  function handleTouchEnd() {
    const shouldClose = dragX > 72;
    touchStartRef.current = null;
    setDragX(0);
    if (shouldClose) closeCart();
  }

  const productQtyTotals = getProductQtyTotalsMap(items);
  const { itemCount, totalPieces, subtotal, volumeDiscountTotal } = getBagTotals(items, role);
  const whatsappUrl = `${STORE_INFO.whatsapp}?text=${buildWhatsAppCartMessage(items, role, subtotal, totalPieces)}`;

  function handleRemove(entry) {
    removeItem(entry.key);
    toast.success(`Removed ${entry.name}`, {
      action: {
        label: "Undo",
        onClick: () => addItem(entry, { openDrawer: true }),
      },
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        data-state={visible ? "open" : "closed"}
        className="drawer-backdrop absolute inset-0 bg-primary-950/55 backdrop-blur-[2px]"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        data-state={visible ? "open" : "closed"}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={
          dragX > 0
            ? { transform: `translateX(${dragX}px)`, transition: "none" }
            : undefined
        }
        className="drawer-panel-right relative z-10 flex h-[100dvh] w-full max-w-[440px] touch-pan-y flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-50 text-primary-500">
              <ShoppingCart className="size-4" />
            </span>
            <div>
              <p className="font-display text-sm font-bold uppercase tracking-[0.1em] text-primary-500">
                Your Cart ({itemCount})
              </p>
              {items.length > 0 && (
                <p className="text-[11px] font-medium text-gray-500 tabular-nums">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                  {totalPieces > 0 ? ` · ${totalPieces} pcs` : ""}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="press-scale inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-500"
          >
            <span>Close</span>
            <X className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-2 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-gray-100 text-primary-500">
                <ShoppingCart className="size-7" strokeWidth={1.5} />
              </span>
              <p className="font-display text-lg font-bold text-primary-500">
                Your cart is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-gray-600">
                Browse our wholesale categories to start building your next
                order.
              </p>
              <Button
                asChild
                shape="rounded"
                onClick={closeCart}
                className="press-scale mt-6"
              >
                <Link href="/shop">Explore Categories</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {items.map((entry) => (
                <CartLineItem
                  key={entry.key}
                  entry={entry}
                  role={role}
                  productTotalQty={productQtyTotals.get(String(entry.productId || entry.slug || "").trim())}
                  variant="drawer"
                  onUpdateQuantity={updateQuantity}
                  onRemove={handleRemove}
                  onNavigate={closeCart}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-gray-200 bg-gray-50 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-5">
            {volumeDiscountTotal > 0 && (
              <div className="flex items-center justify-between rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs text-emerald-800 tabular-nums">
                <span className="font-medium">Volume discount savings</span>
                <span className="font-bold">-{formatNaira(volumeDiscountTotal)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-gray-700">Subtotal</span>
              <span className="font-display text-xl font-extrabold text-primary-500 tabular-nums">
                {formatNaira(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 whitespace-nowrap text-[11.5px] leading-snug text-gray-600 sm:text-xs">
              <span className="truncate">Shipping fee confirmed later.</span>
              <Link
                href="/shipping"
                onClick={closeCart}
                className="shrink-0 font-semibold text-primary-500 underline underline-offset-2 hover:text-secondary-500"
              >
                Shipping guide
              </Link>
            </div>
            <Button
              asChild
              size="lg"
              shape="rounded"
              onClick={closeCart}
              className="press-scale w-full"
            >
              <Link href="/checkout">
                <span>Checkout Now</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              shape="rounded"
              onClick={closeCart}
              className="press-scale min-h-10 w-full"
            >
              <Link href="/cart">View Full Cart</Link>
            </Button>
            <div className="flex items-center justify-center gap-3 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-0.5 text-xs">
              <button
                type="button"
                onClick={closeCart}
                className="cursor-pointer font-medium text-gray-600 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-primary-500 hover:decoration-primary-400"
              >
                Continue shopping
              </button>
              <span aria-hidden="true" className="text-gray-300">
                ·
              </span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-gray-500 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-primary-500 hover:decoration-primary-400"
              >
                <WhatsAppIcon className="size-3.5 shrink-0 opacity-75" />
                <span>Order on WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
