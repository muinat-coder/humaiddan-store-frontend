import { catalogService } from "@/services";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const FALLBACK_REVALIDATE_SECONDS = 300; // 5 min fallback; instant updates still come from POST /api/revalidate

/**
 * Fetches public catalog data with Next.js tag-based ISR caching.
 * Gracefully falls back to local Stage 1 seed data when NEXT_PUBLIC_API_URL
 * is unset (or unreachable during local builds before MongoDB/Heroku is live).
 */
async function fetchCatalog(path, { tags = ["catalog"], fallback }) {
  if (!API_BASE) {
    return fallback();
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      next: {
        tags,
        revalidate: FALLBACK_REVALIDATE_SECONDS,
      },
      signal: AbortSignal.timeout(8000),
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Catalog API ${path} returned ${response.status}`);
    }

    const json = await response.json();
    return json?.data ?? fallback();
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[catalogApi] Falling back to local data for ${path}:`, error.message);
    }
    return fallback();
  }
}

export const catalogApi = {
  getHomeBundle: () =>
    fetchCatalog("/api/catalog/home", {
      tags: ["catalog", "products", "categories", "reviews"],
      fallback: () => {
        const allProducts = catalogService.getProducts();
        return {
          inStock: allProducts.filter((p) => p.stockStatus === "In Stock").slice(0, 4),
          newArrivals: catalogService.getProductsByCollection("new-arrivals").slice(0, 4),
          bestSellers: catalogService.getProductsByCollection("best-sellers").slice(0, 4),
          comingSoon: allProducts.filter((p) => p.stockStatus === "Coming Soon").slice(0, 4),
          categories: catalogService.getCategories(),
          reviews: catalogService.getPublishedReviews().slice(0, 6),
        };
      },
    }),

  getProducts: () =>
    fetchCatalog("/api/products?limit=100", {
      tags: ["catalog", "products"],
      fallback: () => catalogService.getProducts(),
    }),

  getProductDetail: (slug) =>
    fetchCatalog(`/api/products/${encodeURIComponent(slug)}`, {
      tags: ["catalog", "products", `product:${slug}`],
      fallback: () => {
        const product = catalogService.getProductBySlug(slug);
        if (!product) return null;
        return {
          product,
          related: catalogService
            .getProducts()
            .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
            .slice(0, 4),
          reviews: catalogService.getReviewsForProduct(product.id),
        };
      },
    }),

  getCategories: () =>
    fetchCatalog("/api/categories", {
      tags: ["catalog", "categories"],
      fallback: () => catalogService.getCategories(),
    }),

  getCategoryDetail: (slug) =>
    fetchCatalog(`/api/categories/${encodeURIComponent(slug)}`, {
      tags: ["catalog", "categories", `category:${slug}`],
      fallback: () => {
        const category = catalogService.getCategoryBySlug(slug);
        if (!category) return null;
        return {
          category,
          products: catalogService.getProductsByCategory(slug),
        };
      },
    }),

  getCollections: () =>
    fetchCatalog("/api/collections", {
      tags: ["catalog", "collections"],
      fallback: () => catalogService.getCollections(),
    }),

  getCollectionDetail: (slug) =>
    fetchCatalog(`/api/collections/${encodeURIComponent(slug)}`, {
      tags: ["catalog", "collections", `collection:${slug}`],
      fallback: () => {
        const collection = catalogService.getCollectionBySlug(slug);
        if (!collection) return null;
        return {
          collection,
          products: catalogService.getProductsByCollection(slug),
        };
      },
    }),

  getPublishedReviews: () =>
    fetchCatalog("/api/reviews", {
      tags: ["catalog", "reviews"],
      fallback: () => catalogService.getPublishedReviews(),
    }),

  getShippingZones: () =>
    fetchCatalog("/api/shipping-zones", {
      tags: ["catalog", "shipping"],
      fallback: () => catalogService.getShippingZones(),
    }),
};
