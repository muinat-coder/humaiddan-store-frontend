import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export default async function CollectionPage({ params }) {
  const { slug } = await params;
  const collection = catalogService.getCollectionBySlug(slug);
  if (!collection) notFound();

  const items = catalogService.getProductsByCollection(slug);

  return (
    <CatalogBrowser
      eyebrow="Collection"
      title={`${collection.name.toUpperCase()}.`}
      description={collection.tagline}
      heroImage={collection.image}
      products={items}
      categories={catalogService.getCategories()}
      breadcrumbs={[
        { label: "Home", href: "/home" },
        { label: "Collections", href: "/shop" },
        { label: collection.name },
      ]}
    />
  );
}
