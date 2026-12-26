import { catalogApi } from "@/services/catalog-api";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com";

export default async function sitemap() {
  const now = new Date();
  const [categories, collections, products] = await Promise.all([
    catalogApi.getCategories(),
    catalogApi.getCollections(),
    catalogApi.getProducts(),
  ]);

  // TODO(launch-switch): Once / replaces ComingSoonPage, remove the /home entry
  // and configure a 308 redirect from /home -> / so all ranking power consolidates on /.
  const staticRoutes = [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE_URL}/home`, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/shipping`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/faq`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/distributors`, changeFrequency: "weekly", priority: 0.75 },
    { url: `${BASE_URL}/distributor/apply`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/policies/returns`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE_URL}/policies/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/policies/terms`, changeFrequency: "yearly", priority: 0.3 },
  ].map((entry) => ({ ...entry, lastModified: now }));

  const categoryRoutes = categories.map((cat) => ({
    url: `${BASE_URL}/categories/${cat.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const collectionRoutes = collections.map((col) => ({
    url: `${BASE_URL}/collections/${col.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes = products.map((product) => ({
    url: `${BASE_URL}/products/${product.slug}`,
    lastModified: now,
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
