import { catalogApi } from "@/services/catalog-api";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com";
const STATIC_LAST_MODIFIED = new Date("2026-12-30T00:00:00.000Z");

export default async function sitemap() {
  const now = new Date();
  const [categories, collections, products] = await Promise.all([
    catalogApi.getCategories(),
    catalogApi.getCollections(),
    catalogApi.getProducts(),
  ]);

  const staticRoutes = [
    { url: `${BASE_URL}/`, changeFrequency: "daily", priority: 1.0, lastModified: now },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9, lastModified: now },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.7, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/contact`, changeFrequency: "monthly", priority: 0.7, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/connect`, changeFrequency: "monthly", priority: 0.65, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/shipping`, changeFrequency: "monthly", priority: 0.7, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/faq`, changeFrequency: "monthly", priority: 0.6, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/distributors`, changeFrequency: "weekly", priority: 0.75, lastModified: now },
    { url: `${BASE_URL}/distributor/apply`, changeFrequency: "monthly", priority: 0.6, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/policies/returns`, changeFrequency: "yearly", priority: 0.4, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/policies/privacy`, changeFrequency: "yearly", priority: 0.3, lastModified: STATIC_LAST_MODIFIED },
    { url: `${BASE_URL}/policies/terms`, changeFrequency: "yearly", priority: 0.3, lastModified: STATIC_LAST_MODIFIED },
  ];

  const toValidDate = (value) => {
    if (!value) return now;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? now : d;
  };

  const categoryRoutes = categories.map((cat) => ({
    url: `${BASE_URL}/categories/${cat.slug}`,
    lastModified: toValidDate(cat.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const collectionRoutes = collections.map((col) => ({
    url: `${BASE_URL}/collections/${col.slug}`,
    lastModified: toValidDate(col.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes = products.map((product) => ({
    url: `${BASE_URL}/products/${product.slug}`,
    lastModified: toValidDate(product.updatedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...collectionRoutes,
    ...productRoutes,
  ];
}
