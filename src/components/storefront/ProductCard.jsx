"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Check, Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

const actionClassName =
  "inline-flex min-h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-center text-xs leading-none font-semibold transition-colors sm:min-h-11 sm:text-[13px]";

export function ProductCard({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const productIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const isSaved = productIds.includes(product.id);
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isTrade = role === "wholesale" || role === "premium_wholesale";

  const moqQty = Math.max(1, product.moq || 1);
  const isMoqOnly = Boolean(product.moqOnly && moqQty > 1);
  const productHref = `/products/${product.slug}`;
  const unitPrice = isTrade
    ? getUnitPriceForRole({ ...product, quantity: isMoqOnly ? moqQty : 1 }, role)
    : product.retailPrice;

  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);
  const CartIcon = justAdded ? Check : ShoppingBag;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleQuickAdd(event) {
    event.preventDefault();
    event.stopPropagation();
    if (isOutOfStock) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        image: product.images[0],
        size: product.sizes?.[0] || "One Size",
        color: product.colors?.[0]?.name || "Default",
        retailPrice: product.retailPrice,
        wholesalePrice: product.wholesalePrice,
        moq: product.moq,
        tiers: product.tiers || [],
        quantity: isMoqOnly ? moqQty : 1,
      },
      { openDrawer: true },
    );
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1400);
  }

  function handleWishlist(event) {
    event.preventDefault();
    event.stopPropagation();
    const added = toggleWishlist(product.id);
    toast.success(added ? "Saved to wishlist" : "Removed from wishlist");
  }

  return (
    <article className="flex min-w-0 flex-col rounded-lg border border-gray-300 bg-white transition-colors hover:border-primary-300 focus-within:border-primary-400">
      <div className="relative rounded-t-[inherit] bg-gray-100">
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
          <div className="pointer-events-none absolute inset-x-1.5 top-1.5 pr-10 sm:inset-x-3 sm:top-3 sm:pr-12">
            <Badge
              className="rounded-sm px-1.5 py-0.5 text-[9.5px] leading-tight font-medium tracking-normal whitespace-normal normal-case shadow-none sm:px-2 sm:py-1 sm:text-[11px]"
              variant={product.badge === "Sale" ? "secondary" : "white"}
            >
              {product.badge}
            </Badge>
          </div>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={isSaved}
          className={`absolute right-1.5 top-1.5 flex size-8 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white/95 transition-colors sm:right-3 sm:top-3 sm:size-10 ${
            isSaved
              ? "text-secondary-500"
              : "text-primary-500 hover:text-secondary-500"
          }`}
        >
          <Heart aria-hidden="true" className={`size-3.5 sm:size-[18px] ${isSaved ? "fill-current" : ""}`} strokeWidth={1.6} />
        </button>

        {isOutOfStock && (
          <div className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-sm bg-primary-950 px-1.5 py-0.5 text-[10px] font-medium text-white sm:bottom-3 sm:left-3 sm:px-2 sm:py-1 sm:text-xs">
            Out of Stock
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2.5 py-3 sm:p-4">
        <p className="text-xs leading-4 text-gray-600">{product.categoryName}</p>
        <Link
          href={productHref}
          className="mt-1 line-clamp-2 font-display text-sm leading-5 font-semibold text-gray-900 wrap-anywhere transition-colors hover:text-primary-500 sm:text-base sm:leading-6"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-base leading-6 font-semibold text-primary-900 sm:text-lg">
              {formatNaira(unitPrice)}
            </span>
            {(isTrade || product.compareAtPrice) && (
              <span className="text-xs text-gray-600 line-through">
                {formatNaira(isTrade ? product.retailPrice : product.compareAtPrice)}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-gray-600 empty:hidden">
            {isTrade && (
              <span className="font-medium text-accent-800">
                {role === "premium_wholesale" ? "Premium trade rate" : "Wholesale rate"}
              </span>
            )}
            {moqQty > 1 && (
              <span>{isMoqOnly ? "MOQ" : "Wholesale MOQ"} {moqQty} pcs</span>
            )}
          </div>

          {product.colors?.length > 0 && (
            <div
              className="mt-2 flex min-h-4 items-center gap-1.5"
              role="img"
              aria-label={`Available colours: ${product.colors.map((color) => color.name).join(", ")}`}
            >
              {product.colors.slice(0, 3).map((color) => (
                <span
                  key={color.name}
                  title={color.name}
                  className="size-3 rounded-full border border-black/20"
                  style={{ backgroundColor: color.hex }}
                />
              ))}
              {product.colors.length > 3 && (
                <span className="text-xs text-gray-600">+{product.colors.length - 3}</span>
              )}
            </div>
          )}

          <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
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
              <span>{justAdded ? "Added to cart" : isOutOfStock ? "Sold out" : "Add to cart"}</span>
            </button>
            <Link
              href={productHref}
              className={`${actionClassName} border-gray-300 bg-gray-50 text-primary-500 hover:border-primary-300 hover:bg-primary-50`}
            >
              <span>View product</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" strokeWidth={1.65} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
