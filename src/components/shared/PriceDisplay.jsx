"use client";

import { useSessionStore } from "@/store/useSessionStore";
import { getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PriceDisplay({ product, className = "", showWholesaleHint = false }) {
  const role = useSessionStore((state) => state.role);
  const isTrade = role === "wholesale" || role === "premium_wholesale";
  const unitPrice = getUnitPriceForRole(product, role);

  return (
    <div className={cn("flex flex-wrap items-baseline gap-2 tabular-nums", className)}>
      <span className="font-semibold text-primary-500">{formatNaira(unitPrice)}</span>
      {isTrade ? (
        <span className="text-xs text-gray-600 line-through">
          {formatNaira(product.retailPrice)}
        </span>
      ) : (
        product.compareAtPrice && (
          <span className="text-xs text-gray-600 line-through">
            {formatNaira(product.compareAtPrice)}
          </span>
        )
      )}
      {isTrade && (
        <span className="rounded-full bg-accent-500/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-accent-800">
          {role === "premium_wholesale" ? "Premium Trade" : "Wholesale"}
        </span>
      )}
      {!isTrade && showWholesaleHint && product.wholesalePrice && (
        <span className="w-full text-[11px] text-gray-600">
          Wholesale from {formatNaira(product.wholesalePrice)} (MOQ {product.moq})
        </span>
      )}
    </div>
  );
}
