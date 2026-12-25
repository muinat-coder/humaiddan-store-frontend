"use client";

import { Heart } from "lucide-react";
import { useWishlistStore } from "@/store/useWishlistStore";
import { catalogService } from "@/services";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { ProductCard } from "@/components/storefront/ProductCard";

export default function WishlistPage() {
  const productIds = useWishlistStore((state) => state.productIds);
  const allProducts = catalogService.getProducts();
  const saved = allProducts.filter((p) => productIds.includes(p.id));

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow="Wishlist"
        title="SAVED ITEMS."
        description="Keep track of your favorite wholesale products before you restock."
        breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Wishlist" }]}
        rightSlot={
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs tabular-nums">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-400" />
            <span>
              {saved.length} {saved.length === 1 ? "saved" : "saved"}
            </span>
          </span>
        }
      />

      <div className="site-container py-10 md:py-16">
        {saved.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={Heart}
              title="No saved items yet"
              description="Tap the heart icon on any bundle to keep track of styles you love."
              actionLabel="Explore Collections"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {saved.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
