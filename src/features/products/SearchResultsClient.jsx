"use client";

import { useSearchParams } from "next/navigation";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export function SearchResultsClient({ products, categories }) {
  const searchParams = useSearchParams();
  const q = searchParams?.get("q") || "";

  return (
    <CatalogBrowser
      eyebrow="Search Results"
      title={q ? `RESULTS FOR "${q.toUpperCase()}".` : "SEARCH CATALOGUE."}
      description="Filter matching products by category, price, and availability."
      products={products}
      categories={categories}
      initialQuery={q}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Search" }]}
    />
  );
}
