"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function BagQuantity({
  value,
  min = 1,
  onChange,
  size = "md",
  className,
}) {
  const isSmall = size === "sm";
  const btnSize = isSmall ? "size-8" : "size-10";

  return (
    <div
      className={cn(
        "inline-flex items-center overflow-hidden rounded-lg border border-gray-300 bg-white",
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
          "flex items-center justify-center text-gray-900 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer",
        )}
      >
        <Minus className={isSmall ? "size-3" : "size-3.5"} />
      </button>
      <span
        className={cn(
          "text-center font-semibold text-gray-900 tabular-nums select-none",
          isSmall ? "min-w-8 text-xs" : "min-w-10 text-sm",
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        aria-label="Increase quantity"
        className={cn(
          btnSize,
          "flex items-center justify-center text-gray-900 transition-colors hover:bg-gray-100 cursor-pointer",
        )}
      >
        <Plus className={isSmall ? "size-3" : "size-3.5"} />
      </button>
    </div>
  );
}
