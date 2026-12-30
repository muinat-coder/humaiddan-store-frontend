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
  const collections = await catalogApi.getCollections();
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getCollectionDetail(slug);
  if (!detail?.collection) return { title: "Collection Not Found | Humaiddan Stores" };
  const { collection } = detail;

  const baseTitle = `${collection.name} Wholesale | Humaiddan Stores`;
  const title =
    baseTitle.length <= 60 ? baseTitle : fitText(`${collection.name} | Humaiddan Stores`, 60);
  const description = fitText(
    `${collection.tagline || ""} Brand-new wholesale fashion from Humaiddan Stores Lagos with nationwide delivery.`.trim(),
    152
  );

  return {
    title,
    description,
    keywords: [
      `${collection.name} wholesale Nigeria`,
      `${collection.name} Lagos`,
      "wholesale fashion Nigeria",
      "PatPat wholesale Nigeria",
      "ladies polo wholesale Nigeria",
      "night wears wholesale Nigeria",
      "Humaiddan Stores",
    ],
    alternates: {
      canonical: `/collections/${collection.slug}`,
    },
    openGraph: {
      title,
      description,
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

  const { collection, products } = detail;

  return (
    <>
      <CatalogBrowser
        eyebrow="Collection"
        title={`${collection.name.toUpperCase()}.`}
        description={collection.tagline}
        heroImage={collection.image}
        products={products}
        categories={categories}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: collection.name },
        ]}
      />
      <section className="border-t border-gray-200 bg-[#FAF9F7] py-10 sm:py-12">
        <div className="site-container max-w-4xl">
          <h2 className="font-display text-lg font-bold text-[#0D1A3D] sm:text-xl">
            About the {collection.name} Collection
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
            Every item in our {collection.name.toLowerCase()} collection is 100% brand new. We pick fast-moving styles for boutiques, online vendors, and resellers across Nigeria. Prices are shown per pack and per piece.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Pick up free from our shop at{" "}
            <a
              href={STORE_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-2"
            >
              89 Ekoro Road, Abule Egba, Lagos
            </a>
            , or ask for a Lagos rider or park waybill delivery on Tuesday and Friday.{" "}
            <Link href="/shop" className="font-semibold text-[#0D1A3D] underline underline-offset-2">
              Browse all wholesale stock
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
