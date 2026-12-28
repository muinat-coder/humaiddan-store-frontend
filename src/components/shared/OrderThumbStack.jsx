"use client";

import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const SIZE_STYLES = {
  sm: {
    single: "h-10 w-8.5 rounded-md",
    multi: "h-10 w-8 rounded-md",
    slot: "w-[82px]",
    sizes: "34px",
    badge: "h-[16px] min-w-[16px] px-1 text-[8.5px]",
  },
  md: {
    single: "h-11 w-9.5 rounded-lg",
    multi: "h-11 w-9 rounded-lg",
    slot: "w-[92px]",
    sizes: "38px",
    badge: "h-[17px] min-w-[17px] px-1 text-[9px]",
  },
  lg: {
    single: "h-12 w-10.5 rounded-lg",
    multi: "h-12 w-10 rounded-lg",
    slot: "w-[100px]",
    sizes: "42px",
    badge: "h-[18px] min-w-[18px] px-1.5 text-[9.5px]",
  },
};

/**
 * Stacked order item thumbnail strip with a crisp, compact corner +N counter badge
 * so every visible garment photo stays completely sharp and unobstructed.
 * Pass `fixedWidth` inside tables so Order IDs always align on one straight vertical line
 * regardless of whether an order has 0, 1, 2, or 3+ images.
 */
export function OrderThumbStack({
  items = [],
  size = "md",
  fixedWidth = false,
  className,
}) {
  const s = SIZE_STYLES[size] || SIZE_STYLES.md;
  const list = Array.isArray(items) ? items : [];
  const withImages = list.filter((i) => i?.image);
  const totalCount = list.length;

  let content;

  if (withImages.length === 0) {
    content = (
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]",
          s.single
        )}
      >
        <Package className="size-4" strokeWidth={1.6} aria-hidden="true" />
      </span>
    );
  } else if (withImages.length === 1) {
    content = (
      <span
        className={cn(
          "relative block shrink-0 overflow-hidden bg-[#F4F6FA] shadow-[0_2px_6px_-2px_rgba(13,26,61,0.14)] ring-1 ring-[#0D1A3D]/8",
          s.single
        )}
      >
        <Image
          src={getCloudinaryUrl(withImages[0].image, "thumb")}
          alt={withImages[0].name || "Order item"}
          fill
          sizes={s.sizes}
          className="object-cover object-[50%_18%]"
        />
        {totalCount > 1 && (
          <span
            title={`${totalCount - 1} more ${totalCount - 1 === 1 ? "item" : "items"}`}
            className={cn(
              "absolute bottom-0.5 right-0.5 inline-flex items-center justify-center rounded-full bg-[#0D1A3D] font-sans font-bold leading-none tracking-tight text-[#EAD08B] ring-1 ring-white shadow-xs tabular-nums",
              s.badge
            )}
          >
            +{totalCount - 1}
          </span>
        )}
      </span>
    );
  } else {
    const visible = withImages.slice(0, 3);
    const overflow = Math.max(0, totalCount - visible.length);

    content = (
      <div className="relative inline-flex shrink-0 items-center pr-1">
        <div className="flex items-center -space-x-2.5">
          {visible.map((item, idx) => (
            <span
              key={`${item.productId || item.sku || item.name || "item"}-${idx}`}
              style={{ zIndex: idx + 1 }}
              className={cn(
                "relative block shrink-0 overflow-hidden bg-[#F4F6FA] shadow-[0_2px_6px_-2px_rgba(13,26,61,0.18)] ring-2 ring-white",
                s.multi
              )}
            >
              <Image
                src={getCloudinaryUrl(item.image, "thumb")}
                alt={item.name || "Order item"}
                fill
                sizes={s.sizes}
                className="object-cover object-[50%_18%]"
              />
            </span>
          ))}
        </div>

        {overflow > 0 && (
          <span
            title={`${overflow} more ${overflow === 1 ? "item" : "items"}`}
            style={{ zIndex: 10 }}
            className={cn(
              "absolute -bottom-1 right-0 inline-flex items-center justify-center rounded-full bg-[#0D1A3D] font-sans font-bold leading-none tracking-tight text-[#EAD08B] shadow-[0_2px_6px_rgba(13,26,61,0.28)] ring-2 ring-white tabular-nums",
              s.badge
            )}
          >
            +{overflow}
          </span>
        )}
      </div>
    );
  }

  if (fixedWidth) {
    return (
      <div className={cn("inline-flex shrink-0 items-center justify-start", s.slot, className)}>
        {content}
      </div>
    );
  }

  return className ? (
    <div className={cn("inline-flex shrink-0 items-center", className)}>{content}</div>
  ) : (
    content
  );
}
