"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const PRICE_RANGES = [
  { id: "all", label: "All Prices", min: 0, max: Infinity },
  { id: "under20", label: "Under ₦20,000", min: 0, max: 19999 },
  { id: "20to35", label: "₦20,000 to ₦35,000", min: 20000, max: 35000 },
  { id: "over35", label: "Above ₦35,000", min: 35001, max: Infinity },
];

export function CatalogBrowser({
  title,
  description,
  eyebrow,
  heroImage = "/images/hero-campaign.jpg",
  products = [],
  categories = [],
  initialCategory = "all",
  initialQuery = "",
  breadcrumbs = [],
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedPrice, setSelectedPrice] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [query, setQuery] = useState(initialQuery);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  const filtered = useMemo(() => {
    const range = PRICE_RANGES.find((r) => r.id === selectedPrice) || PRICE_RANGES[0];
    const q = query.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) return false;
      if (p.retailPrice < range.min || p.retailPrice > range.max) return false;
      if (inStockOnly && p.stockStatus === "Out of Stock") return false;
      if (
        q &&
        !`${p.name} ${p.categoryName} ${p.subcategory} ${p.sku}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") return [...list].sort((a, b) => a.retailPrice - b.retailPrice);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.retailPrice - a.retailPrice);
    if (sortBy === "rating") return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [products, selectedCategory, selectedPrice, inStockOnly, sortBy, query]);

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length };
    for (const p of products) {
      if (p.categorySlug) {
        counts[p.categorySlug] = (counts[p.categorySlug] || 0) + 1;
      }
    }
    return counts;
  }, [products]);

  const priceCounts = useMemo(() => {
    const base =
      selectedCategory === "all"
        ? products
        : products.filter((p) => p.categorySlug === selectedCategory);
    const counts = {};
    for (const range of PRICE_RANGES) {
      counts[range.id] = base.filter(
        (p) => p.retailPrice >= range.min && p.retailPrice <= range.max
      ).length;
    }
    return counts;
  }, [products, selectedCategory]);

  const shown = filtered.slice(0, visibleCount);

  const activeFilterCount =
    (selectedCategory !== initialCategory ? 1 : 0) +
    (selectedPrice !== "all" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  function resetFilters() {
    setSelectedCategory(initialCategory);
    setSelectedPrice("all");
    setInStockOnly(false);
    setQuery("");
  }

  const activeChips = [];
  if (selectedCategory !== initialCategory && selectedCategory !== "all") {
    const cat = categories.find((c) => c.slug === selectedCategory);
    activeChips.push({
      key: "cat",
      label: cat?.name || selectedCategory,
      clear: () => setSelectedCategory(initialCategory),
    });
  }
  if (selectedPrice !== "all") {
    const range = PRICE_RANGES.find((r) => r.id === selectedPrice);
    activeChips.push({
      key: "price",
      label: range?.label || selectedPrice,
      clear: () => setSelectedPrice("all"),
    });
  }
  if (inStockOnly) {
    activeChips.push({
      key: "stock",
      label: "In stock only",
      clear: () => setInStockOnly(false),
    });
  }
  if (query.trim()) {
    activeChips.push({
      key: "q",
      label: `"${query.trim()}"`,
      clear: () => setQuery(""),
    });
  }

  const filterPanel = (
    <div className="space-y-6">
      {categories.length > 0 && initialCategory === "all" && (
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7A2E]">
            Categories
          </h3>
          <nav aria-label="Filter by category" className="mt-2.5 flex flex-col gap-0.5 text-[13.5px]">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`group relative flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                  : "text-gray-600 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
              }`}
            >
              {selectedCategory === "all" && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                />
              )}
              <span className="truncate">All Categories</span>
              <span
                className={`text-[11px] tabular-nums ${
                  selectedCategory === "all"
                    ? "font-semibold text-[#0D1A3D]/70"
                    : "text-gray-400 group-hover:text-gray-600"
                }`}
              >
                {categoryCounts.all || 0}
              </span>
            </button>
            {categories.map((cat) => {
              const isActive = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`group relative flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "text-gray-600 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                    />
                  )}
                  <span className="truncate">{cat.name}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isActive
                        ? "font-semibold text-[#0D1A3D]/70"
                        : "text-gray-400 group-hover:text-gray-600"
                    }`}
                  >
                    {categoryCounts[cat.slug] || 0}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      <div className={categories.length > 0 && initialCategory === "all" ? "border-t border-[#EEF1F5] pt-5" : ""}>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7A2E]">
          Price Range
        </h3>
        <div className="mt-2.5 flex flex-col gap-0.5 text-[13.5px]">
          {PRICE_RANGES.map((range) => {
            const isActive = selectedPrice === range.id;
            return (
              <button
                key={range.id}
                type="button"
                onClick={() => setSelectedPrice(range.id)}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                  isActive
                    ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                    : "text-gray-600 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isActive
                        ? "border-[#0D1A3D] bg-[#0D1A3D]"
                        : "border-gray-300 bg-white group-hover:border-[#0D1A3D]/50"
                    }`}
                  >
                    {isActive && <span className="size-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="truncate">{range.label}</span>
                </span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive
                      ? "font-semibold text-[#0D1A3D]/70"
                      : "text-gray-400 group-hover:text-gray-600"
                  }`}
                >
                  {priceCounts[range.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#EEF1F5] pt-5">
        <button
          type="button"
          role="switch"
          aria-checked={inStockOnly}
          onClick={() => setInStockOnly((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#F6F7FA] px-3.5 py-3 text-left transition-colors hover:bg-[#EEF1F7]"
        >
          <div>
            <p className="text-[13px] font-semibold text-[#0D1A3D]">In stock only</p>
            <p className="text-[11px] text-gray-500">Hide sold-out items</p>
          </div>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${
              inStockOnly ? "bg-[#0D1A3D]" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-0.5 size-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                inStockOnly ? "translate-x-4.5" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow={eyebrow}
        title={title}
        description={description}
        heroImage={heroImage}
        breadcrumbs={breadcrumbs}
      />

      {/* Clean White Quick Category Filter Bar */}
      {categories.length > 0 && initialCategory === "all" && (
        <div className="border-b border-gray-200 bg-white">
          <div className="site-container py-3.5">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`press-scale shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === "all"
                    ? "border-primary-500 bg-primary-500 text-white"
                    : "border-gray-200 bg-[#FAF9F7] text-primary-950 hover:border-primary-400"
                }`}
              >
                All Collections
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`press-scale shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                    selectedCategory === cat.slug
                      ? "border-primary-500 bg-primary-500 text-white"
                      : "border-gray-200 bg-[#FAF9F7] text-primary-950 hover:border-primary-400"
                  }`}
                >
                  {cat.shortLabel || cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Catalog Area */}
      <div className="site-container py-6 md:py-12">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search styles, categories, or SKU"
              className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-500 focus:border-primary-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFilters(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-xs font-bold uppercase tracking-[0.1em] text-primary-500 lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>

            <div className="min-w-[180px] flex-1 sm:flex-none">
              <Select
                id="catalog-sort"
                value={sortBy}
                onValueChange={setSortBy}
                options={[
                  { value: "featured", label: "Sort: Featured" },
                  { value: "price-asc", label: "Price: Low to High" },
                  { value: "price-desc", label: "Price: High to Low" },
                  { value: "rating", label: "Top Rated" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-500 hover:bg-primary-100 cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="size-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 text-xs font-semibold text-secondary-500 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[264px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center justify-between border-b border-[#EEF1F5] px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="size-3.5 text-[#0D1A3D]" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#0D1A3D]">
                    Filters
                  </h2>
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-[#EEF1F7] px-2 py-0.5 text-[10px] font-bold text-[#0D1A3D] tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer text-[11px] font-semibold text-[#9A7A2E] transition-colors hover:text-[#0D1A3D]"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="p-4">{filterPanel}</div>
            </div>
          </aside>

          <div>
            {shown.length === 0 ? (
              <EmptyState
                title="No matching items found"
                description="Try clearing a filter or searching with a broader term."
                actionLabel="Clear Filters"
                onAction={resetFilters}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-7 md:grid-cols-3 xl:gap-x-6 xl:gap-y-8">
                  {shown.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {filtered.length > visibleCount && (
                  <div className="mt-12 flex flex-col items-center gap-3">
                    <p className="text-xs text-gray-600 tabular-nums">
                      Showing {shown.length} of {filtered.length} products
                    </p>
                    <Button
                      variant="outline"
                      shape="rounded"
                      onClick={() => setVisibleCount((prev) => prev + 8)}
                    >
                      Load More Products
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {mobileFilters && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div
            data-state="open"
            className="drawer-backdrop absolute inset-0 bg-primary-950/55 backdrop-blur-[2px]"
            onClick={() => setMobileFilters(false)}
          />
          <aside
            data-state="open"
            className="drawer-panel-left relative z-10 flex h-[100dvh] w-[min(86vw,340px)] flex-col bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between border-b border-gray-300 pb-4">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-primary-500">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilters(false)}
                aria-label="Close filters"
                className="flex size-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{filterPanel}</div>
            <Button
              shape="rounded"
              className="mt-6 w-full"
              onClick={() => setMobileFilters(false)}
            >
              Show {filtered.length} {filtered.length === 1 ? "Result" : "Results"}
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
