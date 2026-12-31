"use client";

import { useMemo, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatReadable(date) {
  if (!date) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Select a date",
  minDate,
  maxDate,
  disableWeekends = false,
  error = false,
  disabled = false,
  clearable = true,
  className,
}) {
  const selected = value ? startOfDay(value instanceof Date ? value : new Date(value)) : null;
  const today = useMemo(() => startOfDay(new Date()), []);
  const min = minDate ? startOfDay(minDate) : null;
  const max = maxDate ? startOfDay(maxDate) : null;

  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => selected || today);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const canGoPrev = !min || monthStart > min;
  const canGoNext = !max || monthEnd < max;

  const days = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [year, month]);

  function isDisabled(date) {
    if (!date) return true;
    if (min && date < min) return true;
    if (max && date > max) return true;
    if (disableWeekends) {
      const day = date.getDay();
      if (day === 0 || day === 6) return true;
    }
    return false;
  }

  function handleSelect(date) {
    if (isDisabled(date)) return;
    onChange?.(date);
    setOpen(false);
  }

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setViewDate(selected || today);
        setOpen(next);
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error && id ? `${id}-error` : undefined}
          className={cn(
            "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white px-4 text-left text-base shadow-xs transition-all sm:text-sm cursor-pointer",
            "hover:border-primary-300 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15",
            "disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 disabled:opacity-65",
            error && "border-error-500 focus:border-error-500 focus:ring-error-500/15",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5 truncate">
            <Calendar className="size-4 shrink-0 text-gray-500" aria-hidden="true" />
            <span
              className={cn(
                "truncate",
                selected ? "text-gray-900" : "text-gray-500/85",
              )}
            >
              {selected ? formatReadable(selected) : placeholder}
            </span>
          </span>

          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={(event) => {
                event.stopPropagation();
                onChange?.(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.stopPropagation();
                  onChange?.(null);
                }
              }}
              className="rounded-full p-0.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              <X className="size-3.5" />
            </span>
          )}
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={8}
          className="z-[70] w-[304px] rounded-2xl border border-[#DCE3EE] bg-white p-4 shadow-[0_20px_50px_-15px_rgba(13,26,61,0.22)]"
        >
          {/* Month / Year Navigation */}
          <div className="flex items-center justify-between gap-2 pb-3">
            <button
              type="button"
              aria-label="Previous month"
              disabled={!canGoPrev}
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="press-scale flex size-8 items-center justify-center rounded-lg border border-gray-200 text-primary-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="font-display text-sm font-bold text-primary-500">
              {MONTHS[month]} {year}
            </p>
            <button
              type="button"
              aria-label="Next month"
              disabled={!canGoNext}
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="press-scale flex size-8 items-center justify-center rounded-lg border border-gray-200 text-primary-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold text-gray-500">
            {WEEKDAYS.map((day, idx) => (
              <span
                key={day}
                className={cn(
                  "py-1",
                  disableWeekends && (idx === 0 || idx === 6) && "text-gray-300",
                )}
              >
                {day}
              </span>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((date, idx) => {
              if (!date) return <span key={`empty-${idx}`} />;
              const active = isSameDay(date, selected);
              const isToday = isSameDay(date, today);
              const off = isDisabled(date);

              return (
                <button
                  key={date.toISOString()}
                  type="button"
                  disabled={off}
                  onClick={() => handleSelect(date)}
                  aria-label={formatReadable(date)}
                  aria-pressed={active}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer",
                    active
                      ? "bg-primary-500 font-bold text-white shadow-sm"
                      : isToday
                        ? "bg-accent-50 font-bold text-primary-500 ring-1 ring-accent-400"
                        : "text-gray-900 hover:bg-primary-50 hover:text-primary-500",
                    off && "cursor-not-allowed text-gray-300 line-through decoration-gray-200 hover:bg-transparent",
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          {/* Quick Actions */}
          <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 text-xs">
            <button
              type="button"
              disabled={isDisabled(today)}
              onClick={() => handleSelect(today)}
              className="font-semibold text-primary-500 hover:underline disabled:opacity-40 cursor-pointer"
            >
              Today
            </button>
            {clearable && selected && (
              <button
                type="button"
                onClick={() => {
                  onChange?.(null);
                  setOpen(false);
                }}
                className="font-semibold text-gray-500 hover:text-secondary-500 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
