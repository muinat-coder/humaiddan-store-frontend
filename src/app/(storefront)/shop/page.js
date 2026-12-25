import { catalogApi } from "@/services/catalog-api";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = {
  title: "Shop All | Humaiddan Stores",
  description:
    "Browse brand-new wholesale fashion across all 10 collections, ready to ship from Lagos across Nigeria.",
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    catalogApi.getProducts(),
    catalogApi.getCategories(),
  ]);

  return (
    <CatalogBrowser
      title="ALL COLLECTIONS."
      description="Browse brand-new wholesale products across denim, dresses, vintage shirts, round necks, kidswear, bags, and shoes."
      heroImage="/images/hero-campaign.jpg"
      products={products}
      categories={categories}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Shop" }]}
    />
  );
}
