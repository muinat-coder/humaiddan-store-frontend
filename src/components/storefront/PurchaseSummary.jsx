import { Truck } from "lucide-react";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

export function FreeDeliveryBar({ subtotal, remaining, progress, className }) {
  const unlocked = subtotal >= FREE_DELIVERY_THRESHOLD;

  return (
    <div
      className={cn(
        "rounded-lg border border-gray-300 bg-white px-3.5 py-3",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-xs font-medium text-gray-900">
        <Truck
          className={cn(
            "size-4 shrink-0",
            unlocked ? "text-success-600" : "text-primary-500",
          )}
          strokeWidth={1.75}
        />
        {unlocked ? (
          <span className="text-success-700">
            Free standard delivery unlocked.
          </span>
        ) : (
          <span>
            Add <strong className="font-bold text-primary-500 tabular-nums">{formatNaira(remaining)}</strong>{" "}
            more for free delivery.
          </span>
        )}
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            unlocked ? "bg-success-500" : "bg-primary-500",
          )}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}

export function PurchaseSummary({
  subtotal,
  discount = 0,
  shippingFee = 0,
  total,
  showShipping = true,
  className,
}) {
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
        <div className="flex items-center justify-between">
          <dt className="text-gray-600">Delivery</dt>
          <dd className="font-semibold text-gray-900">
            {shippingFee === 0 ? (
              <span className="text-success-700">Free</span>
            ) : (
              formatNaira(shippingFee)
            )}
          </dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-gray-300 pt-3">
        <dt className="font-display text-sm font-bold uppercase tracking-[0.06em] text-primary-500">
          Total
        </dt>
        <dd className="font-display text-xl font-extrabold text-primary-500">
          {formatNaira(total)}
        </dd>
      </div>
    </dl>
  );
}
