"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef(function Input(
  {
    type = "text",
    error = false,
    tone = "light",
    leftIcon: LeftIcon,
    rightIcon: RightIcon,
    className,
    disabled,
    ...props
  },
  ref,
) {
  const isDark = tone === "dark";
  const hasWrapper = Boolean(LeftIcon || RightIcon);

  const field = (
    <input
      ref={ref}
      type={type}
      disabled={disabled}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={
        props["aria-describedby"] ||
        (error && props.id ? `${props.id}-error` : undefined)
      }
      className={cn(
        "flex h-11 w-full rounded-xl px-4 text-base transition-colors sm:text-sm",
        isDark
          ? "border border-white/20 bg-primary-950/60 text-white placeholder:text-white/45 focus:border-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-400/25"
          : "border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500/80 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15",
        "disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 disabled:opacity-65",
        error &&
          (isDark
            ? "border-error-400 focus:border-error-400 focus:ring-error-400/25"
            : "border-error-500 focus:border-error-500 focus:ring-error-500/15"),
        LeftIcon && "pl-10",
        RightIcon && "pr-10",
        className,
      )}
      {...props}
    />
  );

  if (!hasWrapper) return field;

  return (
    <div className="relative flex w-full items-center">
      {LeftIcon && (
        <span
          className={cn(
            "pointer-events-none absolute left-3.5 flex items-center",
            isDark ? "text-white/50" : "text-gray-500",
          )}
        >
          {React.isValidElement(LeftIcon) ? (
            LeftIcon
          ) : (
            <LeftIcon className="size-4" aria-hidden="true" />
          )}
        </span>
      )}
      {field}
      {RightIcon && (
        <span
          className={cn(
            "absolute right-3.5 flex items-center",
            isDark ? "text-white/50" : "text-gray-500",
          )}
        >
          {React.isValidElement(RightIcon) ? (
            RightIcon
          ) : (
            <RightIcon className="size-4" aria-hidden="true" />
          )}
        </span>
      )}
    </div>
  );
});
Input.displayName = "Input";

const Textarea = React.forwardRef(function Textarea(
  {
    error = false,
    tone = "light",
    rows = 4,
    className,
    disabled,
    ...props
  },
  ref,
) {
  const isDark = tone === "dark";

  return (
    <textarea
      ref={ref}
      rows={rows}
      disabled={disabled}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={
        props["aria-describedby"] ||
        (error && props.id ? `${props.id}-error` : undefined)
      }
      className={cn(
        "flex min-h-[108px] w-full resize-y rounded-xl px-4 py-3 text-base leading-relaxed transition-colors sm:text-sm",
        isDark
          ? "border border-white/20 bg-primary-950/60 text-white placeholder:text-white/45 focus:border-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-400/25"
          : "border border-gray-300 bg-white text-gray-900 placeholder:text-gray-500/80 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15",
        "disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 disabled:opacity-65",
        error &&
          (isDark
            ? "border-error-400 focus:border-error-400 focus:ring-error-400/25"
            : "border-error-500 focus:border-error-500 focus:ring-error-500/15"),
        className,
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

const Label = React.forwardRef(function Label(
  { className, tone = "light", ...props },
  ref,
) {
  return (
    <label
      ref={ref}
      className={cn(
        "block select-none text-xs font-semibold",
        tone === "dark" ? "text-white/85" : "text-gray-700",
        className,
      )}
      {...props}
    />
  );
});
Label.displayName = "Label";

export { Input, Textarea, Label };
