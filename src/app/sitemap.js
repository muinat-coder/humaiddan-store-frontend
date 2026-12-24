import { catalogService } from "@/services";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://humaiddanstore.com";

export default function sitemap() {
  const now = new Date();

  const staticRoutes = [
    { url: `${BASE_URL}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${BASE_URL}/home`, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/contact`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/shipping`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/faq`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/wholesale/apply`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/policies/returns`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE_URL}/policies/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/policies/terms`, changeFrequency: "yearly", priority: 0.3 },
  ].map((entry) => ({ ...entry, lastModified: now }));

  const categoryRoutes = catalogService.getCategories().map((cat) => ({
    url: `${BASE_URL}/categories/${cat.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const collectionRoutes = catalogService.getCollections().map((col) => ({
    url: `${BASE_URL}/collections/${col.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes = catalogService.getProducts().map((product) => ({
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
