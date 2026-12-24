import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = {
  title: "Shop All | Humaiddan Stores",
  description:
    "Browse brand-new wholesale fashion bundles across all 10 collections, ready to ship from Lagos across Nigeria.",
};

export default function ShopPage() {
  return (
    <CatalogBrowser
      title="ALL COLLECTIONS."
      description="Browse brand-new wholesale bundles across denim, dresses, vintage shirts, round necks, kidswear, bags, and shoes."
      heroImage="/images/hero-campaign.jpg"
      products={catalogService.getProducts()}
      categories={catalogService.getCategories()}
      breadcrumbs={[{ label: "Home", href: "/home" }, { label: "Shop" }]}
    />
  );
}
