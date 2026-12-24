"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert, ShoppingBag, Tag, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { catalogService, getBundleSize, getUnitPriceForRole } from "@/services";
import { getBagTotals } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { STORE_INFO } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { CartLineItem } from "@/components/storefront/CartLineItem";
import { PurchaseSummary } from "@/components/storefront/PurchaseSummary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function buildWhatsAppOrderText(items, role, subtotal, discount, totalPieces) {
  const lines = items.map((entry) => {
    const bundlePrice = getUnitPriceForRole(entry, role);
    const pieces = entry.quantity * getBundleSize(entry);
    return `- ${entry.name} (${entry.sku}): ${entry.quantity} ${entry.quantity === 1 ? "bundle" : "bundles"} / ${pieces} pcs — ${formatNaira(bundlePrice * entry.quantity)}`;
  });
  const total = Math.max(0, subtotal - discount);
  return encodeURIComponent(
    `Hello ${STORE_INFO.name}, I'd like to confirm this wholesale order:\n${lines.join("\n")}\n\nTotal Pieces: ${totalPieces}\nSubtotal: ${formatNaira(subtotal)}${discount > 0 ? `\nDiscount: -${formatNaira(discount)}` : ""}\nEstimated Total: ${formatNaira(total)}\nPlease confirm availability and delivery fee.`,
  );
}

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
    totalPieces,
    subtotal,
    discount,
    couponCheck,
    total,
  } = getBagTotals(items, role, discountCode);

  const whatsappUrl = `${STORE_INFO.whatsapp}?text=${buildWhatsAppOrderText(items, role, subtotal, discount, totalPieces)}`;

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
              {itemCount} {itemCount === 1 ? "bundle" : "bundles"} · {totalPieces} pcs total
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our 10 wholesale collections to start adding brand-new bundles."
              actionLabel="Browse Collections"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.38fr_0.62fr]">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <ul className="divide-y divide-gray-200">
                  {items.map((item) => (
                    <CartLineItem
                      key={item.key}
                      entry={item}
                      role={role}
                      variant="page"
                      onUpdateQuantity={updateQuantity}
                      onRemove={handleRemove}
                    />
                  ))}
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
                  className="cursor-pointer text-xs font-bold uppercase tracking-[0.12em] text-gray-600 hover:text-secondary-500"
                >
                  Clear Cart
                </button>
              </div>
            </div>

            {/* Sticky Summary Panel */}
            <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 lg:sticky lg:top-24">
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
                      className="cursor-pointer font-semibold text-primary-500 underline"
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
                shippingFee={null}
                total={total}
                className="mt-6 border-t border-gray-200 pt-5"
              />

              <div className="mt-6 space-y-2.5">
                <Button asChild size="lg" shape="rounded" className="w-full">
                  <Link href="/checkout">
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="press-scale inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-whatsapp/45 bg-success-50 px-4 text-xs font-bold uppercase tracking-[0.08em] text-success-800 transition-colors hover:bg-whatsapp hover:text-white"
                >
                  <WhatsAppIcon className="size-4 shrink-0" />
                  <span>Order on WhatsApp</span>
                </a>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-gray-200 pt-4 text-xs text-gray-600">
                <p className="flex items-start gap-2">
                  <Truck className="mt-0.5 size-3.5 shrink-0 text-primary-500" />
                  <span>
                    Lagos pickup is free. Dispatch rider &amp; park delivery
                    fees are confirmed before dispatch.{" "}
                    <Link
                      href="/shipping"
                      className="font-semibold text-primary-500 underline underline-offset-2"
                    >
                      View guide
                    </Link>
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-accent-700" />
                  <span>
                    Goods sold in good condition are final sale. Confirm bundle
                    counts before checkout.
                  </span>
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
