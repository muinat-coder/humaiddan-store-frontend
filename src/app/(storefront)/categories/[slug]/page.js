import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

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
