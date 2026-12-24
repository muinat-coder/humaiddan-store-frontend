import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

export function generateStaticParams() {
  return catalogService.getCategories().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = catalogService.getCategoryBySlug(slug);
  if (!category) return { title: "Category Not Found | Humaiddan Stores" };

  return {
    title: `${category.name} Wholesale Bundles | Humaiddan Stores`,
    description: category.description,
    openGraph: {
      title: `${category.name} | Humaiddan Stores`,
      description: category.description,
      images: category.image ? [category.image] : undefined,
    },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const category = catalogService.getCategoryBySlug(slug);
  if (!category) notFound();

  const items = catalogService.getProductsByCategory(slug);

  return (
    <CatalogBrowser
      eyebrow="Category"
      title={`${category.name.toUpperCase()}.`}
      description={category.description}
      heroImage={category.image}
      products={items}
      categories={catalogService.getCategories()}
      initialCategory={slug}
      breadcrumbs={[
        { label: "Home", href: "/home" },
        { label: "Shop", href: "/shop" },
        { label: category.name },
      ]}
    />
  );
}
