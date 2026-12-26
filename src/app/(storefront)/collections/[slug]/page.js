import { notFound } from "next/navigation";
import { catalogApi } from "@/services/catalog-api";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export async function generateStaticParams() {
  const collections = await catalogApi.getCollections();
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getCollectionDetail(slug);
  if (!detail?.collection) return { title: "Collection Not Found | Humaiddan Stores" };
  const { collection } = detail;

  return {
    title: `${collection.name} | Humaiddan Stores`,
    description: collection.tagline,
    alternates: {
      canonical: `/collections/${collection.slug}`,
    },
    openGraph: {
      title: `${collection.name} | Humaiddan Stores`,
      description: collection.tagline,
      images: collection.image ? [collection.image] : undefined,
    },
  };
}

export default async function CollectionPage({ params }) {
  const { slug } = await params;
  const [detail, categories] = await Promise.all([
    catalogApi.getCollectionDetail(slug),
    catalogApi.getCategories(),
  ]);
  if (!detail?.collection) notFound();

  return (
    <CatalogBrowser
      eyebrow="Category"
      title={`${detail.collection.name.toUpperCase()}.`}
      description={detail.collection.tagline}
      heroImage={detail.collection.image}
      products={detail.products}
      categories={categories}
      breadcrumbs={[
        { label: "Home", href: "/home" },
        { label: "Categories", href: "/shop" },
        { label: detail.collection.name },
      ]}
    />
  );
}
