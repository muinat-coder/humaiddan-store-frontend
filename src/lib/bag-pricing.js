import { catalogService, getUnitPriceForRole } from "@/services";

export const FREE_DELIVERY_THRESHOLD = 75000;
export const STANDARD_DELIVERY_FEE = 3500;
export const EXPRESS_DELIVERY_FEE = 6000;

export function getBagTotals(items = [], role = "guest", discountCode = "", deliveryMethod = "standard") {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + getUnitPriceForRole(item, role) * item.quantity,
    0,
  );

  const couponCheck = discountCode
    ? catalogService.validateCoupon(discountCode, subtotal)
    : { valid: false, discount: 0 };

  const discount = couponCheck.valid ? couponCheck.discount || 0 : 0;
  const qualifiesFreeStandard = subtotal >= FREE_DELIVERY_THRESHOLD;

  let shippingFee = 0;
  if (items.length > 0) {
    if (deliveryMethod === "express") {
      shippingFee = EXPRESS_DELIVERY_FEE;
    } else {
      shippingFee = qualifiesFreeStandard ? 0 : STANDARD_DELIVERY_FEE;
    }
  }

  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const total = Math.max(0, subtotal - discount + shippingFee);

  return {
    itemCount,
    subtotal,
    discount,
    couponCheck,
    shippingFee,
    qualifiesFreeStandard,
    remainingForFreeDelivery,
    freeDeliveryProgress,
    total,
  };
}
