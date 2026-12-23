import { products } from "@/mocks/products";
import { categories } from "@/mocks/categories";
import { collections } from "@/mocks/collections";
import { reviews } from "@/mocks/reviews";
import { shippingZones } from "@/mocks/shipping";
import { promotions } from "@/mocks/promotions";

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

export function getTierUnitPrice(product, quantity = 1) {
  if (!product) return 0;
  const qty = Number(quantity) || 1;
  const tiers = product.tiers;
  if (Array.isArray(tiers) && tiers.length > 0) {
    const sorted = [...tiers].sort((a, b) => (b.minQty || 0) - (a.minQty || 0));
    const match = sorted.find(
      (tier) => qty >= tier.minQty && (!tier.maxQty || qty <= tier.maxQty),
    );
    if (match) return match.price;
  }
  if (product.moq && qty >= product.moq && product.wholesalePrice) {
    return product.wholesalePrice;
  }
  return product.retailPrice;
}

export function getUnitPriceForRole(product, role) {
  if (!product) return 0;
  const qty = Number(product.quantity) || 1;
  if (role === "premium_wholesale") {
    const tierPrice = getTierUnitPrice(product, Math.max(qty, product.moq || 1));
    return Math.round(Math.min(product.wholesalePrice, tierPrice) * 0.92);
  }
  if (role === "wholesale") {
    const tierPrice = getTierUnitPrice(product, Math.max(qty, product.moq || 1));
    return Math.min(product.wholesalePrice, tierPrice);
  }
  return getTierUnitPrice(product, qty);
}
