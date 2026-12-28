"use client";

import Image from "next/image";
import Link from "next/link";
import {
  getBundleSize,
  getMinOrderQtyForRole,
  getUnitMeta,
  getUnitPriceForRole,
} from "@/services";
import { formatNaira } from "@/lib/format";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { cn } from "@/lib/utils";

export function CartLineItem({
  entry,
  role,
  onUpdateQuantity,
  onRemove,
  onNavigate,
  variant = "drawer",
}) {
  const isPage = variant === "page";
  const unitMeta = getUnitMeta(entry);
  const minQty = getMinOrderQtyForRole(entry, role);
  const bundleSize = getBundleSize(entry);
  const bundlePrice = getUnitPriceForRole(entry, role);
  const perPiecePrice = unitMeta.showPerPiece ? Math.round(bundlePrice / bundleSize) : null;
  const totalPieces = unitMeta.type === "bundle" ? entry.quantity * bundleSize : null;
  const lineTotal = bundlePrice * entry.quantity;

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
          <p
            className={cn(
              "font-sans font-semibold tracking-[-0.015em] text-gray-900",
              isPage ? "text-base sm:text-[17px]" : "text-[15px]",
            )}
          >
            {formatNaira(lineTotal)}
          </p>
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
          </p>
        </div>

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
