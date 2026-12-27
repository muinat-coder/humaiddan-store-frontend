import { catalogService, getUnitMeta, getUnitPriceForRole } from "@/services";
import { isApiConfigured } from "@/lib/api-client";

export function getBagTotals(items = [], role = "guest", discountCode = "", appliedPromo = null) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPieces = items.reduce((sum, item) => {
    const meta = getUnitMeta(item);
    if (meta.type === "bale") return sum;
    return sum + item.quantity * meta.bundleSize;
  }, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + getUnitPriceForRole(item, role) * item.quantity,
    0,
  );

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
    discount,
    couponCheck,
    shippingFee: null,
    deliveryLabel: "Confirmed before dispatch",
    total,
  };
}
