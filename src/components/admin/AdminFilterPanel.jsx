"use client";

import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

/**
 * Shared three-tier admin ledger filter panel matching /admin/payments & /admin/orders:
 * 1. Connected status tab rail (auto-hides zero-count tabs except `all` and the active tab)
 * 2. Search bar (`/` shortcut, Escape/clear) + right-aligned filter controls
 * 3. Quiet `#FAFBFD` summary strip with live counts, removable chips, and optional action
 */
export function AdminFilterPanel({
  ariaLabel = "Filter records",
  tabs = [],
  activeTab,
  onTabChange,
  tabAriaLabel = "Filter status",
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search",
  searchAriaLabel = "Search",
  controls = null,
  summary = null,
  chips = [],
  onClearAll = null,
  rightSlot = null,
  footer = null,
  loading = false,
  className = "",
}) {
  const searchRef = useRef(null);
  const tabListRef = useRef(null);
  const activeTabRef = useRef(null);

  useEffect(() => {
    if (!onSearchChange) return undefined;
    function onKeyDown(e) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        !document.activeElement?.isContentEditable
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSearchChange]);

  useEffect(() => {
    const list = tabListRef.current;
    const active = activeTabRef.current;
    if (!list || !active || list.scrollWidth <= list.clientWidth) return;
    const targetLeft =
      active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [activeTab]);

  const visibleTabs = tabs.filter(
    (tab) =>
      tab.alwaysShow ||
      tab.id === "all" ||
      tab.id === "All" ||
      (Number(tab.count) || 0) > 0 ||
      activeTab === tab.id
  );

  const activeChips = chips.filter(Boolean);
  const showSummaryBar = Boolean(summary) || activeChips.length > 0 || Boolean(rightSlot);

  return (
    <section
      aria-label={ariaLabel}
      className={`min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] ${className}`.trim()}
    >
      {visibleTabs.length > 0 && (
        <div className="relative border-b border-[#E3EAF4] bg-[#F8FAFC]">
          <div
            ref={tabListRef}
            role="tablist"
            aria-label={tabAriaLabel}
            className="flex snap-x items-end gap-1 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 pt-2 touch-pan-x [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
          >
            {visibleTabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={selected ? activeTabRef : null}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange?.(tab.id)}
                  className={`relative -mb-px flex h-10 shrink-0 snap-start cursor-pointer touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-t-xl border px-3 text-[12px] transition-colors active:scale-[0.98] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0D1A3D]/40 sm:h-9 sm:px-3.5 ${
                    selected
                      ? "z-10 border-[#E3EAF4] border-b-white bg-white font-semibold text-[#0D1A3D]"
                      : "border-transparent bg-transparent font-medium text-[#64748B] hover:text-[#0D1A3D]"
                  }`}
                >
                  {tab.dot && (
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${tab.dot} ${
                        selected ? "opacity-100" : "opacity-75"
                      }`}
                    />
                  )}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && tab.count !== null && (
                    <span
                      className={`inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${
                        selected
                          ? "bg-[#0D1A3D] text-white"
                          : "bg-[#E6ECF5] text-[#526379]"
                      }`}
                    >
                      {loading ? "–" : tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#F8FAFC] to-transparent sm:hidden"
          />
        </div>
      )}

      {(onSearchChange || controls) && (
        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
          {onSearchChange && (
            <div className="group/search relative flex min-w-0 flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3.5 size-4 text-[#94A3B8] transition-colors group-focus-within/search:text-[#0D1A3D]"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={searchAriaLabel}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    onSearchChange("");
                    e.currentTarget.blur();
                  }
                }}
                placeholder={searchPlaceholder}
                className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-11 text-base text-[#0D1A3D] transition-colors placeholder:text-[#94A3B8] hover:border-[#C9D4E3] focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:pr-12 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
              />
              {searchValue ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#94A3B8] transition-colors active:scale-95 hover:bg-[#EEF2F7] hover:text-[#0D1A3D] sm:right-2.5 sm:size-6 sm:rounded-md"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 hidden h-5 min-w-5 items-center justify-center rounded border border-[#DCE3EE] bg-white px-1.5 font-mono text-[11px] text-[#64748B] shadow-[0_1px_0_#DCE3EE] sm:inline-flex"
                >
                  /
                </kbd>
              )}
            </div>
          )}

          {controls && (
            <div className="flex w-full min-w-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0">
              {controls}
            </div>
          )}
        </div>
      )}

      {showSummaryBar && (
        <div className="flex flex-col gap-2.5 border-t border-[#EEF2F7] bg-[#FAFBFD] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            {summary && (
              <p className="text-[12.5px] text-[#5B6C84] tabular-nums" aria-live="polite">
                {summary}
              </p>
            )}

            {activeChips.length > 0 && (
              <>
                {summary && (
                  <span aria-hidden="true" className="hidden h-4 w-px bg-[#E3EAF4] sm:block" />
                )}
                <ul className="flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={`Remove filter ${chip.label}`}
                        className="inline-flex h-8 max-w-[220px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3EAF4] bg-white pl-2.5 pr-2 text-xs font-medium text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#C9D4E3] hover:bg-[#F7F9FC] sm:h-7 sm:pr-1.5"
                      >
                        <span className="truncate">{chip.label}</span>
                        <X className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {activeChips.length > 1 && onClearAll && (
                    <li>
                      <button
                        type="button"
                        onClick={onClearAll}
                        className="inline-flex h-8 cursor-pointer items-center px-1.5 text-xs font-semibold text-[#8E6514] underline-offset-4 transition-colors hover:text-[#0D1A3D] hover:underline sm:h-7"
                      >
                        Clear all
                      </button>
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>

          {rightSlot && (
            <div className="flex w-full shrink-0 items-center sm:w-auto sm:self-auto">
              {rightSlot}
            </div>
          )}
        </div>
      )}

      {footer}
    </section>
  );
}
