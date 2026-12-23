"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { catalogService, getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CartPage() {
  const { items, discountCode, setDiscountCode, updateQuantity, removeItem, clearCart } =
    useCartStore();
  const role = useSessionStore((state) => state.role);
  const [couponInput, setCouponInput] = useState(discountCode || "");

  const subtotal = items.reduce(
    (sum, item) => sum + getUnitPriceForRole(item, role) * item.quantity,
    0
  );

  const couponCheck = discountCode
    ? catalogService.validateCoupon(discountCode, subtotal)
    : { valid: false, discount: 0 };

  const shippingEstimate = subtotal >= 75000 ? 0 : items.length ? 3500 : 0;
  const total = Math.max(0, subtotal - (couponCheck.discount || 0) + shippingEstimate);

  function handleApplyCoupon(event) {
    event.preventDefault();
    const res = catalogService.validateCoupon(couponInput, subtotal);
    if (!res.valid) {
      toast.error(res.message);
      return;
    }
    setDiscountCode(couponInput);
    toast.success(`Applied code ${couponInput.toUpperCase()}`);
  }

  return (
    <div className="site-container py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Home", href: "/home" }, { label: "Shopping Bag" }]} />
      <h1 className="display-heading mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)] text-primary-500">
        SHOPPING <span className="display-italic text-accent-800">BAG.</span>
      </h1>

      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={ShoppingBag}
            title="Your bag is empty"
            description="Explore our kids, women, men, shoes, bags, and accessories collections to start adding items."
            actionLabel="Browse Shop"
            actionHref="/shop"
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <div className="divide-y divide-gray-300 border-y border-gray-300">
              {items.map((item) => {
                const unitPrice = getUnitPriceForRole(item, role);
                return (
                  <div key={item.key} className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
                    <Link
                      href={`/products/${item.slug}`}
                      className="relative h-28 w-24 shrink-0 overflow-hidden bg-gray-200"
                    >
                      <Image src={item.image} alt={item.name} fill className="object-cover" />
                    </Link>

                    <div className="flex-1">
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-display text-base font-bold text-primary-500 hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-gray-600">
                        SKU: {item.sku} · {item.color} · {item.size}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-gray-900 tabular-nums">
                        {formatNaira(unitPrice)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <div className="inline-flex items-center border border-gray-300 bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-9 w-9 items-center justify-center hover:bg-gray-200 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-9 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-9 w-9 items-center justify-center hover:bg-gray-200 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="min-w-[96px] text-right font-display text-sm font-bold text-primary-500 tabular-nums">
                        {formatNaira(unitPrice * item.quantity)}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.key);
                          toast.success("Item removed");
                        }}
                        aria-label={`Remove ${item.name}`}
                        className="text-gray-600 transition-colors hover:text-secondary-500 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <Link href="/shop" className="text-xs font-bold uppercase tracking-[0.12em] text-primary-500 underline underline-offset-4">
                Continue Shopping
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-bold uppercase tracking-[0.12em] text-gray-600 hover:text-secondary-500 cursor-pointer"
              >
                Clear Bag
              </button>
            </div>
          </div>

          {/* Summary Panel */}
          <aside className="h-fit border border-gray-300 bg-gray-100 p-7">
            <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
              Order Summary
            </h2>

            <form onSubmit={handleApplyCoupon} className="mt-5 flex gap-2">
              <Input
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value)}
                placeholder="Discount code (try WELCOME10)"
                className="h-10 text-xs"
              />
              <Button type="submit" variant="outline" size="sm" className="h-10">
                Apply
              </Button>
            </form>
            {couponCheck.valid && (
              <p className="mt-2 text-xs font-semibold text-success-700">
                Code {discountCode} applied ({formatNaira(couponCheck.discount)} off)
              </p>
            )}

            <dl className="mt-6 space-y-3 border-t border-gray-300 pt-5 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-gray-600">Subtotal</dt>
                <dd className="font-semibold text-gray-900">{formatNaira(subtotal)}</dd>
              </div>
              {couponCheck.discount > 0 && (
                <div className="flex justify-between text-success-700">
                  <dt>Discount</dt>
                  <dd>-{formatNaira(couponCheck.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-gray-600">Estimated Delivery</dt>
                <dd className="font-semibold text-gray-900">
                  {shippingEstimate === 0 ? "Free" : formatNaira(shippingEstimate)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-gray-300 pt-3 text-base">
                <dt className="font-bold text-primary-500">Total</dt>
                <dd className="font-display text-xl font-extrabold text-primary-500">
                  {formatNaira(total)}
                </dd>
              </div>
            </dl>

            <Button asChild size="lg" className="mt-7 w-full">
              <Link href="/checkout">
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <p className="mt-3 text-center text-[11px] text-gray-600">
              UI simulation only. No real payment is charged.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
