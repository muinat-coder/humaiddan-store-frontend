"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Package,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { catalogService, getUnitPriceForRole, resolveStockStatus } from "@/services";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { rankBySmartSearch } from "@/lib/smart-search";

const POPULAR_SEARCHES = [
  "PatPat",
  "Ladies Polo",
  "Night Wears",
  "Children Mix",
  "Adult Jeans",
  "Vintage Shirts",
];

function getStockDot(status = "") {
  const s = String(status).toLowerCase();
  if (s === "out of stock") return "bg-rose-500";
  if (s === "low stock") return "bg-amber-500";
  if (s === "coming soon") return "bg-[#0D1A3D]";
  return "bg-emerald-500";
}

export function GlobalSearchAutocomplete({
  variant = "desktop", // "desktop" | "mobile"
  categories = [],
  value,
  onChange,
  onClose,
  autoFocus = false,
  tabIndex = 0,
}) {
  const router = useRouter();
  const listboxId = useId();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const reqSeqRef = useRef(0);
  const role = useSessionStore((state) => state.role);
  const liveApi = isApiConfigured();

  const [open, setOpen] = useState(variant === "desktop");
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmed = String(value || "").trim();

  // Instant client-side category matching (fuzzy, joined/split & synonym aware)
  const matchedCategories = useMemo(() => {
    if (!trimmed) return [];
    return rankBySmartSearch(categories, trimmed, (c) => [
      c.name || "",
      c.shortLabel || "",
      c.slug || "",
      Array.isArray(c.subcategories) ? c.subcategories.join(" ") : "",
    ]).slice(0, 4);
  }, [categories, trimmed]);

  // Debounced live product search
  useEffect(() => {
    if (!trimmed) {
      setProducts([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        if (liveApi) {
          const res = await adminApi.searchProducts({ q: trimmed, limit: 6 });
          if (reqSeqRef.current !== seq) return;
          const rows = res?.data?.items || res?.data || [];
          setProducts(Array.isArray(rows) ? rows.slice(0, 6) : []);
        } else {
          const all = catalogService.getProducts ? catalogService.getProducts() : [];
          const filtered = rankBySmartSearch(all, trimmed, (p) => [
            p.name || "",
            p.sku || "",
            p.categoryName || "",
            p.subcategory || "",
            Array.isArray(p.tags) ? p.tags.join(" ") : "",
          ]);
          if (reqSeqRef.current !== seq) return;
          setProducts(filtered.slice(0, 6));
        }
      } catch {
        if (reqSeqRef.current === seq) setProducts([]);
      } finally {
        if (reqSeqRef.current === seq) setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [trimmed, liveApi]);

  // Reset highlight when result set changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [products]);

  // Close mobile popover when clicking outside
  useEffect(() => {
    if (variant !== "mobile" || !open) return;
    function onPointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [variant, open]);

  function navigateTo(href) {
    setOpen(false);
    onClose?.();
    router.push(href);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (activeIndex >= 0 && products[activeIndex]) {
      const target = products[activeIndex];
      navigateTo(`/products/${target.slug}`);
      return;
    }
    if (trimmed) {
      navigateTo(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigateTo("/shop");
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (variant === "desktop") onClose?.();
      else setOpen(false);
      return;
    }
    if (!trimmed || products.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((curr) => (curr + 1) % products.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((curr) => (curr <= 0 ? products.length - 1 : curr - 1));
    }
  }

  const isDesktop = variant === "desktop";
  const isOverlay = variant === "overlay";
  const showPanel = isDesktop || isOverlay || open;

  const searchInput = (
    <input
      ref={inputRef}
      autoFocus={autoFocus}
      tabIndex={tabIndex}
      type="search"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      enterKeyHint="search"
      role="combobox"
      aria-label="Search store"
      aria-expanded={showPanel}
      aria-controls={listboxId}
      aria-autocomplete="list"
      aria-activedescendant={
        activeIndex >= 0 && products[activeIndex]
          ? `${listboxId}-opt-${activeIndex}`
          : undefined
      }
      value={value}
      onFocus={() => setOpen(true)}
      onChange={(event) => {
        onChange(event.target.value);
        setOpen(true);
      }}
      onKeyDown={handleKeyDown}
      placeholder={
        isDesktop
          ? "Search PatPat, ladies polo, night wears, jeans, SKU..."
          : isOverlay
            ? "Search PatPat, polo, night wears, SKU..."
            : "Search products, SKU, categories..."
      }
      className={
        isDesktop
          ? "min-w-0 flex-1 bg-transparent text-base text-[#0D1A3D] placeholder:text-[#64748B] focus:outline-none lg:text-sm [&::-webkit-search-cancel-button]:hidden"
          : isOverlay
            ? "h-11 min-w-0 flex-1 rounded-full border border-[#DCE3EE] bg-[#F5F7FA] pl-10 pr-10 text-base text-[#0D1A3D] placeholder:text-[#64748B] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 [&::-webkit-search-cancel-button]:hidden"
            : "h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] pl-10 pr-10 text-base text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 lg:text-sm [&::-webkit-search-cancel-button]:hidden"
      }
    />
  );

  const resultsContent = (
    <>
      {!trimmed ? (
        <div className="space-y-3">
          <p className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#5B6C84]">
            <Sparkles className="size-3 text-[#8E6514]" aria-hidden="true" />
            <span>Popular Searches</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => navigateTo(`/search?q=${encodeURIComponent(term)}`)}
                className="inline-flex min-h-10 cursor-pointer touch-manipulation select-none items-center rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color,transform] active:scale-[0.97] active:bg-[#0D1A3D] active:text-white hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white lg:min-h-8 lg:px-3.5"
              >
                {term}
              </button>
            ))}
          </div>
          {isOverlay && categories.length > 0 && (
            <div className="space-y-2.5 border-t border-[#EDF1F7] pt-4">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#5B6C84]">
                Browse Categories
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.slice(0, 9).map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    onClick={() => {
                      setOpen(false);
                      onClose?.();
                    }}
                    className="flex min-h-11 touch-manipulation select-none items-center gap-2 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] px-3 py-2 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color] active:bg-[#EEF2FA] hover:border-[#0D1A3D]/30"
                  >
                    <Tag className="size-3.5 shrink-0 text-[#8E6514]" aria-hidden="true" />
                    <span className="truncate">{cat.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {matchedCategories.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#5B6C84]">
                Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {matchedCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    onClick={() => {
                      setOpen(false);
                      onClose?.();
                    }}
                    className="inline-flex min-h-10 touch-manipulation select-none items-center gap-1.5 rounded-full border border-[#E6CFA0] bg-[#FEFBF3] px-3.5 text-xs font-semibold text-[#8E6514] transition-[color,background-color,border-color] active:bg-[#0D1A3D] active:text-white hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white lg:min-h-8 lg:px-3"
                  >
                    <Tag className="size-3" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#5B6C84]">
                Products
              </p>
              {loading && (
                <span className="text-[11px] text-[#64748B]">Searching...</span>
              )}
            </div>

            {products.length === 0 && !loading ? (
              <div className="rounded-xl border border-dashed border-[#DCE3EE] bg-[#FAFBFD] px-4 py-6 text-center">
                <p className="text-sm font-semibold text-[#0D1A3D]">
                  No exact matches for &ldquo;{trimmed}&rdquo;
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Try PatPat, ladies polo, night wears, jeans, dresses, or a SKU code.
                </p>
              </div>
            ) : (
              <ul
                className={
                  isDesktop
                    ? "grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
                    : isOverlay
                      ? "grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5"
                      : "divide-y divide-[#EEF2F7]"
                }
              >
                {products.map((product, idx) => {
                  const isActive = idx === activeIndex;
                  const price = getUnitPriceForRole({ ...product, quantity: 1 }, role);
                  const img = product.images?.[0];
                  return (
                    <li
                      key={product.id || product._id || product.slug}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                    >
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => {
                          setOpen(false);
                          onClose?.();
                        }}
                        className={`flex min-h-[68px] touch-manipulation items-center gap-3 rounded-xl p-2.5 transition-colors active:bg-[#EEF2FA] ${
                          isOverlay ? "border border-[#EDF1F7] bg-white" : ""
                        } ${
                          isActive
                            ? "bg-[#EEF2FA] ring-1 ring-inset ring-[#0D1A3D]/20"
                            : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="relative flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                          {img ? (
                            <img
                              src={getCloudinaryUrl(img, "thumb")}
                              alt={product.name}
                              width={44}
                              height={56}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover object-[50%_18%]"
                            />
                          ) : (
                            <Package className="size-4 text-[#94A3B8]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                            {product.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span className="truncate">{product.categoryName}</span>
                            {product.sku && (
                              <>
                                <span>·</span>
                                <span className="font-mono text-[10px] text-[#5B6C84]">
                                  {product.sku}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 tabular-nums">
                            <span className="font-display text-xs font-bold text-[#0D1A3D]">
                              {formatNaira(price)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#64748B]">
                              <span
                                className={`size-1.5 rounded-full ${getStockDot(resolveStockStatus(product))}`}
                              />
                              <span>{resolveStockStatus(product)}</span>
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link
            href={`/search?q=${encodeURIComponent(trimmed)}`}
            onClick={() => {
              setOpen(false);
              onClose?.();
            }}
            className="flex min-h-11 touch-manipulation select-none items-center justify-between rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color] active:bg-[#0D1A3D] active:text-white hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
          >
            <span className="truncate pr-2">View all results for &ldquo;{trimmed}&rdquo;</span>
            <ArrowRight className="size-3.5 shrink-0" />
          </Link>
        </>
      )}
    </>
  );

  if (isOverlay) {
    return (
      <div
        ref={containerRef}
        className="flex h-[100dvh] w-full flex-col bg-white"
      >
        <div className="shrink-0 border-b border-[#E5EBF3] bg-white px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
          <form onSubmit={handleSubmit} role="search" className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="flex size-11 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#0D1A3D] transition-colors active:bg-[#EEF2FA] hover:bg-[#F5F7FA]"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <div className="relative flex min-w-0 flex-1 items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#64748B]"
              />
              {searchInput}
              {loading ? (
                <Loader2
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-[#8E6514]"
                />
              ) : trimmed ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#64748B] active:bg-gray-200 hover:bg-gray-200"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              className="hidden h-11 shrink-0 cursor-pointer touch-manipulation select-none items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-bold uppercase tracking-[0.12em] text-white active:bg-[#162857] sm:inline-flex"
            >
              Search
            </button>
          </form>
        </div>

        <div
          id={listboxId}
          role="listbox"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6"
        >
          <div className="mx-auto max-w-3xl space-y-4">{resultsContent}</div>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={isDesktop ? "w-full" : "relative w-full"}>
      <form
        onSubmit={handleSubmit}
        role="search"
        className={
          isDesktop
            ? "site-container flex items-center gap-3 py-3.5"
            : "relative flex items-center"
        }
      >
        <Search
          aria-hidden="true"
          className={
            isDesktop
              ? "size-4 shrink-0 text-[#5B6C84]"
              : "pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
          }
        />
        {searchInput}

        {loading && (
          <Loader2
            aria-hidden="true"
            className={
              isDesktop
                ? "size-4 shrink-0 animate-spin text-[#8E6514]"
                : "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-[#8E6514]"
            }
          />
        )}

        {trimmed && !loading && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className={
              isDesktop
                ? "cursor-pointer touch-manipulation select-none rounded-full p-1 text-[#64748B] hover:bg-gray-200 hover:text-[#0D1A3D]"
                : "absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-gray-500 active:bg-gray-200 hover:bg-gray-200"
            }
          >
            <X className="size-4" />
          </button>
        )}

        {isDesktop && (
          <>
            <button
              type="submit"
              className="cursor-pointer touch-manipulation select-none rounded-full bg-[#0D1A3D] px-5 py-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#162857]"
            >
              Search
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="cursor-pointer touch-manipulation select-none rounded-full p-1.5 text-gray-600 transition-colors hover:bg-gray-200 hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </button>
          </>
        )}
      </form>

      {/* Autocomplete Results Panel */}
      {showPanel && (
        <div
          id={listboxId}
          role="listbox"
          className={
            isDesktop
              ? "border-t border-[#E5EBF3] bg-white shadow-[0_24px_48px_-24px_rgba(13,26,61,0.22)]"
              : "mt-2 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_16px_38px_-16px_rgba(13,26,61,0.22)]"
          }
        >
          <div
            className={
              isDesktop
                ? "site-container space-y-4 py-4"
                : "max-h-[55dvh] space-y-3 overflow-y-auto overscroll-contain p-3"
            }
          >
            {resultsContent}
          </div>
        </div>
      )}
    </div>
  );
}
