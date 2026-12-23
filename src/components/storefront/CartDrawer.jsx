"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingCart, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getBundleSize, getUnitPriceForRole } from "@/services";
import { getBagTotals } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { FreeDeliveryBar } from "@/components/storefront/PurchaseSummary";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, addItem } =
    useCartStore();
  const role = useSessionStore((state) => state.role);
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);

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

  const { itemCount, subtotal, remainingForFreeDelivery, freeDeliveryProgress } =
    getBagTotals(items, role);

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
        className="drawer-panel-right relative z-10 flex h-[100dvh] w-full max-w-[420px] flex-col bg-white shadow-2xl sm:max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-300 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-50 text-primary-500">
              <ShoppingCart className="size-4" />
            </span>
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-primary-500">
              Your Cart ({itemCount} {itemCount === 1 ? "bundle" : "bundles"})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="press-scale flex size-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="border-b border-gray-200 bg-gray-50 px-5 py-3 sm:px-6">
            <FreeDeliveryBar
              subtotal={subtotal}
              remaining={remainingForFreeDelivery}
              progress={freeDeliveryProgress}
            />
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-gray-100 text-primary-500">
                <ShoppingCart className="size-7" strokeWidth={1.5} />
              </span>
              <p className="font-display text-lg font-bold text-primary-500">
                Your cart is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-gray-600">
                Browse kids, women, men, shoes, bags, and accessories to add your favourites.
              </p>
              <Button asChild shape="rounded" onClick={closeCart} className="press-scale mt-6">
                <Link href="/shop">Explore Shop</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {items.map((entry) => {
                const unitPrice = getUnitPriceForRole(entry, role);
                const bundleSize = getBundleSize(entry);
                const totalPieces = entry.quantity * bundleSize;
                return (
                  <li key={entry.key} className="flex gap-3.5 py-4 sm:gap-4">
                    <Link
                      href={`/products/${entry.slug}`}
                      onClick={closeCart}
                      className="relative aspect-[4/5] w-[72px] shrink-0 overflow-hidden rounded-lg bg-gray-200 sm:w-20"
                    >
                      <Image
                        src={entry.image}
                        alt={entry.name}
                        fill
                        sizes="80px"
                        className="object-cover object-[50%_18%]"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${entry.slug}`}
                          onClick={closeCart}
                          className="line-clamp-2 text-sm font-semibold text-gray-900 hover:text-primary-500"
                        >
                          {entry.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemove(entry)}
                          aria-label={`Remove ${entry.name}`}
                          className="shrink-0 rounded-full p-1 text-gray-500 transition-colors hover:bg-secondary-50 hover:text-secondary-500 cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-accent-800 tabular-nums">
                        {entry.quantity} {entry.quantity === 1 ? "bundle" : "bundles"} · {totalPieces} pcs total
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <BagQuantity
                          size="sm"
                          value={entry.quantity}
                          onChange={(qty) => updateQuantity(entry.key, qty)}
                        />
                        <span className="font-display text-sm font-bold text-primary-500 tabular-nums">
                          {formatNaira(unitPrice * entry.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="space-y-3 border-t border-gray-300 bg-gray-50 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-gray-600">Subtotal</span>
              <span className="font-display text-xl font-extrabold text-primary-500 tabular-nums">
                {formatNaira(subtotal)}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              Delivery calculated at checkout. UI simulation only.
            </p>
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
              shape="rounded"
              onClick={closeCart}
              className="press-scale w-full"
            >
              <Link href="/cart">View Full Cart</Link>
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}
