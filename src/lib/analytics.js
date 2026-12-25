import { isAnalyticsAllowed } from "@/lib/cookie-consent";

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";

export function canTrackAnalytics() {
  if (typeof window === "undefined" || !GA_MEASUREMENT_ID || !window.gtag) {
    return false;
  }
  return isAnalyticsAllowed();
}

export function trackEvent(name, params = {}) {
  if (!canTrackAnalytics()) return false;
  window.gtag("event", name, params);
  return true;
}

export function trackViewItem(product) {
  if (!product) return false;
  const price = Number(product.wholesalePrice || product.retailPrice || 0);
  return trackEvent("view_item", {
    currency: "NGN",
    value: price,
    items: [
      {
        item_id: product.sku || product.id || product.slug,
        item_name: product.name,
        item_category: product.categoryName || "",
        price,
      },
    ],
  });
}

export function trackAddToCart(product, quantity = 1, unitPrice = 0) {
  if (!product) return false;
  const price = Number(unitPrice || product.wholesalePrice || product.retailPrice || 0);
  return trackEvent("add_to_cart", {
    currency: "NGN",
    value: price * Number(quantity || 1),
    items: [
      {
        item_id: product.sku || product.id || product.slug,
        item_name: product.name,
        item_category: product.categoryName || "",
        price,
        quantity: Number(quantity || 1),
      },
    ],
  });
}

export function trackBeginCheckout(items = [], total = 0) {
  return trackEvent("begin_checkout", {
    currency: "NGN",
    value: Number(total || 0),
    items: items.map((item) => ({
      item_id: item.sku || item.productId || item.slug,
      item_name: item.name,
      quantity: Number(item.quantity || 1),
    })),
  });
}

export function trackPurchase(orderRef, total = 0, items = []) {
  return trackEvent("purchase", {
    transaction_id: orderRef,
    currency: "NGN",
    value: Number(total || 0),
    items: items.map((item) => ({
      item_id: item.sku || item.productId || item.slug,
      item_name: item.name,
      quantity: Number(item.quantity || 1),
      price: Number(item.unitPrice || 0),
    })),
  });
}
