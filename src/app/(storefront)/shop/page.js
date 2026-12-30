import { catalogApi } from "@/services/catalog-api";
import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export const metadata = {
  title:
    "Shop Wholesale Fashion | Humaiddan Stores Lagos, Nigeria",
  description:
    "Browse brand-new wholesale clothing in Lagos: dresses, jeans, shirts, kidswear, PatPat bales, ladies polo, night wears, bags and shoes nationwide.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/shop",
  },
  openGraph: {
    title:
      "Shop Wholesale Fashion | Humaiddan Stores Lagos, Nigeria",
    description:
      "Full wholesale fashion catalog in Abule Egba, Lagos including PatPat bales, ladies polo shirts, night wears, dresses, denim, bags, and shoes.",
    url: "/shop",
    type: "website",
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
      description="Browse brand-new wholesale PatPat bales, ladies polo shirts, night wears, denim, dresses, vintage shirts, round necks, bags, and shoes."
      heroImage="/images/hero-campaign.webp"
      products={products}
      categories={categories}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
    />
  );
}
