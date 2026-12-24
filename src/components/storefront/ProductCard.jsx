"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Check, Heart, Info, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getBundleSize, getUnitPriceForRole } from "@/services";
import { flyToCart } from "@/lib/fly-to-cart";
import { formatNaira } from "@/lib/format";
import { ProductBadge } from "@/components/storefront/ProductBadge";

const CATEGORY_DOT = {
  "adult-jeans": "bg-primary-600",
  "amazon-ladies-wears": "bg-secondary-400",
  bags: "bg-secondary-500",
  kids: "bg-accent-500",
  "ladies-dresses": "bg-secondary-600",
  "ladies-wear": "bg-secondary-500",
  "mens-wear": "bg-primary-500",
  shoes: "bg-accent-600",
  "unisex-round-neck": "bg-primary-400",
  "unisex-vintage-shirt": "bg-accent-700",
};

const actionClassName =
  "inline-flex min-h-9 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-2 text-center text-[11.5px] leading-none font-semibold transition-all duration-200 sm:min-h-10 sm:text-xs";

export function ProductCard({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const productIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const isSaved = productIds.includes(product.id);
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isTrade = role === "wholesale" || role === "premium_wholesale";

  const bundleSize = getBundleSize(product);
  const bundleContents = `${bundleSize} ${bundleSize === 1 ? "piece" : "pieces"}`;
  const categoryDot = CATEGORY_DOT[product.categorySlug] || "bg-accent-500";
  const productHref = `/products/${product.slug}`;
  // Single source of truth: 1-bundle tier pricing matches CartDrawer, /cart, and WhatsApp summary.
  const unitPrice = getUnitPriceForRole({ ...product, quantity: 1 }, role);
  const perPiecePrice = Math.round(unitPrice / bundleSize);
  const strikePrice =
    product.retailPrice > unitPrice
      ? product.retailPrice
      : product.compareAtPrice && product.compareAtPrice > unitPrice
        ? product.compareAtPrice
        : null;

  const [justAdded, setJustAdded] = useState(false);
  const [showBundleInfo, setShowBundleInfo] = useState(false);
  const timerRef = useRef(null);
  const infoRef = useRef(null);
  const imageStageRef = useRef(null);
  const CartIcon = justAdded ? Check : ShoppingBag;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showBundleInfo) return;
    const onPointerDown = (event) => {
      if (infoRef.current && !infoRef.current.contains(event.target)) {
        setShowBundleInfo(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setShowBundleInfo(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showBundleInfo]);

  function handleQuickAdd(event) {
    event.preventDefault();
    event.stopPropagation();
    if (isOutOfStock) return;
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
      moq: product.moq,
      bundleSize,
      tiers: product.tiers || [],
      quantity: 1,
    };

    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1500);

    flyToCart({
      sourceEl: imageStageRef.current,
      imageSrc: product.images[0],
      onArrive: () => {
        addItem(payload, { openDrawer: false });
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
    toast.success(added ? "Saved to wishlist" : "Removed from wishlist");
  }

  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-gray-200/85 bg-white shadow-[0_1px_2px_rgba(4,11,30,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-[0_12px_30px_-10px_rgba(18,42,107,0.14)] focus-within:border-primary-300">
      <div ref={imageStageRef} className="relative rounded-t-[15px] bg-gray-100">
        <Link
          href={productHref}
          className="relative block aspect-[3/4] w-full overflow-hidden rounded-t-[15px] focus-visible:-outline-offset-2"
        >
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`editorial-zoom object-cover object-[50%_18%] ${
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
          className={`press-scale absolute right-1.5 top-1.5 flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:right-2.5 sm:top-2.5 sm:size-10 ${
            isSaved
              ? "text-white"
              : "text-white hover:text-secondary-300"
          }`}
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
      </div>

      <div className="@container flex flex-1 flex-col p-3 sm:p-4">
        {/* Faded Category Eyebrow with Subtle Brand Dot */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <p className="inline-flex min-w-0 items-center gap-1.5 text-[10px] leading-3.5 font-medium uppercase tracking-[0.13em] text-gray-400">
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${categoryDot}`}
            />
            <span className="truncate">{product.categoryName}</span>
          </p>
          {isTrade && (
            <span className="shrink-0 text-[10px] leading-3.5 font-semibold uppercase tracking-[0.1em] text-accent-700">
              {role === "premium_wholesale" ? "Premium" : "Trade"}
            </span>
          )}
        </div>

        {/* Refined Smaller Product Name */}
        <h3 className="mt-1.5 font-display text-[14px] leading-[1.35] font-semibold tracking-[-0.01em] text-primary-950 sm:text-[15px]">
          <Link
            href={productHref}
            className="line-clamp-2 wrap-anywhere transition-colors hover:text-primary-500"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-3">
          {/* Refined Smaller Bundle Price */}
          <div className="tabular-nums">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="font-sans text-[17px] leading-none font-bold tracking-[-0.02em] text-primary-500 sm:text-[18px]">
                {formatNaira(unitPrice)}
              </span>
              <span className="text-[11px] leading-4 font-normal text-gray-400">
                per bundle
              </span>
              {strikePrice && (
                <s className="text-[11px] leading-4 text-gray-400">
                  {formatNaira(strikePrice)}
                </s>
              )}
            </div>

            <div className="relative mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-gray-200 pt-2 text-[11px] leading-4 text-gray-600">
              <span className="inline-flex min-w-0 items-center">
                <span>{bundleContents}</span>
                <span ref={infoRef} className="group/tip inline-flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setShowBundleInfo((prev) => !prev);
                    }}
                    aria-label={`Bundle info: 1 bundle contains ${bundleContents}`}
                    aria-expanded={showBundleInfo}
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-primary-500"
                  >
                    <Info aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                  </button>
                  <span
                    role="tooltip"
                    className={`pointer-events-none absolute top-full left-0 z-20 mt-1.5 max-w-full rounded-lg bg-primary-900 px-2.5 py-1.5 font-sans text-[11px] font-medium text-white shadow-lg shadow-primary-950/20 transition-all duration-150 motion-reduce:transition-none ${
                      showBundleInfo
                        ? "translate-y-0 opacity-100"
                        : "invisible -translate-y-1 opacity-0 group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100"
                    }`}
                  >
                    1 bundle = {bundleContents}
                  </span>
                </span>
              </span>

              <span>{formatNaira(perPiecePrice)} / pc</span>
            </div>
          </div>

          <div className="mt-3 grid gap-1.5 @min-[12rem]:grid-cols-2 @min-[12rem]:gap-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleQuickAdd}
              className={`${actionClassName} press-scale cursor-pointer disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500 ${
                justAdded
                  ? "border-success-200 bg-success-50 text-success-800"
                  : "border-transparent bg-primary-500 text-white shadow-xs shadow-primary-950/15 hover:bg-primary-600"
              }`}
            >
              <CartIcon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.85} />
              <span>{justAdded ? "Added" : isOutOfStock ? "Sold out" : "Add to cart"}</span>
            </button>
            <Link
              href={productHref}
              className={`${actionClassName} press-scale border-primary-100 bg-primary-50/40 text-primary-600 hover:border-primary-300 hover:bg-primary-50`}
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
