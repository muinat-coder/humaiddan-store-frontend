import { Suspense } from "react";
import { catalogService } from "@/services";
import { SearchResultsClient } from "@/features/products/SearchResultsClient";

export const metadata = {
  title: "Search | Humaiddan Stores",
  description:
    "Search brand-new wholesale fashion bundles across all 10 Humaiddan Stores collections.",
};

export default function SearchPage() {
  const products = catalogService.getProducts();
  const categories = catalogService.getCategories();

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
