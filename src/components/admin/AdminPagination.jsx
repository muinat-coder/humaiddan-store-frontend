"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageList(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis-start");
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < total - 1) pages.push("ellipsis-end");
  pages.push(total);
  return pages;
}

/**
 * Shared mobile-friendly pagination control with ellipsis and Prev/Next arrows.
 * Handles large datasets cleanly without wrapping 20+ page pills on phones.
 */
export function AdminPagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
  const items = buildPageList(safePage, totalPages);

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => onPageChange(Math.max(1, safePage - 1))}
        aria-label="Previous page"
        className="inline-flex size-9 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D] active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-40 sm:size-8"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>

      {items.map((item) => {
        if (typeof item === "string") {
          return (
            <span
              key={item}
              aria-hidden="true"
              className="inline-flex h-9 w-6 items-center justify-center text-xs text-[#94A3B8] sm:h-8 sm:w-5"
            >
              …
            </span>
          );
        }
        const active = item === safePage;
        return (
          <button
            key={item}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={`inline-flex h-9 min-w-9 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full px-2.5 text-xs font-semibold tabular-nums transition-colors active:scale-[0.95] sm:h-8 sm:min-w-8 sm:px-2 ${
              active
                ? "bg-[#0D1A3D] text-white"
                : "text-[#5B6C84] hover:bg-[#E7ECF4] hover:text-[#0D1A3D]"
            }`}
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        disabled={safePage >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
        aria-label="Next page"
        className="inline-flex size-9 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D] active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-40 sm:size-8"
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
