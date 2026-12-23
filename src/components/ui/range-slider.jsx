"use client";

import { cn } from "@/lib/utils";

export function RangeSlider({
  id,
  label,
  min = 0,
  max = 100,
  step = 1,
  value = 0,
  onChange,
  formatValue = (v) => String(v),
  className,
}) {
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={cn("space-y-2.5", className)}>
      {(label || formatValue) && (
        <div className="flex items-center justify-between gap-3">
          {label && (
            <label htmlFor={id} className="text-xs font-semibold text-gray-700">
              {label}
            </label>
          )}
          <span className="rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-bold text-primary-500 tabular-nums">
            {formatValue(value)}
          </span>
        </div>
      )}

      <div className="relative flex items-center py-1">
        <div className="pointer-events-none absolute inset-x-0 h-2 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-primary-500 transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange?.(Number(event.target.value))}
          className="relative z-10 h-5 w-full cursor-pointer appearance-none bg-transparent accent-primary-500"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 tabular-nums">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
    </div>
  );
}
