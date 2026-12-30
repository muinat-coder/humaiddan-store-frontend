"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { ArrowRight } from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { catalogService } from "@/services";
import { ProductCard } from "@/components/storefront/ProductCard";

export function RecentlyViewedSection() {
  const productSlugs = useRecentlyViewedStore((state) => state.productSlugs);
  const liveApi = isApiConfigured();
  const [hydrated, setHydrated] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState(() =>
    liveApi ? [] : catalogService.getProducts()
  );

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!liveApi || productSlugs.length === 0) return;
    let active = true;
    adminApi
      .getProducts()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setCatalogProducts(rows.length ? rows : catalogService.getProducts());
      })
      .catch(() => {
        if (active) setCatalogProducts(catalogService.getProducts());
      });
    return () => {
      active = false;
    };
  }, [liveApi, productSlugs.length]);

  if (!hydrated || productSlugs.length === 0) return null;

  const viewedProducts = productSlugs
    .map((slug) =>
      catalogProducts.find((item) => String(item.slug || "").toLowerCase() === slug)
    )
    .filter(Boolean)
    .slice(0, 8);

  if (viewedProducts.length === 0) return null;

  return (
    <section
      aria-labelledby="recently-viewed-heading"
      className="bg-white py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,6.5rem)]"
    >
      <div className="site-container">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
          <div>
            <Eyebrow>Your History</Eyebrow>
            <h2
              id="recently-viewed-heading"
              className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500"
            >
              RECENTLY{" "}
              <span className="display-italic text-secondary-500">VIEWED.</span>
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary-500 transition-colors hover:text-accent-800"
          >
            <span>Browse all</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 2xl:gap-7">
          {viewedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
