"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function BagQuantity({
  value,
  min = 1,
  max,
  onChange,
  size = "md",
  variant = "default",
  className,
}) {
  const isSmall = size === "sm";
  const isEditorial = variant === "editorial";
  const btnSize = isSmall ? (isEditorial ? "size-9" : "size-8") : "size-10";
  const hasMax = typeof max === "number" && Number.isFinite(max) && max >= min;

  return (
    <div
      className={cn(
        "inline-flex items-center overflow-hidden bg-white",
        isEditorial
          ? "rounded-lg border border-gray-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          : "rounded-lg border border-gray-200/90",
        className,
      )}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Decrease quantity"
        className={cn(
          btnSize,
          "flex cursor-pointer items-center justify-center text-gray-900 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-35",
        )}
      >
        <Minus className={isSmall ? "size-3" : "size-3.5"} strokeWidth={1.6} />
      </button>
      <span
        className={cn(
          "select-none text-center font-medium text-gray-900 tabular-nums",
          isSmall ? "min-w-8 text-xs" : "min-w-10 text-sm",
        )}
      >
        {value}
      </span>
      <button
        type="button"
        disabled={hasMax && value >= max}
        onClick={() => onChange(hasMax ? Math.min(max, value + 1) : value + 1)}
        aria-label="Increase quantity"
        className={cn(
          btnSize,
          "flex cursor-pointer items-center justify-center text-gray-900 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-35",
        )}
      >
        <Plus className={isSmall ? "size-3" : "size-3.5"} strokeWidth={1.6} />
      </button>
    </div>
  );
}
