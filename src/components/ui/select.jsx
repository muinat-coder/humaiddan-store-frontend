"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "h-8 px-3 text-xs gap-1.5",
  sm: "h-9 px-3.5 text-xs gap-2",
  md: "h-10 px-3.5 text-xs sm:text-sm gap-2",
  default: "h-11 px-4 text-base sm:text-sm gap-2",
};

const SHAPE_CLASSES = {
  rounded: "rounded-xl",
  pill: "rounded-full",
};

const Select = React.forwardRef(function Select(
  {
    id,
    name,
    value,
    defaultValue,
    onValueChange,
    onChange,
    options = [],
    placeholder = "Select an option",
    error = false,
    tone = "light",
    size = "default",
    shape = "rounded",
    prefix,
    active = false,
    leftIcon: LeftIcon,
    disabled = false,
    required = false,
    align = "start",
    popoverWidth = "trigger",
    className,
    contentClassName,
    chevronClassName,
    "aria-label": ariaLabel,
  },
  ref,
) {
  const isDark = tone === "dark";

  const normalized = options.map((opt) =>
    typeof opt === "string"
      ? { value: opt, label: opt, description: null }
      : opt,
  );

  function handleChange(nextVal) {
    onValueChange?.(nextVal);
    onChange?.({ target: { name, value: nextVal } });
  }

  return (
    <SelectPrimitive.Root
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={handleChange}
      disabled={disabled}
      required={required}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          "group inline-flex w-full items-center justify-between text-left font-medium transition-[border-color,background-color,box-shadow,color] duration-150 cursor-pointer select-none",
          SIZE_CLASSES[size] || SIZE_CLASSES.default,
          SHAPE_CLASSES[shape] || SHAPE_CLASSES.rounded,
          isDark
            ? "border border-white/20 bg-primary-950/60 text-white hover:border-white/35 focus:outline-none focus-visible:border-accent-400 focus-visible:ring-2 focus-visible:ring-accent-400/25 data-[state=open]:border-accent-400 data-[state=open]:ring-2 data-[state=open]:ring-accent-400/25 data-[placeholder]:text-white/45"
            : active
              ? "border border-[#0D1A3D]/35 bg-[#F2F5FB] text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.06)] hover:border-[#0D1A3D]/55 hover:bg-[#ECF0F8] focus:outline-none focus-visible:border-[#0D1A3D] focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/12 data-[state=open]:border-[#0D1A3D] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-[#0D1A3D]/12"
              : "border border-[#DCE3EE] bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] hover:border-[#9EB0C8] hover:bg-[#FCFDFE] focus:outline-none focus-visible:border-[#0D1A3D] focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/10 data-[state=open]:border-[#0D1A3D] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-[#0D1A3D]/10 data-[placeholder]:text-[#8494AB]",
          "disabled:cursor-not-allowed disabled:border-[#E5EBF3] disabled:bg-[#F4F6FA] disabled:text-[#94A3B8] disabled:opacity-70",
          error &&
            (isDark
              ? "border-error-400 focus-visible:border-error-400 focus-visible:ring-error-400/25"
              : "border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500/15"),
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {LeftIcon && (
            <span
              className={cn(
                "shrink-0 transition-colors",
                isDark
                  ? "text-white/55 group-data-[state=open]:text-white/85"
                  : active
                    ? "text-[#0D1A3D]"
                    : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
              )}
            >
              {React.isValidElement(LeftIcon) ? (
                LeftIcon
              ) : (
                <LeftIcon
                  className={size === "xs" || size === "sm" ? "size-3.5" : "size-4"}
                  aria-hidden="true"
                />
              )}
            </span>
          )}
          {prefix && (
            <span
              className={cn(
                "shrink-0 font-normal",
                isDark ? "text-white/55" : "text-[#64748B]",
              )}
            >
              {prefix}
            </span>
          )}
          <span className="truncate font-semibold">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
        </span>

        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className={cn(
              "shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
              size === "xs" || size === "sm" ? "size-3.5" : "size-4",
              isDark
                ? "text-white/65"
                : active
                  ? "text-[#0D1A3D]"
                  : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
              chevronClassName,
            )}
            aria-hidden="true"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            "select-popover z-[80] max-h-72 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white text-[#0D1A3D] shadow-[0_18px_40px_-14px_rgba(13,26,61,0.24),0_4px_12px_-4px_rgba(13,26,61,0.08)]",
            popoverWidth === "auto"
              ? "w-auto min-w-[max(var(--radix-select-trigger-width),210px)] max-w-[320px]"
              : "w-[var(--radix-select-trigger-width)] min-w-[180px]",
            contentClassName,
          )}
        >
          <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center bg-gradient-to-b from-white via-white to-white/70 text-[#64748B]">
            <ChevronUp className="size-4" />
          </SelectPrimitive.ScrollUpButton>

          <SelectPrimitive.Viewport className="p-1.5">
            {normalized.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className={cn(
                  "relative flex select-none items-center justify-between gap-3 rounded-xl px-3 py-2 text-[13px] outline-none transition-colors duration-100 cursor-pointer",
                  "data-[highlighted]:bg-[#F4F7FC] data-[highlighted]:text-[#0D1A3D]",
                  "data-[state=checked]:bg-[#EEF2FA] data-[state=checked]:font-semibold data-[state=checked]:text-[#0D1A3D]",
                  "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
                )}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  {opt.dot && (
                    <span
                      aria-hidden="true"
                      className={cn("size-2 shrink-0 rounded-full", opt.dot)}
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.description && (
                      <span className="mt-0.5 block text-[11px] font-normal leading-snug text-[#64748B]">
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {opt.badge != null && (
                    <span className="rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#5B6C84]">
                      {opt.badge}
                    </span>
                  )}
                  <SelectPrimitive.ItemIndicator className="text-[#9A7218]">
                    <Check className="size-3.5" strokeWidth={2.7} />
                  </SelectPrimitive.ItemIndicator>
                </span>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>

          <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center bg-gradient-to-t from-white via-white to-white/70 text-[#64748B]">
            <ChevronDown className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});
Select.displayName = "Select";

export { Select };
