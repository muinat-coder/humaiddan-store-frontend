"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  error,
  className,
  id,
  name,
}) {
  const generatedId = useId();
  const inputId = id || (name ? `checkbox-${name}` : generatedId);

  return (
    <div className={cn("flex select-none items-start gap-3", className)}>
      <div className="relative mt-0.5 flex shrink-0 items-center justify-center">
        <input
          id={inputId}
          name={name}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          aria-hidden="true"
          className={cn(
            "flex size-5 items-center justify-center rounded-md border transition-all cursor-pointer",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2",
            checked
              ? "border-primary-500 bg-primary-500 text-white"
              : "border-gray-300 bg-white hover:border-primary-400",
            disabled && "cursor-not-allowed bg-gray-100 opacity-55",
            error && "border-error-500 ring-2 ring-error-500/15",
          )}
        >
          {checked && <Check className="size-3.5" strokeWidth={2.8} />}
        </label>
      </div>

      {(label || description || error) && (
        <label htmlFor={inputId} className={cn(disabled ? "cursor-not-allowed" : "cursor-pointer")}>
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
          {error && (
            <span
              className="mt-1 block text-xs font-medium text-error-600"
              role="alert"
            >
              {error}
            </span>
          )}
        </label>
      )}
    </div>
  );
}
