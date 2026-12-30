"use client";

import Link from "next/link";
import { Search } from "lucide-react";

const QUICK_TERMS = [
  { label: "PatPat", href: "/shop?q=pat+pat" },
  { label: "Ladies Polo", href: "/shop?q=polo" },
  { label: "Night Wears", href: "/shop?q=night+wears" },
  { label: "Jeans", href: "/categories/adult-jeans" },
  { label: "Dresses", href: "/categories/ladies-dresses" },
  { label: "Kids", href: "/categories/kids" },
];

export function MobileQuickSearchBar() {
  function handleOpenSearch() {
    window.dispatchEvent(new CustomEvent("hmd:open-search"));
  }

  return (
    <section
      aria-label="Quick search"
      className="border-b border-gray-200/80 bg-[#FAF9F7] py-3.5 md:hidden"
    >
      <div className="site-container space-y-2.5">
        <button
          type="button"
          onClick={handleOpenSearch}
          className="flex h-11 w-full cursor-pointer touch-manipulation select-none items-center gap-2.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-left text-[13.5px] text-[#64748B] shadow-[0_2px_8px_-4px_rgba(13,26,61,0.12)] transition-[border-color,background-color] active:border-[#0D1A3D] active:bg-[#F5F7FA]"
        >
          <Search className="size-4 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
          <span className="truncate">Search PatPat, ladies polo, night wears...</span>
        </button>

        <div className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-0.5">
          {QUICK_TERMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="inline-flex min-h-8 shrink-0 touch-manipulation select-none items-center whitespace-nowrap rounded-full border border-[#E2E7F0] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors active:bg-[#0D1A3D] active:text-white"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
