"use client";

import { useWishlistStore } from "@/store/useWishlistStore";
import { catalogService } from "@/services";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/shared/EmptyState";

export default function AccountWishlistPage() {
  const ids = useWishlistStore((state) => state.productIds);
  const saved = catalogService.getProducts().filter((p) => ids.includes(p.id));

  if (saved.length === 0) {
    return (
      <EmptyState
        title="No saved items"
        description="Save favorites while browsing the storefront."
        actionLabel="Browse Shop"
        actionHref="/shop"
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {saved.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
