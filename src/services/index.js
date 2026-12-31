import { products } from "@/mocks/products";
import { categories } from "@/mocks/categories";
import { collections } from "@/mocks/collections";
import { reviews } from "@/mocks/reviews";
import { shippingZones } from "@/mocks/shipping";
import { promotions } from "@/mocks/promotions";

export const DEFAULT_BUNDLE_SIZE = 10;
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export const UNIT_TYPES = ["piece", "bundle", "bale"];

/**
 * Resolves a product's effective low-stock alert threshold.
 * Explicit numbers >= 0 (including 0) override the global predefined default (5).
 * Missing, null, undefined, empty string, or invalid values fall back to 5.
 */
export function getLowStockThreshold(product) {
  const raw = product?.lowStockThreshold;
  if (raw === null || raw === undefined) return DEFAULT_LOW_STOCK_THRESHOLD;
  if (typeof raw === "string" && raw.trim() === "") return DEFAULT_LOW_STOCK_THRESHOLD;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return DEFAULT_LOW_STOCK_THRESHOLD;
  return Math.floor(num);
}

/**
 * Single source of truth for effective product stock status.
 * Preserves "Coming Soon"; otherwise derives from totalStock vs effective lowStockThreshold.
 */
export function resolveStockStatus(product, overrideStock) {
  if (!product) return "In Stock";
  if (product.stockStatus === "Coming Soon") return "Coming Soon";
  const rawStock = overrideStock !== undefined ? overrideStock : product.totalStock ?? product.onHand;
  if (rawStock === null || rawStock === undefined || (typeof rawStock === "string" && rawStock.trim() === "")) {
    return product.stockStatus || "In Stock";
  }
  const stock = Number(rawStock);
  if (!Number.isFinite(stock)) return product.stockStatus || "In Stock";
  if (stock <= 0) return "Out of Stock";
  const threshold = getLowStockThreshold(product);
  if (stock <= threshold) return "Low Stock";
  return "In Stock";
}

export function shouldHideProductPrice(product) {
  if (!product) return false;
  if (product.stockStatus !== "Coming Soon") return false;
  const price = Number(product.retailPrice) || 0;
  return price <= 0 || Boolean(product.hidePriceWhenComingSoon);
}

export function getUnitType(product) {
  const raw = String(product?.unitType || "bundle").toLowerCase().trim();
  return UNIT_TYPES.includes(raw) ? raw : "bundle";
}

export function getBundleSize(product) {
  const unitType = getUnitType(product);
  if (unitType === "piece" || unitType === "bale") {
    return 1;
  }
  return Math.max(1, Number(product?.bundleSize) || DEFAULT_BUNDLE_SIZE);
}

/**
 * Single source of truth for displaying product selling units (`piece` | `bundle` | `bale`).
 * Legacy products and orders without `unitType` safely default to `"bundle"`.
 */
export function getUnitMeta(product) {
  const type = getUnitType(product);
  const baleSizeLabel = String(product?.baleSizeLabel || "").trim();
  const bundleSize = getBundleSize(product);

  if (type === "piece") {
    return {
      type: "piece",
      label: "Piece",
      plural: "Pieces",
      labelLower: "piece",
      pluralLower: "pieces",
      shortLabel: "pc",
      shortPlural: "pcs",
      bundleSize: 1,
      baleSizeLabel: "",
      showUnitCue: false,
      showPerPiece: false,
      pieceDetail: "",
      formatQty(qty) {
        const n = Math.max(0, Number(qty) || 0);
        return `${n} ${n === 1 ? "pc" : "pcs"}`;
      },
      formatLineMeta(qty) {
        const n = Math.max(0, Number(qty) || 0);
        return `${n} ${n === 1 ? "piece" : "pieces"}`;
      },
    };
  }

  if (type === "bale") {
    const label = baleSizeLabel || "Bulk pack";
    return {
      type: "bale",
      label: "Bale",
      plural: "Bales",
      labelLower: "bale",
      pluralLower: "bales",
      shortLabel: "bale",
      shortPlural: "bales",
      bundleSize: 1,
      baleSizeLabel,
      showUnitCue: true,
      showPerPiece: false,
      pieceDetail: baleSizeLabel || "Bulk bale",
      cardDetail: label,
      formatQty(qty) {
        const n = Math.max(0, Number(qty) || 0);
        const unit = n === 1 ? "bale" : "bales";
        return baleSizeLabel ? `${n} ${unit} (${baleSizeLabel} each)` : `${n} ${unit}`;
      },
      formatLineMeta(qty) {
        const n = Math.max(0, Number(qty) || 0);
        return `${n} ${n === 1 ? "bale" : "bales"}`;
      },
    };
  }

  return {
    type: "bundle",
    label: "Bundle",
    plural: "Bundles",
    labelLower: "bundle",
    pluralLower: "bundles",
    shortLabel: "bundle",
    shortPlural: "bundles",
    bundleSize,
    baleSizeLabel: "",
    showUnitCue: true,
    showPerPiece: bundleSize > 1,
    pieceDetail: `${bundleSize} ${bundleSize === 1 ? "pc" : "pcs"}`,
    formatQty(qty) {
      const n = Math.max(0, Number(qty) || 0);
      return `${n} ${n === 1 ? "bundle" : "bundles"} (${n * bundleSize} pcs)`;
    },
    formatLineMeta(qty) {
      const n = Math.max(0, Number(qty) || 0);
      return `${n} ${n === 1 ? "bundle" : "bundles"} · ${n * bundleSize} pcs`;
    },
  };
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

export const DEFAULT_MOQ_BY_UNIT = {
  piece: { standard: 1, distributor: 10, premium: 100 },
  bundle: { standard: 1, distributor: 10, premium: 100 },
  bale: { standard: 1, distributor: 3, premium: 5 },
};

export const DEFAULT_STANDARD_MOQ = 1;
export const DEFAULT_DISTRIBUTOR_MOQ = DEFAULT_MOQ_BY_UNIT.bundle.distributor;
export const DEFAULT_PREMIUM_DISTRIBUTOR_MOQ = DEFAULT_MOQ_BY_UNIT.bundle.premium;

export function getDefaultMoqForUnit(unitType = "bundle", tier = "standard") {
  const unit = getUnitType({ unitType });
  return DEFAULT_MOQ_BY_UNIT[unit][tier] ?? 1;
}

export function getStandardMinQty(product) {
  const raw = Number(product?.moq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return getDefaultMoqForUnit(getUnitType(product), "standard");
}

export function getDistributorMinQty(product) {
  const raw = Number(product?.distributorMoq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return getDefaultMoqForUnit(getUnitType(product), "distributor");
}

export function getPremiumDistributorMinQty(product) {
  const raw = Number(product?.premiumDistributorMoq);
  if (Number.isFinite(raw) && raw >= 1) {
    return Math.floor(raw);
  }
  return getDefaultMoqForUnit(getUnitType(product), "premium");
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
 * Computes effective unit pricing + quantity-unlocked volume discount snapshot.
 * Mirrors backend `pricing.helper.js:getEffectivePricing` identically.
 */
export function getEffectivePricing(product, quantity = 1, role = "guest") {
  if (!product) {
    return {
      unitPrice: 0,
      baseUnitPrice: 0,
      unlockedTier: "none",
      savingsPerUnit: 0,
      savingsPct: 0,
      totalSavings: 0,
      discountLabel: "",
      nextTier: null,
      isCloseToNextTier: false,
    };
  }

  const normalizedRole = String(role || "guest").toLowerCase();
  const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const retailPrice = Number(product.retailPrice) || 0;
  const distPrice = getEffectiveWholesalePrice(product);
  const premPrice = getEffectivePremiumWholesalePrice(product);
  const distMoq = getDistributorMinQty(product);
  const premMoq = getPremiumDistributorMinQty(product);

  const rawStock = product.totalStock ?? product.onHand;
  const hasTrackedStock =
    rawStock !== null &&
    rawStock !== undefined &&
    !(typeof rawStock === "string" && rawStock.trim() === "") &&
    Number.isFinite(Number(rawStock));
  const trackedStock = hasTrackedStock
    ? Math.max(0, Math.floor(Number(rawStock)))
    : null;
  const status = resolveStockStatus(product);
  const isUnavailable =
    status === "Coming Soon" ||
    status === "Out of Stock" ||
    (trackedStock !== null && trackedStock <= 0);

  const isPremiumRole = normalizedRole === "premium_wholesale";
  const isDistributorRole = normalizedRole === "wholesale";
  const baseUnitPrice = isPremiumRole
    ? (premPrice ?? retailPrice)
    : isDistributorRole
      ? (distPrice ?? retailPrice)
      : retailPrice;

  const candidateTiers = [];
  if (!isPremiumRole && !isDistributorRole) {
    if (distPrice !== null && distPrice > 0 && distPrice < retailPrice && distMoq >= 1) {
      candidateTiers.push({ tier: "bulk", targetQty: distMoq, price: distPrice });
    }
    const compareForPrem =
      distPrice !== null && distPrice > 0 && distPrice < retailPrice
        ? distPrice
        : retailPrice;
    if (premPrice !== null && premPrice > 0 && premPrice < compareForPrem && premMoq >= 1) {
      candidateTiers.push({ tier: "extra_bulk", targetQty: premMoq, price: premPrice });
    }
  } else if (isDistributorRole) {
    if (premPrice !== null && premPrice > 0 && premPrice < baseUnitPrice && premMoq >= 1) {
      candidateTiers.push({ tier: "extra_bulk", targetQty: premMoq, price: premPrice });
    }
  }

  candidateTiers.sort((a, b) => a.targetQty - b.targetQty || a.price - b.price);

  let unitPrice = baseUnitPrice;
  let unlockedTier = "none";
  for (const t of candidateTiers) {
    if (safeQty >= t.targetQty && t.price < unitPrice) {
      unitPrice = t.price;
      unlockedTier = t.tier;
    }
  }

  const savingsPerUnit = Math.max(0, baseUnitPrice - unitPrice);
  const savingsPct =
    baseUnitPrice > 0 && savingsPerUnit > 0
      ? Math.round((savingsPerUnit / baseUnitPrice) * 100)
      : 0;
  const totalSavings = savingsPerUnit * safeQty;

  const discountLabel =
    unlockedTier === "extra_bulk"
      ? isDistributorRole
        ? "Extra volume discount"
        : "Extra bulk discount"
      : unlockedTier === "bulk"
        ? "Bulk discount"
        : "";

  let nextTier = null;
  if (!isUnavailable && unitPrice > 0) {
    for (const t of candidateTiers) {
      if (t.targetQty <= safeQty) continue;
      if (t.price >= unitPrice) continue;
      if (trackedStock !== null && trackedStock < t.targetQty) continue;

      const remainingQty = t.targetQty - safeQty;
      const nextSavingsPerUnit = Math.max(0, unitPrice - t.price);
      const nextSavingsFromBase = Math.max(0, baseUnitPrice - t.price);
      const nextSavingsPct =
        baseUnitPrice > 0
          ? Math.round((nextSavingsFromBase / baseUnitPrice) * 100)
          : 0;
      const progressPct = Math.min(
        99,
        Math.max(4, Math.round((safeQty / t.targetQty) * 100))
      );
      const isClose = safeQty / t.targetQty >= 0.6 || remainingQty <= 3;

      nextTier = {
        tier: t.tier,
        label:
          t.tier === "extra_bulk"
            ? isDistributorRole
              ? "extra volume discount"
              : "extra bulk discount"
            : "bulk discount",
        targetQty: t.targetQty,
        remainingQty,
        nextUnitPrice: t.price,
        nextSavingsPerUnit,
        nextSavingsFromBase,
        nextSavingsPct,
        progressPct,
        isClose,
      };
      break;
    }
  }

  return {
    unitPrice,
    baseUnitPrice,
    unlockedTier,
    savingsPerUnit,
    savingsPct,
    totalSavings,
    discountLabel,
    nextTier,
    isCloseToNextTier: Boolean(nextTier?.isClose),
  };
}

/**
 * Quantity-aware role pricing:
 * Uses `product.quantity` (default 1) so cart/checkout/product views automatically reflect unlocked volume discounts.
 */
export function getUnitPriceForRole(product, role) {
  return getEffectivePricing(product, product?.quantity ?? 1, role).unitPrice;
}

export function isMoqWaivedForLowStock(product, role = "guest") {
  if (role !== "wholesale" && role !== "premium_wholesale") return false;
  if (!product || resolveStockStatus(product) === "Coming Soon") return false;
  const rawStock = product.totalStock ?? product.onHand;
  if (rawStock === null || rawStock === undefined || String(rawStock).trim() === "") {
    return false;
  }
  const stock = Number(rawStock);
  if (!Number.isFinite(stock) || stock <= 0) return false;
  return stock < getMinOrderQtyForRole(product, role);
}

export function getEffectiveMinOrderQtyForRole(product, role = "guest") {
  const baseMin = getMinOrderQtyForRole(product, role);
  if (isMoqWaivedForLowStock(product, role)) {
    const stock = Math.floor(Number(product.totalStock ?? product.onHand));
    return Math.max(1, Math.min(getStandardMinQty(product), stock));
  }
  return baseMin;
}

/**
 * Checks whether available stock is below any buyer tier's minimum order quantity.
 * Differentiates Standard vs Distributor vs Premium so admins can spot real
 * buyer blocks (Standard) separately from waived trade-tier shortfalls.
 * Skips "Coming Soon" and already-zero stock products.
 */
export function getStockMoqMismatch(product) {
  const empty = {
    hasMismatch: false,
    isStandardBlocked: false,
    isDistributorBlocked: false,
    isPremiumBlocked: false,
    severity: "none",
    shortLabel: "",
    stock: 0,
    stdMoq: 1,
    distMoq: 1,
    premMoq: 1,
    tiers: [],
    message: "",
  };
  if (!product || product.stockStatus === "Coming Soon") {
    return empty;
  }
  const rawStock = product.totalStock ?? product.onHand;
  if (rawStock === null || rawStock === undefined || String(rawStock).trim() === "") {
    return empty;
  }
  const stock = Number(rawStock);
  if (!Number.isFinite(stock) || stock <= 0) {
    return empty;
  }
  const stdMoq = getStandardMinQty(product);
  const distMoq = getDistributorMinQty(product);
  const premMoq = getPremiumDistributorMinQty(product);
  const isStandardBlocked = stock < stdMoq;
  const isDistributorBlocked = stock < distMoq;
  const isPremiumBlocked = stock < premMoq;

  const tiers = [];
  if (isStandardBlocked) tiers.push({ tier: "standard", min: stdMoq, label: `buyer min (${stdMoq})` });
  if (isDistributorBlocked) tiers.push({ tier: "distributor", min: distMoq, label: `distributor min (${distMoq})` });
  if (isPremiumBlocked) tiers.push({ tier: "premium", min: premMoq, label: `premium min (${premMoq})` });

  const severity = isStandardBlocked
    ? "standard"
    : isDistributorBlocked
      ? "distributor"
      : isPremiumBlocked
        ? "premium"
        : "none";

  let shortLabel = "";
  if (isStandardBlocked) {
    shortLabel = "Below buyer min";
  } else if (isDistributorBlocked && isPremiumBlocked) {
    shortLabel = "Below bulk min";
  } else if (isDistributorBlocked) {
    shortLabel = "Below distributor min";
  } else if (isPremiumBlocked) {
    shortLabel = "Below premium min";
  }

  return {
    hasMismatch: tiers.length > 0,
    isStandardBlocked,
    isDistributorBlocked,
    isPremiumBlocked,
    severity,
    shortLabel,
    stock,
    stdMoq,
    distMoq,
    premMoq,
    tiers,
    message:
      tiers.length > 0
        ? `Only ${stock} left. Below ${tiers.map((t) => t.label).join(" and ")}.${
            !isStandardBlocked ? " Distributors can still buy what is left." : ""
          }`
        : "",
  };
}

export function isOutOfStockForRole(product, role = "guest") {
  if (!product) return false;
  const status = resolveStockStatus(product);
  if (status === "Coming Soon") return false;
  if (status === "Out of Stock") return true;
  const rawStock = product.totalStock ?? product.onHand;
  if (rawStock === null || rawStock === undefined || String(rawStock).trim() === "") {
    return false;
  }
  const stock = Number(rawStock);
  if (!Number.isFinite(stock)) return false;
  if (stock <= 0) return true;
  if (role === "wholesale" || role === "premium_wholesale") {
    return false;
  }
  return stock < getStandardMinQty(product);
}
