import { Suspense } from "react";
import { catalogApi } from "@/services/catalog-api";
import { SearchResultsClient } from "@/features/products/SearchResultsClient";

export const metadata = {
  title: "Search | Humaiddan Stores",
  description:
    "Search brand-new wholesale fashion across all 10 Humaiddan Stores collections.",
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
