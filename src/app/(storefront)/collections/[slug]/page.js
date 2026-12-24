import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export function generateStaticParams() {
  return catalogService.getCollections().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const collection = catalogService.getCollectionBySlug(slug);
  if (!collection) return { title: "Collection Not Found | Humaiddan Stores" };

  return {
    title: `${collection.name} | Humaiddan Stores`,
    description: collection.tagline,
    openGraph: {
      title: `${collection.name} | Humaiddan Stores`,
      description: collection.tagline,
      images: collection.image ? [collection.image] : undefined,
    },
  };
}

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
