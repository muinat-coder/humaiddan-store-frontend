import { catalogService, getUnitPriceForRole } from "@/services";

export function getBagTotals(items = [], role = "guest", discountCode = "") {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPieces = items.reduce(
    (sum, item) => sum + item.quantity * Math.max(1, Number(item.bundleSize) || 10),
    0,
  );
  const subtotal = items.reduce(
    (sum, item) => sum + getUnitPriceForRole(item, role) * item.quantity,
    0,
  );

  const couponCheck = discountCode
    ? catalogService.validateCoupon(discountCode, subtotal)
    : { valid: false, discount: 0 };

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
