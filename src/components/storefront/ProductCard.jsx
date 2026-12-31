"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bell, Check, CheckCircle2, Clock, Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useProductAlertsStore } from "@/store/useProductAlertsStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import {
  getBundleSize,
  getDistributorMinQty,
  getEffectiveMinOrderQtyForRole,
  getMinOrderQtyForRole,
  getPremiumDistributorMinQty,
  getUnitMeta,
  getUnitPriceForRole,
  isMoqWaivedForLowStock,
  isOutOfStockForRole,
  resolveStockStatus,
  shouldHideProductPrice,
} from "@/services";
import { flyToCart } from "@/lib/fly-to-cart";
import { formatNaira } from "@/lib/format";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { trackAddToCart } from "@/lib/analytics";
import { ProductBadge } from "@/components/storefront/ProductBadge";

const actionClassName =
  "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-2 text-center text-xs leading-4 font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";

export function ProductCard({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const productIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const subscriptions = useProductAlertsStore((state) => state.subscriptions);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const isAlertSubscribed =
    mounted &&
    Boolean(
      subscriptions?.[String(product.id || "")] ||
        subscriptions?.[String(product._id || "")] ||
        subscriptions?.[String(product.slug || "")]
    );
  const isSaved = productIds.includes(product.id);
  const effectiveStockStatus = resolveStockStatus(product);
  const isOutOfStock = isOutOfStockForRole(product, role);
  const isComingSoon = effectiveStockStatus === "Coming Soon";
  const isLowStock = !isOutOfStock && effectiveStockStatus === "Low Stock";
  const isMoqWaived = !isOutOfStock && !isComingSoon && isMoqWaivedForLowStock(product, role);
  const usualMinQty = getMinOrderQtyForRole(product, role);

  const unitMeta = getUnitMeta(product);
  const bundleSize = getBundleSize(product);
  const productHref = `/products/${product.slug}`;
  // Single source of truth: 1-unit tier pricing matches CartDrawer, /cart, and WhatsApp summary.
  const unitPrice = getUnitPriceForRole({ ...product, quantity: 1 }, role);
  const hidePrice = shouldHideProductPrice(product);
  const hasPrice = unitPrice > 0 && !hidePrice;
  const perPiecePrice = unitMeta.showPerPiece && hasPrice ? Math.round(unitPrice / bundleSize) : null;
  const strikePrice =
    hasPrice && product.retailPrice > unitPrice
      ? product.retailPrice
      : hasPrice && product.compareAtPrice && product.compareAtPrice > unitPrice
        ? product.compareAtPrice
        : null;

  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);
  const imageStageRef = useRef(null);
  const CartIcon = justAdded ? Check : ShoppingBag;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleQuickAdd(event) {
    event.preventDefault();
    event.stopPropagation();
    if (isOutOfStock || isComingSoon || !hasPrice) return;
    const addQty = getEffectiveMinOrderQtyForRole(product, role);
    const payload = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      image: product.images[0],
      size: "",
      color: "",
      retailPrice: product.retailPrice,
      wholesalePrice: product.wholesalePrice,
      premiumWholesalePrice: product.premiumWholesalePrice ?? null,
      moq: product.moq,
      distributorMoq: getDistributorMinQty(product),
      premiumDistributorMoq: getPremiumDistributorMinQty(product),
      unitType: unitMeta.type,
      baleSizeLabel: unitMeta.baleSizeLabel,
      bundleSize,
      totalStock:
        product.totalStock !== undefined && product.totalStock !== null
          ? Number(product.totalStock)
          : null,
      stockStatus: effectiveStockStatus,
      tiers: product.tiers || [],
      quantity: addQty,
    };

    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1500);

    flyToCart({
      sourceEl: imageStageRef.current,
      imageSrc: product.images[0],
      onArrive: () => {
        addItem(payload, { openDrawer: false });
        trackAddToCart(product, addQty, unitPrice);
      },
      onFinish: () => {
        useCartStore.getState().openCart();
      },
    });
  }

  function handleWishlist(event) {
    event.preventDefault();
    event.stopPropagation();
    const added = toggleWishlist(product.id);
    if (added === null) return;
    toast.success(added ? "Saved to wishlist" : "Removed from wishlist");
  }

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-gray-300 bg-white transition-colors duration-150 hover:border-gray-400 focus-within:border-primary-200">
      <div ref={imageStageRef} className="relative overflow-hidden rounded-t-[15px] bg-gray-100">
        <Link
          href={productHref}
          className="group relative block aspect-[3/4] w-full overflow-hidden focus-visible:-outline-offset-2"
        >
          <Image
            src={getCloudinaryUrl(product.images[0], "card")}
            alt={product.name}
            width={480}
            height={600}
            className={`editorial-zoom size-full object-cover object-[50%_18%] ${
              isOutOfStock ? "opacity-75 grayscale-[20%]" : ""
            }`}
          />
        </Link>

        {product.badge && !isOutOfStock && (
          <div className="pointer-events-none absolute inset-x-2 top-2 pr-10 sm:inset-x-3 sm:top-3 sm:pr-11">
            <ProductBadge
              label={product.badge}
              className="max-w-full rounded-full px-2.5 py-1 text-[10.5px] leading-tight font-semibold tracking-[0.02em] whitespace-normal normal-case shadow-xs"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={isSaved}
          className="press-scale absolute right-1.5 top-1.5 flex size-9 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:text-secondary-300 focus-visible:outline-2 focus-visible:outline-primary-500 sm:right-2.5 sm:top-2.5 sm:size-10"
        >
          <Heart
            aria-hidden="true"
            className={`size-[18px] drop-shadow-[0_1px_3px_rgba(4,11,30,0.65)] sm:size-5 ${
              isSaved ? "fill-secondary-500 text-white" : ""
            }`}
            strokeWidth={1.85}
          />
        </button>

        {isOutOfStock && (
          <div className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-sm bg-primary-950 px-1.5 py-0.5 text-[10px] font-medium text-white sm:bottom-3 sm:left-3 sm:px-2 sm:py-1 sm:text-xs">
            Out of Stock
          </div>
        )}

        {isComingSoon && (
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1A3D] px-2.5 py-0.5 text-[10px] font-semibold leading-tight text-[#EAD08B] shadow-xs sm:text-[10.5px]">
              <Clock aria-hidden="true" className="size-3 shrink-0 text-[#EAD08B]" strokeWidth={2.2} />
              <span>Coming Soon</span>
            </span>
          </div>
        )}

        {isLowStock && (
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-0.5 text-[10px] font-semibold leading-tight text-white shadow-xs sm:text-[10.5px]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-200" />
              <span>Low Stock</span>
            </span>
          </div>
        )}
        {!isLowStock && isMoqWaived && (
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
            <span
              title={`${product.totalStock} left, below your usual ${usualMinQty} min. You can still buy remaining stock.`}
              className="inline-flex items-center gap-1 rounded-full bg-sky-700 px-2 py-0.5 text-[10px] font-semibold leading-tight text-white shadow-xs sm:text-[10.5px]"
            >
              <span>{product.totalStock} left · MOQ waived</span>
            </span>
          </div>
        )}
      </div>

      <div className="@container flex flex-1 flex-col px-3 pt-4 pb-3 sm:p-4 xl:p-5">
        <p className="truncate text-xs leading-4 text-gray-600">
          {product.categoryName}
        </p>
        <h3 className="mt-1 font-display text-sm leading-5 font-semibold text-primary-950 sm:text-base sm:leading-6">
          <Link
            href={productHref}
            className="line-clamp-2 wrap-anywhere transition-colors hover:text-primary-500"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-4 sm:pt-5">
          {isComingSoon && hidePrice ? (
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold leading-6 tracking-tight text-primary-700 sm:text-[15px]">
                Coming Soon
              </span>
              <p className="mt-0.5 text-[11px] leading-4 text-gray-500">
                Price announced at launch
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                <span className="text-base leading-6 font-semibold tracking-tight text-primary-500 sm:text-lg">
                  {hasPrice ? formatNaira(unitPrice) : "—"}
                </span>
                {strikePrice && (
                  <s className="whitespace-nowrap text-[11px] leading-4 text-gray-600">
                    {formatNaira(strikePrice)}
                  </s>
                )}
              </div>
              {unitMeta.type === "bundle" && (
                <p className="mt-1 text-[11px] leading-4 text-gray-600 tabular-nums">
                  <span className="whitespace-nowrap">
                    Bundle of {bundleSize}
                  </span>
                  {perPiecePrice !== null && (
                    <>
                      {" "}
                      <span className="whitespace-nowrap">
                        <span aria-hidden="true">· </span>
                        {formatNaira(perPiecePrice)} / pc
                      </span>
                    </>
                  )}
                </p>
              )}
              {unitMeta.type === "bale" && (
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] leading-4 text-gray-600 tabular-nums">
                  <span className="inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
                    Bale
                  </span>
                  <span className="truncate">{unitMeta.cardDetail}</span>
                </p>
              )}
            </>
          )}

          <div className="mt-4 grid gap-2 @min-[11.25rem]:grid-cols-[1.25fr_1fr]">
            {isComingSoon ? (
              <Link
                href={`${productHref}?notify=1`}
                className={`${actionClassName} press-scale ${
                  isAlertSubscribed
                    ? "border-[#CFE2D6] bg-[#F4F9F6] text-[#2F5E43] hover:border-[#BCD6C6] hover:bg-[#EAF3ED]"
                    : "border-[#E9DEC0] bg-[#FBF8F1] text-[#6B572B] hover:border-[#DDD0AC] hover:bg-[#F5EFE0]"
                }`}
              >
                {isAlertSubscribed ? (
                  <>
                    <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2} />
                    <span>Alert set</span>
                  </>
                ) : (
                  <>
                    <Bell aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.85} />
                    <span>Notify me</span>
                  </>
                )}
              </Link>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock || !hasPrice}
                onClick={handleQuickAdd}
                className={`${actionClassName} press-scale cursor-pointer disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500 ${
                  justAdded
                    ? "border-success-200 bg-success-50 text-success-800"
                    : "border-primary-200 bg-primary-50 text-primary-700 hover:border-primary-300 hover:bg-primary-100"
                }`}
              >
                <CartIcon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.85} />
                <span>{justAdded ? "Added" : isOutOfStock ? "Sold out" : "Add to cart"}</span>
              </button>
            )}
            <Link
              href={productHref}
              className={`${actionClassName} press-scale border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-100 hover:text-primary-950`}
            >
              <span>View</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.85} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
