"use client";

import Image from "next/image";
import Link from "next/link";
import {
  getBundleSize,
  getEffectivePricing,
  getMinOrderQtyForRole,
  getUnitMeta,
} from "@/services";
import { formatNaira } from "@/lib/format";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { cn } from "@/lib/utils";

export function CartLineItem({
  entry,
  role,
  productTotalQty,
  onUpdateQuantity,
  onRemove,
  onNavigate,
  variant = "drawer",
}) {
  const isPage = variant === "page";
  const unitMeta = getUnitMeta(entry);
  const minQty = getMinOrderQtyForRole(entry, role);
  const bundleSize = getBundleSize(entry);
  const effectiveQtyForTier = Math.max(
    1,
    Number(productTotalQty) > 0 ? Number(productTotalQty) : Number(entry.quantity) || 1,
  );
  const pricing = getEffectivePricing(entry, effectiveQtyForTier, role);
  const bundlePrice = pricing.unitPrice;
  const perPiecePrice = unitMeta.showPerPiece ? Math.round(bundlePrice / bundleSize) : null;
  const totalPieces = unitMeta.type === "bundle" ? entry.quantity * bundleSize : null;
  const lineTotal = bundlePrice * entry.quantity;
  const baseLineTotal = pricing.baseUnitPrice * entry.quantity;
  const lineSavings = pricing.savingsPerUnit * entry.quantity;
  const hasVolumeDiscount = pricing.unlockedTier !== "none" && pricing.savingsPerUnit > 0;

  const metaParts = [];
  if (entry.sku) metaParts.push(entry.sku);
  if (entry.color) metaParts.push(entry.color);
  if (entry.size) metaParts.push(entry.size);
  if (unitMeta.type === "bundle") {
    metaParts.push(`${bundleSize} pcs / bundle`);
    if (perPiecePrice !== null) metaParts.push(`${formatNaira(perPiecePrice)} / pc`);
  } else if (unitMeta.type === "bale") {
    metaParts.push(unitMeta.baleSizeLabel ? `Bale · ${unitMeta.baleSizeLabel}` : "Whole bale");
  }

  return (
    <li className={cn("flex gap-4 sm:gap-5", isPage ? "p-5 sm:p-6" : "py-4")}>
      <Link
        href={`/products/${entry.slug}`}
        onClick={onNavigate}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-200/70",
          isPage
            ? "aspect-[3/4] w-[88px] sm:w-[104px]"
            : "aspect-[3/4] w-[78px] sm:w-[88px]",
        )}
      >
        <Image
          src={getCloudinaryUrl(entry.image, "thumb")}
          alt={entry.name}
          fill
          sizes={isPage ? "104px" : "88px"}
          className="object-cover object-[50%_18%]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="min-w-0">
          <Link
            href={`/products/${entry.slug}`}
            onClick={onNavigate}
            className={cn(
              "line-clamp-2 font-medium leading-snug tracking-[-0.01em] text-gray-900 transition-colors hover:text-gray-600",
              isPage ? "text-[15px] sm:text-base" : "text-sm",
            )}
          >
            {entry.name}
          </Link>
          <p className="mt-1 text-xs text-gray-500">
            {entry.sku && (
              <span className="font-mono font-medium text-gray-600">
                {entry.sku}
              </span>
            )}
            {entry.sku && metaParts.length > 1 ? " · " : ""}
            {metaParts.slice(entry.sku ? 1 : 0).join(" · ")}
          </p>
        </div>

        {/* Price on its own dedicated line */}
        <div className="mt-2.5 tabular-nums">
          <div className="flex flex-wrap items-baseline gap-2">
            <p
              className={cn(
                "font-sans font-semibold tracking-[-0.015em] text-gray-900",
                isPage ? "text-base sm:text-[17px]" : "text-[15px]",
              )}
            >
              {formatNaira(lineTotal)}
            </p>
            {hasVolumeDiscount && (
              <>
                <span className="text-xs font-medium text-gray-400 line-through">
                  {formatNaira(baseLineTotal)}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  {pricing.discountLabel} · -{pricing.savingsPct}%
                </span>
              </>
            )}
          </div>
          <p className="mt-0.5 text-[11.5px] text-gray-500">
            {entry.quantity}{" "}
            {entry.quantity === 1 ? unitMeta.labelLower : unitMeta.pluralLower}
            {totalPieces !== null && (
              <>
                {" "}· <span className="font-medium text-gray-700">{totalPieces} pcs</span>
              </>
            )}
            {entry.quantity > 1
              ? ` · ${formatNaira(bundlePrice)} / ${unitMeta.labelLower}`
              : ""}
            {hasVolumeDiscount && (
              <span className="ml-1.5 font-semibold text-emerald-700">
                · Saving {formatNaira(lineSavings)}
              </span>
            )}
          </p>
        </div>

        {/* Smart Volume Discount Progress Nudge */}
        {pricing.isCloseToNextTier && pricing.nextTier && (
          <div className="mt-2.5 space-y-1.5 rounded-xl border border-amber-200/90 bg-[#FFFBF2] px-2.5 py-2 text-[11px] text-[#6B4B10]">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 leading-snug tabular-nums">
                Add{" "}
                <strong className="text-[#0D1A3D]">
                  {pricing.nextTier.remainingQty}{" "}
                  {pricing.nextTier.remainingQty === 1 ? unitMeta.labelLower : unitMeta.pluralLower}
                </strong>{" "}
                to save{" "}
                <strong className="text-emerald-700">
                  {formatNaira(pricing.nextTier.nextSavingsPerUnit)}/{unitMeta.shortLabel}
                </strong>{" "}
                ({pricing.nextTier.nextSavingsPct}% off)
              </p>
              <button
                type="button"
                onClick={() =>
                  onUpdateQuantity(entry.key, entry.quantity + pricing.nextTier.remainingQty)
                }
                className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full border border-[#D4B46A] bg-white px-2 text-[10.5px] font-bold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white tabular-nums"
              >
                +{pricing.nextTier.remainingQty}
              </button>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-amber-200/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${pricing.nextTier.progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-2">
            <BagQuantity
              variant="editorial"
              size={isPage ? "md" : "sm"}
              min={minQty}
              value={Math.max(minQty, entry.quantity)}
              onChange={(qty) => onUpdateQuantity(entry.key, Math.max(minQty, qty))}
            />
            {minQty > 1 && (
              <span className="text-[10.5px] font-medium text-gray-500">
                Min {minQty}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onRemove(entry)}
            className="cursor-pointer text-xs font-medium text-gray-400 transition-colors hover:text-gray-800 hover:underline hover:underline-offset-4"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
