"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const SIZES = ["4Y", "6Y", "8Y", "10Y", "12Y", "S", "M", "L", "XL", "XXL", "EU 38", "EU 39", "EU 40", "EU 42", "One Size"];
const PRICE_RANGES = [
  { id: "all", label: "All Prices", min: 0, max: Infinity },
  { id: "under20", label: "Under ₦20,000", min: 0, max: 19999 },
  { id: "20to35", label: "₦20,000 to ₦35,000", min: 20000, max: 35000 },
  { id: "over35", label: "Above ₦35,000", min: 35001, max: Infinity },
];

export function CatalogBrowser({
  title,
  description,
  products = [],
  categories = [],
  initialCategory = "all",
  initialQuery = "",
  breadcrumbs = [],
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSize, setSelectedSize] = useState("all");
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
      if (selectedSize !== "all" && !p.sizes?.includes(selectedSize)) return false;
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
  }, [products, selectedCategory, selectedSize, selectedPrice, inStockOnly, sortBy, query]);

  const shown = filtered.slice(0, visibleCount);

  const activeFilterCount =
    (selectedCategory !== initialCategory ? 1 : 0) +
    (selectedSize !== "all" ? 1 : 0) +
    (selectedPrice !== "all" ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  function resetFilters() {
    setSelectedCategory(initialCategory);
    setSelectedSize("all");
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
  if (selectedSize !== "all") {
    activeChips.push({
      key: "size",
      label: `Size: ${selectedSize}`,
      clear: () => setSelectedSize("all"),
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
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
            Category
          </h3>
          <div className="mt-3 flex flex-col gap-1 text-sm">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-primary-50 font-semibold text-primary-500"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "bg-primary-50 font-semibold text-primary-500"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-gray-200 pt-5">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
          Price Range
        </h3>
        <div className="mt-3 flex flex-col gap-1 text-sm">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              onClick={() => setSelectedPrice(range.id)}
              className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                selectedPrice === range.id
                  ? "bg-primary-50 font-semibold text-primary-500"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-200 pt-5">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
          Size
        </h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSize("all")}
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              selectedSize === "all"
                ? "border-primary-500 bg-primary-500 text-white"
                : "border-gray-300 bg-white text-gray-900 hover:border-primary-500"
            }`}
          >
            All
          </button>
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                selectedSize === size
                  ? "border-primary-500 bg-primary-500 text-white"
                  : "border-gray-300 bg-white text-gray-900 hover:border-primary-500"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2.5 border-t border-gray-200 pt-5 text-sm font-medium text-gray-900 cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(event) => setInStockOnly(event.target.checked)}
          className="size-4 rounded accent-primary-500"
        />
        <span>In stock only</span>
      </label>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-bold uppercase tracking-[0.12em] text-secondary-500 underline underline-offset-4 hover:text-primary-500 cursor-pointer"
        >
          Reset all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-gray-50">
      {/* Editorial Header Band */}
      <div className="border-b border-gray-300 bg-gray-100">
        <div className="site-container py-8 md:py-12">
          {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
          <div className="fade-up-soft mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="display-heading text-[clamp(2.1rem,4.4vw,3.8rem)] text-primary-500">
                {title}
              </h1>
              {description && (
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-gray-600 sm:text-base">
                  {description}
                </p>
              )}
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary-500 tabular-nums">
              {filtered.length} {filtered.length === 1 ? "item" : "items"}
            </span>
          </div>

          {/* Quick Category Pills */}
          {categories.length > 0 && initialCategory === "all" && (
            <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1 sm:mt-6">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`press-scale shrink-0 rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer ${
                  selectedCategory === "all"
                    ? "border-primary-500 bg-primary-500 text-white"
                    : "border-gray-300 bg-white text-primary-500 hover:border-primary-500"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`press-scale shrink-0 rounded-full border px-4 py-2 text-xs font-semibold cursor-pointer ${
                    selectedCategory === cat.slug
                      ? "border-primary-500 bg-primary-500 text-white"
                      : "border-gray-300 bg-white text-primary-500 hover:border-primary-500"
                  }`}
                >
                  {cat.shortLabel || cat.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Catalog Area */}
      <div className="site-container py-8 md:py-12">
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

        <div className="mt-8 grid gap-8 lg:grid-cols-[248px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-xl border border-gray-300 bg-white p-5">
              {filterPanel}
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
                <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-3">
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
