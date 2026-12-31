import Link from "next/link";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PurchaseSummary({
  subtotal,
  volumeDiscount = 0,
  discount = 0,
  shippingFee = null,
  total,
  showShipping = true,
  className,
}) {
  const isDeliveryConfirmed = typeof shippingFee === "number";

  return (
    <dl className={cn("space-y-3 text-sm tabular-nums", className)}>
      {volumeDiscount > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200/80 bg-emerald-50/75 px-3 py-1.5 text-xs text-emerald-800">
          <dt className="font-medium">Volume discount savings</dt>
          <dd className="font-bold">-{formatNaira(volumeDiscount)}</dd>
        </div>
      )}
      <div className="flex items-center justify-between">
        <dt className="text-gray-500">
          Subtotal{volumeDiscount > 0 ? " (after bulk discount)" : ""}
        </dt>
        <dd className="font-medium text-gray-900">{formatNaira(subtotal)}</dd>
      </div>
      {discount > 0 && (
        <div className="flex items-center justify-between text-emerald-700">
          <dt>Discount</dt>
          <dd className="font-medium">-{formatNaira(discount)}</dd>
        </div>
      )}
      {showShipping && (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-gray-500">Delivery</dt>
          <dd className="text-right font-medium text-gray-800">
            {isDeliveryConfirmed ? (
              shippingFee === 0 ? (
                <span className="text-emerald-700">Free</span>
              ) : (
                formatNaira(shippingFee)
              )
            ) : (
              <span className="block text-xs font-normal text-gray-500">
                Confirmed before dispatch
                <Link
                  href="/shipping"
                  className="ml-1.5 font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 hover:text-gray-900"
                >
                  Rates
                </Link>
              </span>
            )}
          </dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-gray-200/80 pt-3.5">
        <dt className="font-display text-[15px] font-semibold text-gray-900">
          {isDeliveryConfirmed ? "Total" : "Estimated total"}
        </dt>
        <dd className="font-sans text-xl font-semibold tracking-[-0.02em] text-gray-950">
          {formatNaira(total)}
        </dd>
      </div>
      {!isDeliveryConfirmed && showShipping && (
        <p className="text-[11.5px] leading-relaxed text-gray-500">
          Free pickup at Abule Egba, Lagos. Rider or interstate park fees are
          confirmed before dispatch.
        </p>
      )}
    </dl>
  );
}
