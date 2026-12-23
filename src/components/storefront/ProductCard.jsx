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

const actionClassName =
  "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center text-xs leading-tight font-semibold transition-colors";

export function ProductCard({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const productIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const isSaved = productIds.includes(product.id);
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isTrade = role === "wholesale" || role === "premium_wholesale";

  const bundleSize = getBundleSize(product);
  const productHref = `/products/${product.slug}`;
  const unitPrice = isTrade
    ? getUnitPriceForRole({ ...product, quantity: 1 }, role)
    : product.retailPrice;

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
    <article className="flex min-w-0 flex-col rounded-xl border border-gray-300 bg-white transition-colors hover:border-primary-300 focus-within:border-primary-400">
      <div ref={imageStageRef} className="relative rounded-t-[inherit] bg-gray-200">
        <Link
          href={productHref}
          className="relative block aspect-[3/4] w-full overflow-hidden rounded-t-[inherit] focus-visible:-outline-offset-2"
        >
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover object-[50%_18%] ${
              isOutOfStock ? "opacity-75 grayscale-[20%]" : ""
            }`}
          />
        </Link>

        {product.badge && !isOutOfStock && (
          <div className="pointer-events-none absolute inset-x-2 top-2 pr-10 sm:inset-x-3 sm:top-3 sm:pr-11">
            <ProductBadge
              label={product.badge}
              className="max-w-full rounded-sm px-2 py-1 text-[11px] leading-tight font-medium tracking-normal whitespace-normal normal-case shadow-none"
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

      <div className="flex flex-1 flex-col px-3 py-3 sm:p-4">
        <p className="text-xs leading-4 font-medium text-gray-600">{product.categoryName}</p>
        <h3 className="mt-1 font-display text-sm leading-5 font-semibold text-primary-950 sm:text-base sm:leading-6">
          <Link
            href={productHref}
            className="line-clamp-2 wrap-anywhere transition-colors hover:text-primary-500 hover:underline"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-lg leading-6 font-semibold text-primary-950 sm:text-xl">
              {formatNaira(unitPrice)}
            </span>
            {(isTrade || product.compareAtPrice) && (
              <span className="text-xs text-gray-600 line-through">
                {formatNaira(isTrade ? product.retailPrice : product.compareAtPrice)}
              </span>
            )}
          </div>
          <div className="relative mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex min-h-7 items-center gap-1 rounded-sm bg-accent-50 px-2 text-xs font-medium text-accent-900 tabular-nums">
              <span>{bundleSize} pcs / bundle</span>
              <span ref={infoRef} className="group/tip inline-flex items-center">
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setShowBundleInfo((prev) => !prev);
                  }}
                  aria-label={`Bundle info: 1 bundle contains ${bundleSize} pieces`}
                  aria-expanded={showBundleInfo}
                  className="inline-flex size-5 cursor-pointer items-center justify-center rounded-sm text-accent-800 transition-colors hover:text-primary-500"
                >
                  <Info className="size-3.5" strokeWidth={1.85} />
                </button>
                <span
                  role="tooltip"
                  className={`pointer-events-none absolute bottom-full left-0 z-20 mb-1 max-w-full rounded-md bg-primary-900 px-2 py-1.5 text-xs font-medium text-white transition-opacity duration-150 motion-reduce:transition-none ${
                    showBundleInfo
                      ? "opacity-100"
                      : "invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100"
                  }`}
                >
                  1 bundle = {bundleSize} pieces
                </span>
              </span>
            </span>
            {isTrade && (
              <span className="text-xs font-medium text-primary-500">
                {role === "premium_wholesale" ? "Premium trade" : "Wholesale"}
              </span>
            )}
          </div>

          <div className="@container mt-3 border-t border-gray-200 pt-3">
            <div className="grid gap-1.5 @min-[12rem]:grid-cols-2 @min-[12rem]:gap-2">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleQuickAdd}
                className={`${actionClassName} cursor-pointer disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-600 ${
                  justAdded
                    ? "border-success-200 bg-success-50 text-success-800"
                    : "border-transparent bg-primary-500 text-white hover:bg-primary-900"
                }`}
              >
                <CartIcon aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" strokeWidth={1.65} />
                <span>{justAdded ? "Added bundle" : isOutOfStock ? "Sold out" : "Add to cart"}</span>
              </button>
              <Link
                href={productHref}
                className={`${actionClassName} border-gray-300 bg-white text-primary-500 hover:border-primary-300 hover:bg-primary-50`}
              >
                <span>View product</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" strokeWidth={1.65} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
