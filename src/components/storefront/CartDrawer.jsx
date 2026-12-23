"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem } = useCartStore();
  const role = useSessionStore((state) => state.role);
  const [confirming, setConfirming] = useState(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, entry) => {
    const unit = getUnitPriceForRole(entry, role);
    return sum + unit * entry.quantity;
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="absolute inset-0 bg-primary-900/55 backdrop-blur-[2px]"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-300 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4.5 w-4.5 text-primary-500" />
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-primary-500">
              Shopping Bag ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-200 hover:text-gray-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-primary-500">
                <ShoppingBag className="h-6 w-6" />
              </span>
              <p className="font-display text-base font-bold text-primary-500">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-gray-600">
                Browse kids, women, men, shoes, bags, and accessories to add items.
              </p>
              <Button asChild onClick={closeCart} className="mt-6">
                <Link href="/shop">Explore Shop</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-gray-300">
              {items.map((entry) => {
                const unitPrice = getUnitPriceForRole(entry, role);
                return (
                  <li key={entry.key} className="flex gap-4 py-4">
                    <Link
                      href={`/products/${entry.slug}`}
                      onClick={closeCart}
                      className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-200"
                    >
                      <Image
                        src={entry.image}
                        alt={entry.name}
                        fill
                        className="object-cover"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${entry.slug}`}
                          onClick={closeCart}
                          className="text-sm font-semibold text-gray-900 hover:text-primary-500 line-clamp-2"
                        >
                          {entry.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirming === entry.key) {
                              removeItem(entry.key);
                              setConfirming(null);
                            } else {
                              removeItem(entry.key);
                            }
                          }}
                          aria-label={`Remove ${entry.name}`}
                          className="text-gray-600 transition-colors hover:text-secondary-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-gray-600">
                        {entry.color} · {entry.size}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="inline-flex items-center border border-gray-300">
                          <button
                            type="button"
                            onClick={() => updateQuantity(entry.key, entry.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-7 w-7 items-center justify-center text-gray-900 hover:bg-gray-200 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(entry.key, entry.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-7 w-7 items-center justify-center text-gray-900 hover:bg-gray-200 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-primary-500 tabular-nums">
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

        {items.length > 0 && (
          <div className="border-t border-gray-300 bg-gray-100 px-6 py-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="text-lg font-bold text-primary-500 tabular-nums">
                {formatNaira(subtotal)}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              Delivery fees calculated at checkout. Simulated frontend bag only.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button asChild variant="outline" onClick={closeCart}>
                <Link href="/cart">View Bag</Link>
              </Button>
              <Button asChild onClick={closeCart}>
                <Link href="/checkout">Checkout</Link>
              </Button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
