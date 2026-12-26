"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Plus, Search, X } from "lucide-react";
import { NIGERIA_STATE_SHIPPING } from "@/data/nigeriaShipping";
import { cn } from "@/lib/utils";

const STATE_OPTIONS = NIGERIA_STATE_SHIPPING.map((entry) => ({
  value: entry.state,
  label: entry.state,
  capital: entry.capital || "",
  region: entry.region || "",
  searchText: `${entry.state} ${entry.capital || ""} ${entry.region || ""}`.toLowerCase(),
}));

/**
 * Searchable Nigerian State / City dropdown backed by all 37 states + capitals.
 * Supports quick typing (e.g. "Ibadan" -> Oyo, "Port Harcourt" -> Rivers, "Abuja" -> Abuja (FCT))
 * and custom towns/cities via the fallback "Use <query>" action.
 */
export function StateCitySelect({
  id,
  value = "",
  onChange,
  placeholder = "Select state or city…",
  size = "md",
  className,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchInputRef.current?.focus(), 20);
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const trimmed = query.trim();
  const filtered = useMemo(() => {
    if (!trimmed) return STATE_OPTIONS;
    const q = trimmed.toLowerCase();
    return STATE_OPTIONS.filter(
      (opt) =>
        opt.searchText.includes(q) ||
        (q === "ph" && opt.value === "Rivers") ||
        (q === "fct" && opt.value === "Abuja (FCT)")
    );
  }, [trimmed]);

  const hasExactMatch = useMemo(() => {
    if (!trimmed) return true;
    const q = trimmed.toLowerCase();
    return STATE_OPTIONS.some((opt) => opt.value.toLowerCase() === q);
  }, [trimmed]);

  function selectValue(nextVal) {
    onChange?.(nextVal);
    setOpen(false);
    setQuery("");
  }

  const heightCls = size === "sm" ? "h-10 px-3 text-xs sm:h-9" : "h-11 px-3.5 text-xs sm:h-10";

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white text-left font-medium transition-colors focus:outline-none focus-visible:border-[#0D1A3D] focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/10",
          heightCls,
          open
            ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/10"
            : "border-[#DCE3EE] hover:border-[#9EB0C8]"
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <MapPin className="size-3.5 shrink-0 text-[#8494AB]" aria-hidden="true" />
          <span className={value ? "truncate text-[#0D1A3D]" : "truncate text-[#8494AB]"}>
            {value || placeholder}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear state"
              onClick={(e) => {
                e.stopPropagation();
                onChange?.("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  e.preventDefault();
                  onChange?.("");
                }
              }}
              className="rounded-full p-0.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0D1A3D]"
            >
              <X className="size-3" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-3.5 text-[#64748B] transition-transform duration-150",
              open && "rotate-180 text-[#0D1A3D]"
            )}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute inset-x-0 top-full z-[80] mt-1.5 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_18px_40px_-14px_rgba(13,26,61,0.24)]"
        >
          {/* Embedded Search Input */}
          <div className="border-b border-[#EEF2F7] bg-[#FAFBFD] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#8494AB]" />
              <input
                ref={searchInputRef}
                type="search"
                name="state-city-filter"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (filtered.length > 0) {
                      selectValue(filtered[0].value);
                    } else if (trimmed) {
                      selectValue(trimmed);
                    }
                  }
                }}
                placeholder="Search state or capital (e.g. Ibadan, PH)…"
                className="h-8 w-full rounded-lg border border-[#DCE3EE] bg-white pl-8 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none"
              />
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto p-1.5">
            {trimmed && !hasExactMatch && (
              <li className="mb-1">
                <button
                  type="button"
                  onClick={() => selectValue(trimmed)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl bg-[#FEF8EA] px-3 py-2 text-left text-xs font-semibold text-[#8E6514] hover:bg-[#F9ECCB]"
                >
                  <Plus className="size-3.5 shrink-0" />
                  <span className="truncate">Use &ldquo;{trimmed}&rdquo;</span>
                </button>
              </li>
            )}

            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[#64748B]">
                No state matched. Press Enter to use &ldquo;{trimmed}&rdquo;.
              </li>
            ) : (
              filtered.map((opt) => {
                const selected =
                  String(value || "").toLowerCase() === opt.value.toLowerCase();
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => selectValue(opt.value)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors",
                        selected
                          ? "bg-[#EEF2FA] font-semibold text-[#0D1A3D]"
                          : "text-[#334155] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{opt.label}</p>
                        {opt.capital && opt.capital !== opt.label && (
                          <p className="truncate text-[10.5px] text-[#64748B]">
                            {opt.capital} · {opt.region}
                          </p>
                        )}
                      </div>
                      {selected && (
                        <Check className="size-3.5 shrink-0 text-[#0D1A3D]" strokeWidth={2.4} />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
