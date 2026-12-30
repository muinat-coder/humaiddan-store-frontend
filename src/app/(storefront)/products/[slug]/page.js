import { notFound } from "next/navigation";
import { catalogApi } from "@/services/catalog-api";
import { stripHtmlToText } from "@/lib/rich-text";
import { resolveStockStatus, shouldHideProductPrice } from "@/services";
import { ProductDetailView } from "@/features/products/ProductDetailView";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com"
).replace(/\/$/, "");

export async function generateStaticParams() {
  const products = await catalogApi.getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getProductDetail(slug);
  if (!detail?.product) return { title: "Product Not Found | Humaiddan Stores" };
  const { product } = detail;

  const plainDesc = stripHtmlToText(product.description).replace(/\s+/g, " ").trim();
  const rawDesc =
    plainDesc ||
    `Buy brand-new wholesale ${product.name} in Lagos from Humaiddan Stores with fast nationwide delivery.`;
  const metaDesc =
    rawDesc.length <= 152
      ? rawDesc
      : `${rawDesc.slice(0, 151).replace(/\s+\S*$/, "")}…`;
  const longTitle = `${product.name} Wholesale | Humaiddan Stores`;
  const pageTitle =
    longTitle.length <= 60
      ? longTitle
      : `${product.name} | Humaiddan Stores`.slice(0, 60);

  return {
    title: pageTitle,
    description: metaDesc,
    keywords: [
      `${product.name} wholesale`,
      `${product.name} wholesale Nigeria`,
      `${product.name} Lagos`,
      ...(product.categoryName
        ? [`${product.categoryName} wholesale Nigeria`]
        : []),
      "Humaiddan Stores",
      "wholesale fashion Lagos",
    ],
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      title: pageTitle,
      description: metaDesc,
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

function getSchemaAvailability(stockStatus = "") {
  const s = String(stockStatus).toLowerCase();
  if (s === "out of stock") return "https://schema.org/OutOfStock";
  if (s === "coming soon") return "https://schema.org/PreOrder";
  return "https://schema.org/InStock";
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getProductDetail(slug);
  if (!detail?.product) notFound();

  const { product, related, reviews = [] } = detail;
  const productUrl = `${SITE_URL}/products/${product.slug}`;
  const images = (Array.isArray(product.images) ? product.images : [])
    .filter(Boolean)
    .map((img) => (img.startsWith("http") ? img : `${SITE_URL}${img}`));

  const ratedReviews = reviews.filter((r) => Number(r?.rating) > 0);
  const aggregateRating =
    ratedReviews.length > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(
            (
              ratedReviews.reduce((sum, r) => sum + Number(r.rating), 0) /
              ratedReviews.length
            ).toFixed(1)
          ),
          reviewCount: ratedReviews.length,
        }
      : undefined;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      stripHtmlToText(product.description) ||
      `Brand-new wholesale ${product.name} from Humaiddan Stores Lagos.`,
    ...(images.length > 0 ? { image: images } : {}),
    ...(product.sku ? { sku: product.sku } : {}),
    brand: {
      "@type": "Brand",
      name: "Humaiddan Stores",
    },
    ...(Number(product.retailPrice) > 0 && !shouldHideProductPrice(product)
      ? {
          offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: "NGN",
            price: Number(product.retailPrice),
            availability: getSchemaAvailability(resolveStockStatus(product)),
            itemCondition: "https://schema.org/NewCondition",
            seller: {
              "@type": "Organization",
              name: "Humaiddan Stores",
            },
          },
        }
      : {}),
    ...(aggregateRating ? { aggregateRating } : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Shop",
        item: `${SITE_URL}/shop`,
      },
      ...(product.categorySlug && product.categoryName
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.categoryName,
              item: `${SITE_URL}/categories/${product.categorySlug}`,
            },
            {
              "@type": "ListItem",
              position: 4,
              name: product.name,
              item: productUrl,
            },
          ]
        : [
            {
              "@type": "ListItem",
              position: 3,
              name: product.name,
              item: productUrl,
            },
          ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      <ProductDetailView
        product={product}
        related={related}
        productReviews={reviews}
      />
    </>
  );
}
