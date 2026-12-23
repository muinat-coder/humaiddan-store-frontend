"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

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
    leftIcon: LeftIcon,
    disabled = false,
    className,
    contentClassName,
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
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          "group flex h-11 w-full items-center justify-between gap-2 rounded-xl px-4 text-left text-base transition-all sm:text-sm cursor-pointer",
          isDark
            ? "border border-white/20 bg-primary-950/60 text-white hover:border-white/35 focus:border-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-400/25 data-[placeholder]:text-white/45"
            : "border border-gray-300 bg-white text-gray-900 shadow-xs hover:border-primary-300 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15 data-[placeholder]:text-gray-500/85",
          "disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 disabled:opacity-65",
          error &&
            (isDark
              ? "border-error-400 focus:border-error-400 focus:ring-error-400/25"
              : "border-error-500 focus:border-error-500 focus:ring-error-500/15"),
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5 truncate">
          {LeftIcon && (
            <span
              className={cn(
                "shrink-0",
                isDark ? "text-white/55" : "text-gray-500",
              )}
            >
              {React.isValidElement(LeftIcon) ? (
                LeftIcon
              ) : (
                <LeftIcon className="size-4" aria-hidden="true" />
              )}
            </span>
          )}
          <span className="truncate">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
        </span>

        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
              isDark ? "text-white/65" : "text-gray-500",
            )}
            aria-hidden="true"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className={cn(
            "z-50 max-h-72 w-[var(--radix-select-trigger-width)] min-w-[180px] overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 shadow-xl shadow-primary-950/12",
            contentClassName,
          )}
        >
          <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center bg-white text-gray-500">
            <ChevronUp className="size-4" />
          </SelectPrimitive.ScrollUpButton>

          <SelectPrimitive.Viewport className="p-1.5">
            {normalized.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className={cn(
                  "relative flex select-none items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm outline-none transition-colors cursor-pointer",
                  "data-[highlighted]:bg-primary-50 data-[highlighted]:text-primary-500",
                  "data-[state=checked]:bg-primary-50/70 data-[state=checked]:font-semibold data-[state=checked]:text-primary-500",
                  "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
                )}
              >
                <span className="min-w-0 flex-1">
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  {opt.description && (
                    <span className="block text-[11px] font-normal text-gray-500">
                      {opt.description}
                    </span>
                  )}
                </span>
                <SelectPrimitive.ItemIndicator className="shrink-0 text-primary-500">
                  <Check className="size-4" strokeWidth={2.4} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>

          <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center bg-white text-gray-500">
            <ChevronDown className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});
Select.displayName = "Select";

export { Select };
