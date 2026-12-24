"use client";

import Image from "next/image";
import Link from "next/link";
import { getBundleSize, getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { cn } from "@/lib/utils";

function getNextTierHint(entry, currentBundles, currentBundlePrice) {
  if (!Array.isArray(entry.tiers) || entry.tiers.length === 0) return null;
  const bundleSize = getBundleSize(entry);
  const currentPieces = currentBundles * bundleSize;

  const higherTiers = entry.tiers
    .filter((tier) => tier.minQty > currentPieces && tier.price < currentBundlePrice)
    .sort((a, b) => a.minQty - b.minQty);

  if (!higherTiers.length) return null;
  const next = higherTiers[0];
  const bundlesNeeded = Math.max(1, Math.ceil(next.minQty / bundleSize) - currentBundles);
  return {
    bundlesNeeded,
    price: next.price,
    label: next.label || "next wholesale tier",
  };
}

export function CartLineItem({
  entry,
  role,
  onUpdateQuantity,
  onRemove,
  onNavigate,
  variant = "drawer",
}) {
  const isPage = variant === "page";
  const bundleSize = getBundleSize(entry);
  const bundlePrice = getUnitPriceForRole(entry, role);
  const perPiecePrice = Math.round(bundlePrice / bundleSize);
  const totalPieces = entry.quantity * bundleSize;
  const lineTotal = bundlePrice * entry.quantity;
  const nextTier = getNextTierHint(entry, entry.quantity, bundlePrice);

  const metaParts = [];
  if (entry.color) metaParts.push(entry.color);
  if (entry.size) metaParts.push(entry.size);
  metaParts.push(`${bundleSize} pcs / bundle`);

  return (
    <li className={cn("flex gap-4 sm:gap-5", isPage ? "p-4 sm:p-6" : "py-4")}>
      <Link
        href={`/products/${entry.slug}`}
        onClick={onNavigate}
        className={cn(
          "relative shrink-0 overflow-hidden bg-gray-200",
          isPage
            ? "aspect-[3/4] w-[88px] rounded-lg sm:w-[108px]"
            : "aspect-[3/4] w-[80px] rounded-lg sm:w-[92px]",
        )}
      >
        <Image
          src={entry.image}
          alt={entry.name}
          fill
          sizes={isPage ? "108px" : "92px"}
          className="object-cover object-[50%_18%]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/products/${entry.slug}`}
              onClick={onNavigate}
              className="line-clamp-2 font-display text-[13px] font-bold uppercase tracking-[0.04em] text-primary-950 transition-colors hover:text-primary-500 sm:text-sm"
            >
              {entry.name}
            </Link>
            <p className="mt-1 text-xs text-gray-500">
              {metaParts.join(" · ")}
            </p>
          </div>
          {isPage && (
            <div className="hidden text-right tabular-nums sm:block">
              <p className="font-display text-base font-bold text-primary-500">
                {formatNaira(lineTotal)}
              </p>
              {entry.quantity > 1 && (
                <p className="text-[11px] text-gray-500">
                  {formatNaira(bundlePrice)} / bundle
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span
            className={cn(
              "font-sans font-bold text-primary-950",
              isPage ? "text-sm sm:hidden" : "text-[15px]",
            )}
          >
            {formatNaira(lineTotal)}
          </span>
          <span className="text-[11.5px] font-medium text-gray-600">
            {totalPieces} pcs · {formatNaira(perPiecePrice)} / pc
          </span>
        </div>

        {nextTier && (
          <p className="mt-1.5 text-[11px] font-medium text-accent-800 tabular-nums">
            Add {nextTier.bundlesNeeded} more{" "}
            {nextTier.bundlesNeeded === 1 ? "bundle" : "bundles"} to unlock{" "}
            {formatNaira(nextTier.price)} / bundle ({nextTier.label}).
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3.5">
          <BagQuantity
            variant="editorial"
            size={isPage ? "md" : "sm"}
            value={entry.quantity}
            onChange={(qty) => onUpdateQuantity(entry.key, qty)}
          />
          <button
            type="button"
            onClick={() => onRemove(entry)}
            className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-700 underline decoration-gray-400 underline-offset-[5px] transition-colors hover:text-secondary-500 hover:decoration-secondary-500"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
