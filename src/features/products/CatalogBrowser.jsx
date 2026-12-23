"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";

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

  function resetFilters() {
    setSelectedCategory(initialCategory);
    setSelectedSize("all");
    setSelectedPrice("all");
    setInStockOnly(false);
    setQuery("");
  }

  const filterPanel = (
    <div className="space-y-7">
      {categories.length > 0 && initialCategory === "all" && (
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
            Category
          </h3>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`text-left transition-colors cursor-pointer ${
                selectedCategory === "all" ? "font-semibold text-primary-500" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              All Departments
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`text-left transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? "font-semibold text-primary-500"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
          Price Range
        </h3>
        <div className="mt-3 flex flex-col gap-2 text-sm">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              onClick={() => setSelectedPrice(range.id)}
              className={`text-left transition-colors cursor-pointer ${
                selectedPrice === range.id
                  ? "font-semibold text-primary-500"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
          Size
        </h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSize("all")}
            className={`border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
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
              className={`border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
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

      <label className="flex items-center gap-2.5 text-sm text-gray-900 cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(event) => setInStockOnly(event.target.checked)}
          className="h-4 w-4 accent-primary-500"
        />
        <span>In stock only</span>
      </label>

      <button
        type="button"
        onClick={resetFilters}
        className="text-xs font-bold uppercase tracking-[0.12em] text-secondary-500 underline underline-offset-4 cursor-pointer"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="site-container py-10 md:py-14">
      {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}

      <div className="mt-5 flex flex-col justify-between gap-5 border-b border-gray-300 pb-8 md:flex-row md:items-end">
        <div>
          <h1 className="display-heading text-[clamp(2.2rem,4.6vw,4rem)] text-primary-500">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-600 sm:text-base">
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilters(true)}
            className="inline-flex h-10 items-center gap-2 border border-gray-300 px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-primary-500 lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
          </button>

          <span className="text-xs text-gray-600 tabular-nums">
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
          </span>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="h-10 border border-gray-300 bg-white px-3 text-xs font-semibold text-primary-500 focus:border-primary-500 focus:outline-none cursor-pointer"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">{filterPanel}</aside>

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
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
                {shown.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {filtered.length > visibleCount && (
                <div className="mt-12 text-center">
                  <Button
                    variant="outline"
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

      {mobileFilters && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Filter products">
          <div
            className="absolute inset-0 bg-primary-900/50"
            onClick={() => setMobileFilters(false)}
          />
          <aside className="relative z-10 flex h-full w-[min(86vw,320px)] flex-col bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b border-gray-300 pb-4">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-primary-500">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilters(false)}
                aria-label="Close filters"
                className="p-1 text-gray-600 hover:text-gray-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{filterPanel}</div>
            <Button className="mt-6 w-full" onClick={() => setMobileFilters(false)}>
              Show {filtered.length} Results
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
