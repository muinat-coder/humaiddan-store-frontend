import { products } from "@/mocks/products";
import { categories } from "@/mocks/categories";
import { collections } from "@/mocks/collections";
import { reviews } from "@/mocks/reviews";
import { shippingZones } from "@/mocks/shipping";
import { promotions } from "@/mocks/promotions";

export const DEFAULT_BUNDLE_SIZE = 10;

export function getBundleSize(product) {
  return Math.max(1, Number(product?.bundleSize) || DEFAULT_BUNDLE_SIZE);
}

/**
 * Stage 1 Mock Service Layer.
 * Swap these implementations for REST calls in Stage 2 without redesigning UI components.
 */
export const catalogService = {
  getProducts: () => products,
  getProductBySlug: (slug) => products.find((p) => p.slug === slug) || null,
  getProductsByCategory: (slug) =>
    products.filter((p) => p.categorySlug === slug),
  getProductsByCollection: (slug) =>
    products.filter((p) => p.collections?.includes(slug)),
  getCategories: () => categories,
  getCategoryBySlug: (slug) => categories.find((c) => c.slug === slug) || null,
  getCollections: () => collections,
  getCollectionBySlug: (slug) =>
    collections.find((c) => c.slug === slug) || null,
  getReviewsForProduct: (productId) =>
    reviews.filter((r) => r.productId === productId && r.status === "Published"),
  getPublishedReviews: () =>
    reviews.filter((r) => r.status === "Published"),
  getShippingZones: () => shippingZones,
  validateCoupon: (code, subtotal = 0) => {
    const normalized = String(code || "").toUpperCase().trim();
    const match = promotions.find(
      (p) => p.code === normalized && p.status === "Active"
    );
    if (!match) return { valid: false, message: "Code not found or inactive." };
    if (subtotal < match.minSpend) {
      return {
        valid: false,
        message: `Minimum spend of ₦${match.minSpend.toLocaleString("en-NG")} required.`,
      };
    }
    const discount =
      match.type === "Percentage"
        ? Math.round((subtotal * match.value) / 100)
        : match.type === "Fixed"
          ? match.value
          : 0;
    return { valid: true, promo: match, discount };
  },
};

export const DEFAULT_STANDARD_MOQ = 10;
export const DEFAULT_DISTRIBUTOR_MOQ = 50;
export const DEFAULT_PREMIUM_DISTRIBUTOR_MOQ = 100;

export function getStandardMinQty(product) {
  const raw = Number(product?.moq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return DEFAULT_STANDARD_MOQ;
}

export function getDistributorMinQty(product) {
  const raw = Number(product?.distributorMoq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return DEFAULT_DISTRIBUTOR_MOQ;
}

export function getPremiumDistributorMinQty(product) {
  const raw = Number(product?.premiumDistributorMoq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return DEFAULT_PREMIUM_DISTRIBUTOR_MOQ;
}

export function getMinOrderQtyForRole(product, role = "guest") {
  if (role === "premium_wholesale") return getPremiumDistributorMinQty(product);
  if (role === "wholesale") return getDistributorMinQty(product);
  return getStandardMinQty(product);
}

export function getEffectiveWholesalePrice(product) {
  const raw = Number(product?.wholesalePrice);
  return Number.isFinite(raw) && raw > 0 ? raw : null;
}

export function getEffectivePremiumWholesalePrice(product) {
  const raw = Number(product?.premiumWholesalePrice);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return getEffectiveWholesalePrice(product);
}

/**
 * Returns the base price per bundle for standard buyers.
 * Distributor and premium distributor prices only apply for those roles
 * (or when explicitly overridden by an admin in the quick order form).
 */
export function getTierUnitPrice(product) {
  if (!product) return 0;
  return Number(product.retailPrice) || 0;
}

/**
 * Strict role-based pricing (fallback chain):
 * - premium_wholesale: premiumWholesalePrice -> wholesalePrice -> retailPrice
 * - wholesale: wholesalePrice -> retailPrice
 * - standard/guest/applicant: ALWAYS retailPrice (bundle base price)
 */
export function getUnitPriceForRole(product, role) {
  if (!product) return 0;
  const basePrice = Number(product.retailPrice) || 0;
  if (role === "premium_wholesale") {
    return getEffectivePremiumWholesalePrice(product) ?? basePrice;
  }
  if (role === "wholesale") {
    return getEffectiveWholesalePrice(product) ?? basePrice;
  }
  return basePrice;
}
