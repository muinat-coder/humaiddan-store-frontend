"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const PhoneInput = React.forwardRef(function PhoneInput(
  { error = false, className, disabled, ...props },
  ref,
) {
  return (
    <div
      className={cn(
        "flex h-11 w-full items-center overflow-hidden rounded-xl border bg-white shadow-xs transition-all",
        "border-gray-300 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/15",
        error &&
          "border-error-500 focus-within:border-error-500 focus-within:ring-error-500/15",
        disabled && "cursor-not-allowed bg-gray-100 opacity-65",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-full shrink-0 items-center pl-3.5 text-gray-400 select-none"
      >
        <Phone className="size-4" strokeWidth={1.6} />
      </span>
      <input
        ref={ref}
        type="tel"
        disabled={disabled}
        aria-invalid={error ? "true" : undefined}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-gray-900 placeholder:text-gray-500/80 focus:outline-none disabled:cursor-not-allowed sm:text-sm tabular-nums"
        {...props}
      />
    </div>
  );
});
PhoneInput.displayName = "PhoneInput";

export { PhoneInput };
