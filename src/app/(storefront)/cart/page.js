"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, ChevronRight, ShieldAlert, ShoppingBag, Tag, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { catalogService, getUnitMeta, getUnitPriceForRole } from "@/services";
import { getBagTotals, getProductQtyTotalsMap } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { STORE_INFO } from "@/lib/constants";
import { EmptyState } from "@/components/shared/EmptyState";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { CartLineItem } from "@/components/storefront/CartLineItem";
import { PurchaseSummary } from "@/components/storefront/PurchaseSummary";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";

function buildWhatsAppOrderText(items, role, subtotal, discount, totalPieces) {
  const lines = items.map((entry) => {
    const unitMeta = getUnitMeta(entry);
    const unitPrice = getUnitPriceForRole(entry, role);
    return `- ${entry.name} (${entry.sku}): ${unitMeta.formatQty(entry.quantity)} - ${formatNaira(unitPrice * entry.quantity)}`;
  });
  const total = Math.max(0, subtotal - discount);
  const pcsLine = totalPieces > 0 ? `\nExact Pieces: ${totalPieces}` : "";
  return encodeURIComponent(
    `Hello ${STORE_INFO.name}, I'd like to confirm this wholesale order:\n${lines.join("\n")}${pcsLine}\nSubtotal: ${formatNaira(subtotal)}${discount > 0 ? `\nDiscount: -${formatNaira(discount)}` : ""}\nEstimated Total: ${formatNaira(total)}\nPlease confirm availability and delivery fee.`,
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
    syncItemsFromServer,
  } = useCartStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const [couponInput, setCouponInput] = useState(discountCode || "");
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [priceChanges, setPriceChanges] = useState([]);
  const syncSeqRef = useRef(0);

  const itemsSignature = useMemo(
    () =>
      items
        .map((i) => `${i.productId || i.slug}:${i.quantity}`)
        .sort()
        .join("|"),
    [items]
  );

  // Always refresh cart prices from live backend on load / reorder / role change (debounced).
  useEffect(() => {
    if (!liveApi || items.length === 0) return;
    const seq = ++syncSeqRef.current;
    let active = true;
    const snapshot = items;

    const timer = window.setTimeout(async () => {
      try {
        const token =
          role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
        const response = await commerceApi.validateCheckout(
          snapshot.map((item) => ({
            productId: item.productId,
            slug: item.slug || "",
            quantity: item.quantity,
            size: item.size || "",
            color: item.color || "",
          })),
          token
        );
        if (!active || seq !== syncSeqRef.current) return;
        const liveItems = Array.isArray(response?.data?.items)
          ? response.data.items
          : [];
        if (liveItems.length === 0) return;

        const byId = new Map();
        for (const live of liveItems) {
          if (live.productId) byId.set(live.productId, live);
          if (live.slug) byId.set(live.slug, live);
        }

        const changes = [];
        const seenNames = new Set();
        for (const entry of snapshot) {
          const live = byId.get(entry.productId) || byId.get(entry.slug);
          if (!live) continue;
          const oldUnit = getUnitPriceForRole(entry, role);
          const merged = {
            ...entry,
            retailPrice: live.retailPrice ?? entry.retailPrice,
            wholesalePrice: live.wholesalePrice ?? entry.wholesalePrice,
            premiumWholesalePrice:
              live.premiumWholesalePrice ?? entry.premiumWholesalePrice,
          };
          const newUnit = getUnitPriceForRole(merged, role);
          if (oldUnit > 0 && newUnit > 0 && oldUnit !== newUnit) {
            const label = live.name || entry.name || "Product";
            if (!seenNames.has(label)) {
              seenNames.add(label);
              changes.push({ name: label, oldPrice: oldUnit, newPrice: newUnit });
            }
          }
        }

        syncItemsFromServer(liveItems);
        if (changes.length > 0) {
          setPriceChanges(changes);
        }
      } catch {
        // Leave cart untouched on transient network failures.
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [liveApi, itemsSignature, role, getValidAccessToken, syncItemsFromServer]); // eslint-disable-line react-hooks/exhaustive-deps

  const productQtyTotals = useMemo(() => getProductQtyTotalsMap(items), [items]);
  const {
    totalPieces,
    subtotal,
    volumeDiscountTotal,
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
        const token =
          role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
        const res = await commerceApi.validatePromo(discountCode, subtotal, token);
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
  }, [liveApi, discountCode, subtotal, role, getValidAccessToken, items.length, appliedPromo, setDiscountCode, clearPromo]);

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
      const token =
        role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
      const res = await commerceApi.validatePromo(trimmed, subtotal, token);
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
    <div className="min-h-[calc(100dvh-140px)] bg-[#F7F6F3]">
      {/* Simple, Calm Editorial Cart Hero */}
      <section className="relative overflow-hidden bg-[#0D1A3D] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_65%_at_88%_15%,rgba(201,162,75,0.13),transparent_68%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #EAD08B 1px, transparent 0)",
            backgroundSize: "30px 30px",
          }}
        />

        <div className="site-container relative z-10 py-9 sm:py-12 lg:py-14">
          <nav aria-label="Breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/55">
              <li>
                <Link href="/" className="transition-colors hover:text-[#EAD08B]">
                  Home
                </Link>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ChevronRight aria-hidden="true" className="size-3.5 text-white/30" />
                <span className="font-medium text-white/90">Shopping Cart</span>
              </li>
            </ol>
          </nav>

          <div className="fade-up-soft flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <Eyebrow tone="dark">Order Review</Eyebrow>
              <h1 className="mt-2.5 font-display text-[clamp(2rem,5vw,3.15rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
                Shopping{" "}
                <span className="display-italic font-normal text-[#EAD08B]">
                  Cart.
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {items.length > 0 && (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs font-medium text-white/90 tabular-nums backdrop-blur-xs">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-[#EAD08B]" />
                  <span>
                    {items.length} {items.length === 1 ? "item" : "items"}
                    {totalPieces > 0 ? ` · ${totalPieces} pcs` : ""}
                  </span>
                </span>
              )}
              <Link
                href="/shop"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 px-4 text-xs font-semibold text-white/90 transition-colors hover:border-[#EAD08B]/60 hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                <span>Continue shopping</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="site-container py-8 md:py-12">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white shadow-[0_18px_50px_-34px_rgba(12,21,66,0.14)]">
            <EmptyState
              icon={ShoppingBag}
              title="Your cart is empty"
              description="Explore our curated wholesale stock to start adding brand-new products."
              actionLabel="Browse Products"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[1.38fr_0.62fr] lg:gap-8">
            <div className="space-y-4">
              {priceChanges.length > 0 && (
                <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">
                        {priceChanges.length === 1
                          ? "A product price was updated"
                          : `${priceChanges.length} product prices were updated`}
                      </p>
                      <p className="mt-0.5 text-amber-900/90">
                        Your cart now reflects the latest live prices before checkout:
                      </p>
                      <ul className="mt-1.5 space-y-0.5 text-[11.5px] font-medium">
                        {priceChanges.map((c) => (
                          <li key={c.name} className="tabular-nums">
                            {c.name}:{" "}
                            <span className="line-through opacity-70">
                              {formatNaira(c.oldPrice)}
                            </span>{" "}
                            →{" "}
                            <span className="font-bold text-[#0D1A3D]">
                              {formatNaira(c.newPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss price update notice"
                    onClick={() => setPriceChanges([])}
                    className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-amber-800 hover:bg-amber-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_18px_50px_-34px_rgba(12,21,66,0.14)]">
                <ul className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <CartLineItem
                      key={item.key}
                      entry={item}
                      role={role}
                      productTotalQty={productQtyTotals.get(String(item.productId || item.slug || "").trim())}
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
                  volumeDiscount={volumeDiscountTotal}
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
                      Goods sold in good condition are final sale. Confirm item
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
