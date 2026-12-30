import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogApi } from "@/services/catalog-api";
import { STORE_INFO } from "@/lib/constants";
import { CatalogBrowser } from "@/features/products/CatalogBrowser";

function fitText(text, maxLen) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export async function generateStaticParams() {
  const categories = await catalogApi.getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getCategoryDetail(slug);
  if (!detail?.category) return { title: "Category Not Found | Humaiddan Stores" };
  const { category } = detail;

  const baseTitle = `${category.name} Wholesale | Humaiddan Stores`;
  const title =
    baseTitle.length <= 60 ? baseTitle : fitText(`${category.name} | Humaiddan Stores`, 60);
  const rawDesc =
    `${category.description || ""} Buy brand-new ${category.name} in bulk from our Lagos shop with nationwide delivery.`.trim();
  const description = fitText(rawDesc, 152);

  return {
    title,
    description,
    keywords: [
      `${category.name} wholesale Nigeria`,
      `${category.name} wholesale Lagos`,
      `bulk ${category.name} Lagos`,
      "Humaiddan Stores",
      "wholesale fashion Nigeria",
    ],
    alternates: {
      canonical: `/categories/${category.slug}`,
    },
    openGraph: {
      title,
      description,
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

  const { category, products } = detail;

  return (
    <>
      <CatalogBrowser
        eyebrow="Category"
        title={`${category.name.toUpperCase()}.`}
        description={category.description}
        heroImage={category.image}
        products={products}
        categories={categories}
        initialCategory={slug}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: category.name },
        ]}
      />
      <section className="border-t border-gray-200 bg-[#FAF9F7] py-10 sm:py-12">
        <div className="site-container max-w-4xl">
          <h2 className="font-display text-lg font-bold text-[#0D1A3D] sm:text-xl">
            Wholesale {category.name} in Lagos, Nigeria
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
            Buy brand-new {category.name.toLowerCase()} in bulk from Humaiddan Stores. We do not sell thrift or okrika. Every listing shows clear pack totals and per-piece pricing so you can plan your profit before you pay.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Visit our shop at{" "}
            <a
              href={STORE_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-2"
            >
              89 Ekoro Road, Abule Egba, Lagos
            </a>{" "}
            for free pickup Monday to Friday, 9 AM to 6 PM. We also send orders with Lagos dispatch riders and Tuesday and Friday park delivery to all 36 states.{" "}
            <Link href="/shipping" className="font-semibold text-[#0D1A3D] underline underline-offset-2">
              See shipping rates
            </Link>{" "}
            or{" "}
            <Link href="/faq" className="font-semibold text-[#0D1A3D] underline underline-offset-2">
              read our FAQ
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
