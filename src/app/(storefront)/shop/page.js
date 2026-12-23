import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = { title: "Shop All | Humaiddan Stores" };

export default function ShopPage() {
  return (
    <CatalogBrowser
      title="ALL PRODUCTS."
      description="Explore kids' wear, women's wear, men's wear, shoes, bags, and accessories."
      products={catalogService.getProducts()}
      categories={catalogService.getCategories()}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Shop" }]}
    />
  );
}
