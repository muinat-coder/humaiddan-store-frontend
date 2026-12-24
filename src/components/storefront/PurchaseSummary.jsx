import Link from "next/link";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PurchaseSummary({
  subtotal,
  discount = 0,
  shippingFee = null,
  total,
  showShipping = true,
  className,
}) {
  const isDeliveryConfirmed = typeof shippingFee === "number";

  return (
    <dl className={cn("space-y-2.5 text-sm tabular-nums", className)}>
      <div className="flex items-center justify-between">
        <dt className="text-gray-600">Subtotal</dt>
        <dd className="font-semibold text-gray-900">{formatNaira(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex items-center justify-between text-success-700">
          <dt>Discount</dt>
          <dd className="font-semibold">-{formatNaira(discount)}</dd>
        </div>
      )}
      {showShipping && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-gray-600">Delivery</dt>
          <dd className="text-right font-semibold text-gray-900">
            {isDeliveryConfirmed ? (
              shippingFee === 0 ? (
                <span className="text-success-700">Free</span>
              ) : (
                formatNaira(shippingFee)
              )
            ) : (
              <span className="block text-xs font-medium text-gray-700">
                Confirmed before dispatch
                <Link
                  href="/shipping"
                  className="ml-1.5 text-primary-500 underline underline-offset-2 hover:text-secondary-500"
                >
                  Rates
                </Link>
              </span>
            )}
          </dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-gray-300 pt-3">
        <dt className="font-display text-sm font-bold uppercase tracking-[0.06em] text-primary-500">
          {isDeliveryConfirmed ? "Total" : "Estimated Total"}
        </dt>
        <dd className="font-display text-xl font-extrabold text-primary-500">
          {formatNaira(total)}
        </dd>
      </div>
      {!isDeliveryConfirmed && showShipping && (
        <p className="text-[11px] leading-relaxed text-gray-500">
          Free pickup at Abulegba, Lagos. Rider or interstate park fees are
          confirmed before dispatch.
        </p>
      )}
    </dl>
  );
}
