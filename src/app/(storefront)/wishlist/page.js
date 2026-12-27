"use client";

import { useEffect, useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { catalogService } from "@/services";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { ProductCard } from "@/components/storefront/ProductCard";

export default function WishlistPage() {
  const role = useSessionStore((state) => state.role);
  const productIds = useWishlistStore((state) => state.productIds);
  const loadingWishlist = useWishlistStore((state) => state.loading);
  const syncWishlist = useWishlistStore((state) => state.syncWishlist);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const isSignedIn = role !== "guest";
  const liveApi = isApiConfigured();

  const [catalogProducts, setCatalogProducts] = useState(() =>
    liveApi ? [] : catalogService.getProducts()
  );
  const [loadingCatalog, setLoadingCatalog] = useState(liveApi);

  useEffect(() => {
    if (isSignedIn) {
      void syncWishlist();
    }
  }, [isSignedIn, syncWishlist]);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    setLoadingCatalog(true);
    adminApi
      .getProducts()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setCatalogProducts(rows.length ? rows : catalogService.getProducts());
      })
      .catch(() => {
        if (active) setCatalogProducts(catalogService.getProducts());
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [liveApi]);

  const saved = catalogProducts.filter(
    (p) => productIds.includes(p.id) || (p._id && productIds.includes(String(p._id)))
  );

  function handleClearWishlist() {
    clearWishlist();
    toast.success("Wishlist cleared");
  }

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow="Wishlist"
        title="SAVED ITEMS."
        description="Keep track of your favorite wholesale products across every device."
        breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Wishlist" }]}
        rightSlot={
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs tabular-nums">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-400" />
            <span>
              {saved.length} {saved.length === 1 ? "item" : "items"} saved
            </span>
          </span>
        }
      />

      <div className="site-container py-10 md:py-16">
        {!isSignedIn ? (
          <div className="rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={Heart}
              title="Sign in to view your wishlist"
              description="Your saved items are synced to your account so you can access them on any device."
              actionLabel="Sign In"
              actionHref="/login?redirect=/wishlist"
            />
          </div>
        ) : loadingCatalog || loadingWishlist ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] animate-pulse rounded-2xl border border-gray-200 bg-white"
              />
            ))}
          </div>
        ) : saved.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={Heart}
              title="No saved items yet"
              description="Tap the heart icon on any product to keep track of styles you love."
              actionLabel="Explore Categories"
              actionHref="/shop"
            />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/80 pb-4">
              <p className="text-sm text-gray-600 tabular-nums">
                Showing{" "}
                <strong className="font-semibold text-[#0D1A3D]">{saved.length}</strong>{" "}
                saved {saved.length === 1 ? "product" : "products"}
              </p>
              <button
                type="button"
                onClick={handleClearWishlist}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Clear wishlist</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {saved.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
