"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck, ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { catalogService, getBundleSize, getUnitPriceForRole } from "@/services";
import { getBagTotals } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import {
  FreeDeliveryBar,
  PurchaseSummary,
} from "@/components/storefront/PurchaseSummary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CartPage() {
  const {
    items,
    discountCode,
    setDiscountCode,
    updateQuantity,
    removeItem,
    addItem,
    clearCart,
  } = useCartStore();
  const role = useSessionStore((state) => state.role);
  const [couponInput, setCouponInput] = useState(discountCode || "");

  const {
    itemCount,
    subtotal,
    discount,
    couponCheck,
    shippingFee,
    remainingForFreeDelivery,
    freeDeliveryProgress,
    total,
  } = getBagTotals(items, role, discountCode);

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

  function handleRemove(item) {
    removeItem(item.key);
    toast.success(`Removed ${item.name}`, {
      action: {
        label: "Undo",
        onClick: () => addItem(item, { openDrawer: false }),
      },
    });
  }

  return (
    <div className="bg-gray-50">
      <div className="site-container py-8 md:py-14">
        <Breadcrumbs
          items={[{ label: "Home", href: "/home" }, { label: "Shopping Cart" }]}
        />
        <div className="fade-up-soft mt-4 flex flex-wrap items-end justify-between gap-3">
          <h1 className="display-heading text-[clamp(2.1rem,4.4vw,3.6rem)] text-primary-500">
            SHOPPING <span className="display-italic text-accent-800">CART.</span>
          </h1>
          {items.length > 0 && (
            <p className="text-sm font-medium text-gray-600 tabular-nums">
              {itemCount} {itemCount === 1 ? "bundle" : "bundles"} ·{" "}
              {items.reduce((sum, i) => sum + i.quantity * getBundleSize(i), 0)} pcs total
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-gray-300 bg-white">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our kids, women, men, shoes, bags, and accessories collections to start adding items."
              actionLabel="Browse Shop"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.38fr_0.62fr]">
            <div className="space-y-4">
              <FreeDeliveryBar
                subtotal={subtotal}
                remaining={remainingForFreeDelivery}
                progress={freeDeliveryProgress}
              />

              <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
                <ul className="divide-y divide-gray-200">
                  {items.map((item) => {
                    const unitPrice = getUnitPriceForRole(item, role);
                    const bundleSize = getBundleSize(item);
                    const totalPieces = item.quantity * bundleSize;
                    return (
                      <li
                        key={item.key}
                        className="flex gap-4 p-4 sm:items-center sm:gap-5 sm:p-5"
                      >
                        <Link
                          href={`/products/${item.slug}`}
                          className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-lg bg-gray-200 sm:w-24"
                        >
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="96px"
                            className="object-cover object-[50%_18%]"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.slug}`}
                              className="line-clamp-2 font-display text-sm font-bold text-primary-500 hover:underline sm:text-base"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-1.5 text-xs text-gray-600 tabular-nums">
                              {formatNaira(unitPrice)} / bundle ·{" "}
                              <strong className="font-semibold text-accent-800">
                                {item.quantity} {item.quantity === 1 ? "bundle" : "bundles"} ({totalPieces} pcs)
                              </strong>
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <BagQuantity
                              size="sm"
                              value={item.quantity}
                              onChange={(qty) => updateQuantity(item.key, qty)}
                            />
                            <span className="min-w-20 text-right font-display text-sm font-bold text-primary-500 tabular-nums sm:text-base">
                              {formatNaira(unitPrice * item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemove(item)}
                              aria-label={`Remove ${item.name}`}
                              className="flex size-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-secondary-50 hover:text-secondary-500 cursor-pointer"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <Link
                  href="/shop"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-primary-500 underline underline-offset-4 hover:text-accent-800"
                >
                  Continue Shopping
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-bold uppercase tracking-[0.12em] text-gray-600 hover:text-secondary-500 cursor-pointer"
                >
                  Clear Cart
                </button>
              </div>
            </div>

            {/* Sticky Summary Panel */}
            <aside className="h-fit rounded-xl border border-gray-300 bg-white p-6 sm:p-7 lg:sticky lg:top-24">
              <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="mt-5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-500" />
                    <Input
                      value={couponInput}
                      onChange={(event) => setCouponInput(event.target.value)}
                      placeholder="Promo code"
                      className="h-10 rounded-lg pl-9 text-xs"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    shape="rounded"
                    size="sm"
                    className="h-10"
                  >
                    Apply
                  </Button>
                </div>
                {!couponCheck.valid && (
                  <p className="mt-2 text-[11px] text-gray-600">
                    Try sample code{" "}
                    <button
                      type="button"
                      onClick={() => setCouponInput("WELCOME10")}
                      className="font-semibold text-primary-500 underline cursor-pointer"
                    >
                      WELCOME10
                    </button>
                  </p>
                )}
                {couponCheck.valid && (
                  <p className="mt-2 text-xs font-semibold text-success-700">
                    Code {discountCode.toUpperCase()} applied ({formatNaira(discount)} off)
                  </p>
                )}
              </form>

              <PurchaseSummary
                subtotal={subtotal}
                discount={discount}
                shippingFee={shippingFee}
                total={total}
                className="mt-6 border-t border-gray-200 pt-5"
              />

              <Button asChild size="lg" shape="rounded" className="mt-6 w-full">
                <Link href="/checkout">
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>

              <div className="mt-5 space-y-2 border-t border-gray-200 pt-4 text-xs text-gray-600">
                <p className="flex items-center gap-2">
                  <Truck className="size-3.5 shrink-0 text-primary-500" />
                  <span>Fast dispatch across Lagos &amp; all Nigerian states.</span>
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 shrink-0 text-primary-500" />
                  <span>UI simulation only. No real payment is charged.</span>
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
