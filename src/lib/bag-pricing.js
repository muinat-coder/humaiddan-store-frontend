import { catalogService, getEffectivePricing, getUnitMeta } from "@/services";
import { isApiConfigured } from "@/lib/api-client";

/**
 * Sums requested quantities across cart lines sharing the same productId/slug,
 * matching backend `evaluateCheckoutLines` (`totalRequestedForProduct`).
 */
export function getProductQtyTotalsMap(items = []) {
  const totals = new Map();
  for (const item of items) {
    const key = String(item?.productId || item?.slug || "").trim();
    if (!key) continue;
    totals.set(key, (totals.get(key) || 0) + Math.max(0, Number(item?.quantity) || 0));
  }
  return totals;
}

export function getLinePricing(item, items = [], role = "guest", totalsMap = null) {
  const map = totalsMap || getProductQtyTotalsMap(items);
  const key = String(item?.productId || item?.slug || "").trim();
  const qty = Math.max(1, Number(item?.quantity) || 1);
  const totalProductQty = key && map.has(key) ? Math.max(qty, map.get(key)) : qty;
  const pricing = getEffectivePricing(item, totalProductQty, role);
  return {
    ...pricing,
    lineTotal: pricing.unitPrice * qty,
    baseLineTotal: pricing.baseUnitPrice * qty,
    lineSavings: pricing.savingsPerUnit * qty,
    totalProductQty,
  };
}

export function getBagTotals(items = [], role = "guest", discountCode = "", appliedPromo = null) {
  const totalsMap = getProductQtyTotalsMap(items);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPieces = items.reduce((sum, item) => {
    const meta = getUnitMeta(item);
    if (meta.type === "bale") return sum;
    return sum + item.quantity * meta.bundleSize;
  }, 0);
  let subtotal = 0;
  let baseSubtotal = 0;
  let volumeDiscountTotal = 0;
  for (const item of items) {
    const pricing = getLinePricing(item, items, role, totalsMap);
    subtotal += pricing.lineTotal;
    baseSubtotal += pricing.baseLineTotal;
    volumeDiscountTotal += pricing.lineSavings;
  }

  let couponCheck = { valid: false, discount: 0 };
  if (discountCode) {
    if (isApiConfigured()) {
      const normalized = String(discountCode).toUpperCase().trim();
      if (appliedPromo?.code === normalized && appliedPromo?.valid !== false) {
        couponCheck = {
          valid: true,
          code: appliedPromo.code,
          title: appliedPromo.title || "",
          discount: Math.min(subtotal, Math.max(0, Number(appliedPromo.discount) || 0)),
        };
      }
    } else {
      couponCheck = catalogService.validateCoupon(discountCode, subtotal);
    }
  }

  const discount = couponCheck.valid ? couponCheck.discount || 0 : 0;
  const total = Math.max(0, subtotal - discount);

  return {
    itemCount,
    totalPieces,
    subtotal,
    baseSubtotal,
    volumeDiscountTotal,
    discount,
    couponCheck,
    shippingFee: null,
    deliveryLabel: "Confirmed before dispatch",
    total,
  };
}
