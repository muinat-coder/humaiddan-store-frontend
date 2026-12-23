import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = { title: "Search | Humaiddan Stores" };

export default async function SearchPage({ searchParams }) {
  const resolved = await searchParams;
  const q = resolved?.q || "";

  return (
    <CatalogBrowser
      title={q ? `RESULTS FOR "${q.toUpperCase()}".` : "SEARCH CATALOGUE."}
      description="Filter matching products by category, size, price, and availability."
      products={catalogService.getProducts()}
      categories={catalogService.getCategories()}
      initialQuery={q}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Search" }]}
    />
  );
}
