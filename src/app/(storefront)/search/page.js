import { Suspense } from "react";
import { catalogApi } from "@/services/catalog-api";
import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";
import { SearchResultsClient } from "@/features/products/SearchResultsClient";

export const metadata = {
  title: "Search Wholesale Fashion | Humaiddan Stores Lagos",
  description:
    "Search brand-new wholesale clothing in Lagos including dresses, jeans, kidswear, PatPat bales, ladies polo, night wears, bags and shoes.",
  keywords: CORE_SEO_KEYWORDS,
  robots: { index: false, follow: true },
};

export default async function SearchPage() {
  const [products, categories] = await Promise.all([
    catalogApi.getProducts(),
    catalogApi.getCategories(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="site-container py-20 text-center text-sm text-gray-500">
          Loading catalogue…
        </div>
      }
    >
      <SearchResultsClient products={products} categories={categories} />
    </Suspense>
  );
}
