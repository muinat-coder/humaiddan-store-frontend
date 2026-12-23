"use client";

import { cn } from "@/lib/utils";

export function RadioGroup({
  options = [],
  value,
  onChange,
  variant = "cards",
  className,
  label,
}) {
  if (variant === "pills") {
    return (
      <div className={cn("flex flex-wrap gap-2", className)} role="radiogroup" aria-label={label}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange?.(opt.value)}
              className={cn(
                "press-scale rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "border-primary-500 bg-primary-500 text-white shadow-xs"
                  : "border-gray-300 bg-white text-gray-700 hover:border-primary-400 hover:text-primary-500",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn("grid gap-2.5", className)}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange?.(opt.value)}
            className={cn(
              "press-scale flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer",
              active
                ? "border-primary-500 bg-primary-50/70 ring-1 ring-primary-500"
                : "border-gray-200 bg-white hover:border-primary-300",
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                  active ? "border-primary-500" : "border-gray-400",
                )}
              >
                {active && <span className="size-2 rounded-full bg-primary-500" />}
              </span>
              {Icon && (
                <Icon className="mt-0.5 size-4 shrink-0 text-primary-500" />
              )}
              <div>
                <p className="text-sm font-bold text-gray-900">{opt.label}</p>
                {opt.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                    {opt.description}
                  </p>
                )}
              </div>
            </div>
            {opt.meta && (
              <span className="shrink-0 text-xs font-bold text-primary-500 tabular-nums">
                {opt.meta}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
