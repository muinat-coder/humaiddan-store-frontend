import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = { title: "Search | Humaiddan Stores" };

export default async function SearchPage({ searchParams }) {
  const resolved = await searchParams;
  const q = resolved?.q || "";

  return (
    <CatalogBrowser
      eyebrow="Search Results"
      title={q ? `RESULTS FOR "${q.toUpperCase()}".` : "SEARCH CATALOGUE."}
      description="Filter matching bundles by category, price, and availability."
      products={catalogService.getProducts()}
      categories={catalogService.getCategories()}
      initialQuery={q}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Search" }]}
    />
  );
}
