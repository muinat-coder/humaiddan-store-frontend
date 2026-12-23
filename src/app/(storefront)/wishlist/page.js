"use client";

import { Heart } from "lucide-react";
import { useWishlistStore } from "@/store/useWishlistStore";
import { catalogService } from "@/services";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { ProductCard } from "@/components/storefront/ProductCard";

export default function WishlistPage() {
  const productIds = useWishlistStore((state) => state.productIds);
  const allProducts = catalogService.getProducts();
  const saved = allProducts.filter((p) => productIds.includes(p.id));

  return (
    <div className="site-container py-10 md:py-14">
      <Breadcrumbs items={[{ label: "Home", href: "/home" }, { label: "Wishlist" }]} />
      <h1 className="display-heading mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)] text-primary-500">
        SAVED <span className="display-italic text-accent-800">ITEMS.</span>
      </h1>
      <div className="mt-10">
        {saved.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved items yet"
            description="Tap the heart icon on any product to keep track of styles you love."
            actionLabel="Explore Shop"
            actionHref="/shop"
          />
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
