"use client";

import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  tone = "light",
  children,
  className,
}) {
  const isDark = tone === "dark";

  return (
    <div className={cn("space-y-1.5", className)}>
      {(label || hint) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label
              htmlFor={id}
              className={cn(
                "block select-none text-xs font-semibold",
                isDark ? "text-white/85" : "text-gray-700",
              )}
            >
              {label}
              {required && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "ml-1 font-bold",
                    isDark ? "text-secondary-300" : "text-secondary-500",
                  )}
                >
                  *
                </span>
              )}
            </label>
          )}
          {hint && (
            <span
              id={id ? `${id}-hint` : undefined}
              className={cn(
                "text-[11px]",
                isDark ? "text-white/55" : "text-gray-500",
              )}
            >
              {hint}
            </span>
          )}
        </div>
      )}

      {children}

      {error && (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          aria-live="polite"
          className={cn(
            "fade-up-soft flex items-center gap-1.5 text-xs font-medium",
            isDark ? "text-error-300" : "text-error-600",
          )}
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
