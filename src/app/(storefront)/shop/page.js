import { catalogApi } from "@/services/catalog-api";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = {
  title: "Shop All | Humaiddan Stores",
  description:
    "Browse brand-new wholesale fashion across our categories, ready to ship from Lagos across Nigeria.",
  alternates: {
    canonical: "/shop",
  },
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
      heroImage="/images/hero-campaign.webp"
      products={products}
      categories={categories}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Shop" }]}
    />
  );
}
