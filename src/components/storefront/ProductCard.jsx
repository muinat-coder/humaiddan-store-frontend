"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { PriceDisplay } from "@/components/shared/PriceDisplay";
import { Badge } from "@/components/ui/badge";

export function ProductCard({ product }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const productIds = useWishlistStore((state) => state.productIds);
  const isSaved = productIds.includes(product.id);

  function handleQuickAdd(event) {
    event.preventDefault();
    event.stopPropagation();
    addItem({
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
      quantity: 1,
    });
    toast.success(`${product.name} added to bag`);
  }

  function handleWishlist(event) {
    event.preventDefault();
    event.stopPropagation();
    const added = toggleWishlist(product.id);
    toast.success(added ? "Saved to wishlist" : "Removed from wishlist");
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white p-2.5 ring-1 ring-black/5 shadow-md shadow-primary-950/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-primary-950/20">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-gray-200"
      >
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="editorial-zoom object-cover object-center"
        />

        {product.badge && (
          <div className="absolute left-3 top-3">
            <Badge
              variant={
                product.badge === "Sale"
                  ? "secondary"
                  : product.badge === "Best Seller"
                    ? "white"
                    : "default"
              }
            >
              {product.badge}
            </Badge>
          </div>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors cursor-pointer ${
            isSaved ? "text-secondary-500" : "text-primary-500 hover:text-secondary-500"
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
        </button>

        {product.stockStatus === "Out of Stock" && (
          <div className="absolute inset-x-3 bottom-3 bg-primary-900/85 py-1.5 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-white">
            Out of Stock
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-2 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">
          {product.categoryName}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-1 font-display text-sm font-bold text-gray-900 transition-colors hover:text-primary-500 sm:text-[15px]"
        >
          {product.name}
        </Link>

        <PriceDisplay product={product} className="mt-1.5 text-sm" />

        <div className="mt-3.5 flex items-center justify-between gap-2 pt-2 border-t border-gray-300/70">
          <div className="flex items-center gap-1.5">
            {product.colors?.slice(0, 3).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="h-3.5 w-3.5 rounded-full border border-black/15"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={product.stockStatus === "Out of Stock"}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary-500 transition-colors hover:text-accent-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
