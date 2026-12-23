"use client";

import { useId } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export function Switch({
  id,
  checked = false,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}) {
  const generatedId = useId();
  const switchId = id || generatedId;

  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      {(label || description) && (
        <label
          htmlFor={switchId}
          className={cn(disabled ? "cursor-not-allowed" : "cursor-pointer")}
        >
          {label && (
            <span
              className={cn(
                "block text-xs font-semibold sm:text-sm",
                disabled ? "text-gray-500" : "text-gray-900",
              )}
            >
              {label}
            </span>
          )}
          {description && (
            <span className="mt-0.5 block text-xs leading-relaxed text-gray-600">
              {description}
            </span>
          )}
        </label>
      )}

      <SwitchPrimitive.Root
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200 cursor-pointer",
          "bg-gray-300 data-[state=checked]:bg-primary-500",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform duration-200",
            "translate-x-0 data-[state=checked]:translate-x-5",
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}
