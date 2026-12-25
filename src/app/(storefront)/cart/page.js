"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert, ShoppingBag, Tag, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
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
import { FormAlert } from "@/components/ui/form-alert";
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
    appliedPromo,
    setDiscountCode,
    clearPromo,
    updateQuantity,
    removeItem,
    addItem,
    clearCart,
  } = useCartStore();
  const role = useSessionStore((state) => state.role);
  const accessToken = useSessionStore((state) => state.accessToken);
  const liveApi = isApiConfigured();
  const [couponInput, setCouponInput] = useState(discountCode || "");
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [promoError, setPromoError] = useState("");

  const {
    itemCount,
    totalPieces,
    subtotal,
    discount,
    couponCheck,
    total,
  } = getBagTotals(items, role, discountCode, appliedPromo);

  // Re-validate active promo when cart subtotal or user role changes.
  useEffect(() => {
    if (!liveApi || !discountCode || items.length === 0) return;
    if (
      appliedPromo?.code === discountCode &&
      appliedPromo?.subtotalAtValidation === subtotal &&
      appliedPromo?.roleAtValidation === role
    ) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await commerceApi.validatePromo(discountCode, subtotal, accessToken);
        if (cancelled) return;
        if (res?.valid) {
          setDiscountCode(res.code, {
            code: res.code,
            title: res.title || "",
            discount: res.discount || 0,
            valid: true,
            subtotalAtValidation: subtotal,
            roleAtValidation: role,
          });
          setPromoError("");
        } else {
          clearPromo();
          setPromoError(res?.message || "Promo code is no longer valid for this cart.");
        }
      } catch {
        // Keep current state quietly on transient network hiccups.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [liveApi, discountCode, subtotal, role, accessToken, items.length, appliedPromo, setDiscountCode, clearPromo]);

  const whatsappUrl = `${STORE_INFO.whatsapp}?text=${buildWhatsAppOrderText(items, role, subtotal, discount, totalPieces)}`;

  async function handleApplyCoupon(event) {
    event.preventDefault();
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setPromoError("Enter a promo code.");
      return;
    }
    setPromoError("");

    if (!liveApi) {
      const res = catalogService.validateCoupon(trimmed, subtotal);
      if (!res.valid) {
        setPromoError(res.message);
        toast.error(res.message);
        return;
      }
      setDiscountCode(trimmed, { code: trimmed, discount: res.discount || 0, valid: true });
      toast.success(`Applied code ${trimmed}`);
      return;
    }

    setValidatingPromo(true);
    try {
      const res = await commerceApi.validatePromo(trimmed, subtotal, accessToken);
      if (!res?.valid) {
        const msg = res?.message || "Code not found or inactive.";
        setPromoError(msg);
        toast.error(msg);
        return;
      }
      setDiscountCode(res.code, {
        code: res.code,
        title: res.title || "",
        discount: res.discount || 0,
        valid: true,
        subtotalAtValidation: subtotal,
        roleAtValidation: role,
      });
      setCouponInput(res.code);
      toast.success(`Applied code ${res.code} (${formatNaira(res.discount)} off)`);
    } catch (err) {
      const msg = err.message || "Could not validate promo code.";
      setPromoError(msg);
      toast.error(msg);
    } finally {
      setValidatingPromo(false);
    }
  }

  function handleRemovePromo() {
    clearPromo();
    setCouponInput("");
    setPromoError("");
    toast.success("Promo code removed");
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
    <div className="min-h-[calc(100vh-140px)] bg-[#F7F6F3]">
      <div className="site-container py-8 md:py-14">
        <Breadcrumbs
          items={[{ label: "Home", href: "/home" }, { label: "Shopping cart" }]}
        />
        <div className="fade-up-soft mt-4 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.6rem)] leading-tight font-semibold tracking-[-0.025em] text-gray-900">
            Shopping cart
          </h1>
          {items.length > 0 && (
            <p className="text-sm font-medium text-gray-500 tabular-nums">
              {itemCount} {itemCount === 1 ? "bundle" : "bundles"} · {totalPieces} pcs total
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-gray-200/80 bg-white shadow-[0_18px_50px_-34px_rgba(12,21,66,0.14)]">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our 10 wholesale collections to start adding brand-new products."
              actionLabel="Browse Collections"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-7 lg:grid-cols-[1.38fr_0.62fr] lg:gap-8">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_18px_50px_-34px_rgba(12,21,66,0.14)]">
                <ul className="divide-y divide-gray-100">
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

              <div className="flex flex-wrap items-center justify-between gap-4 px-1 pt-1">
                <Link
                  href="/shop"
                  className="text-xs font-medium text-gray-600 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-gray-900 hover:decoration-gray-500"
                >
                  Continue shopping
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="cursor-pointer text-xs font-medium text-gray-400 transition-colors hover:text-gray-800"
                >
                  Clear cart
                </button>
              </div>
            </div>

            {/* Sticky Summary Panel */}
            <aside className="h-fit overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_18px_50px_-34px_rgba(12,21,66,0.14)] lg:sticky lg:top-24">
              <div className="border-b border-gray-200/80 bg-[#FAF9F7] px-6 py-4">
                <h2 className="font-display text-[15px] font-semibold text-gray-900">
                  Order summary
                </h2>
              </div>

              <div className="p-6">
                <form onSubmit={handleApplyCoupon}>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
                      <Input
                        value={couponInput}
                        onChange={(event) => {
                          setCouponInput(event.target.value);
                          if (promoError) setPromoError("");
                        }}
                        placeholder="Promo code"
                        disabled={validatingPromo}
                        className="h-10 rounded-lg border-gray-200 bg-[#FAF9F7] pl-9 text-xs uppercase placeholder:text-gray-400"
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="outline"
                      shape="rounded"
                      size="sm"
                      disabled={validatingPromo}
                      className="h-10 border-gray-200 text-gray-700 hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900"
                    >
                      {validatingPromo ? "Checking…" : "Apply"}
                    </Button>
                  </div>
                  {promoError && (
                    <FormAlert
                      variant="error"
                      message={promoError}
                      onClose={() => setPromoError("")}
                      className="mt-2.5 text-xs"
                    />
                  )}
                  {couponCheck.valid && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
                      <span className="min-w-0 font-medium">
                        {discountCode.toUpperCase()} applied ({formatNaira(discount)} off)
                        {couponCheck.title ? (
                          <span className="block font-normal text-emerald-700">
                            {couponCheck.title}
                          </span>
                        ) : null}
                      </span>
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        aria-label="Remove promo code"
                        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  )}
                  {!couponCheck.valid && !promoError && (
                    <p className="mt-2 text-[11px] text-gray-500">
                      Try sample code{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setCouponInput("WELCOME10");
                          setPromoError("");
                        }}
                        className="cursor-pointer font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 hover:text-gray-900"
                      >
                        WELCOME10
                      </button>
                    </p>
                  )}
                </form>

                <PurchaseSummary
                  subtotal={subtotal}
                  discount={discount}
                  shippingFee={null}
                  total={total}
                  className="mt-6 border-t border-gray-200/80 pt-5"
                />

                <div className="mt-6 space-y-3">
                  <Button
                    asChild
                    size="lg"
                    shape="rounded"
                    className="w-full bg-primary-900 text-white hover:bg-primary-950"
                  >
                    <Link href="/checkout">
                      <span>Proceed to checkout</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <div className="text-center">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-gray-400 underline decoration-gray-200 underline-offset-4 transition-colors hover:text-gray-700 hover:decoration-gray-400"
                    >
                      <WhatsAppIcon className="size-3.5 shrink-0 opacity-70" />
                      <span>Or order on WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-gray-200/80 pt-4 text-xs text-gray-500">
                  <p className="flex items-start gap-2">
                    <Truck className="mt-0.5 size-3.5 shrink-0 text-gray-400" />
                    <span>
                      Lagos pickup is free. Dispatch rider &amp; park delivery
                      fees are confirmed before dispatch.{" "}
                      <Link
                        href="/shipping"
                        className="font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 hover:text-gray-900"
                      >
                        View guide
                      </Link>
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-gray-400" />
                    <span>
                      Goods sold in good condition are final sale. Confirm bundle
                      counts before checkout.
                    </span>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
