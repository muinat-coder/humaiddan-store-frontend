import { notFound } from "next/navigation";
import { catalogApi } from "@/services/catalog-api";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export async function generateStaticParams() {
  const categories = await catalogApi.getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getCategoryDetail(slug);
  if (!detail?.category) return { title: "Category Not Found | Humaiddan Stores" };
  const { category } = detail;

  return {
    title: `${category.name} Wholesale | Humaiddan Stores`,
    description: category.description,
    alternates: {
      canonical: `/categories/${category.slug}`,
    },
    openGraph: {
      title: `${category.name} | Humaiddan Stores`,
      description: category.description,
      images: category.image ? [category.image] : undefined,
    },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const [detail, categories] = await Promise.all([
    catalogApi.getCategoryDetail(slug),
    catalogApi.getCategories(),
  ]);
  if (!detail?.category) notFound();

  return (
    <CatalogBrowser
      eyebrow="Category"
      title={`${detail.category.name.toUpperCase()}.`}
      description={detail.category.description}
      heroImage={detail.category.image}
      products={detail.products}
      categories={categories}
      initialCategory={slug}
      breadcrumbs={[
        { label: "Home", href: "/home" },
        { label: "Shop", href: "/shop" },
        { label: detail.category.name },
      ]}
    />
  );
}
