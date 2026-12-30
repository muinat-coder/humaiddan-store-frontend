"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { matchesSmartSearch, scoreSmartSearch } from "@/lib/smart-search";
import { getUnitPriceForRole, resolveStockStatus } from "@/services";
import { useSessionStore } from "@/store/useSessionStore";
import { ProductCard } from "@/components/storefront/ProductCard";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const INITIAL_VISIBLE = 12;
const LOAD_MORE_STEP = 8;

function roundNice(value, step) {
  return Math.round(value / step) * step;
}

function buildDynamicPriceRanges(pricesList = []) {
  const prices = pricesList.filter((v) => v > 0).sort((a, b) => a - b);
  if (prices.length < 3) return [];

  const minP = prices[0];
  const maxP = prices[prices.length - 1];
  const span = maxP - minP;
  if (span <= 0) return [];

  const step = span <= 15000 ? 1000 : span <= 60000 ? 5000 : 10000;
  let low = roundNice(prices[Math.floor((prices.length - 1) * 0.33)], step);
  let high = roundNice(prices[Math.floor((prices.length - 1) * 0.67)], step);

  if (low <= minP || high >= maxP || low >= high) {
    const fineStep = span <= 6000 ? 500 : 1000;
    low = roundNice(minP + span / 3, fineStep);
    high = roundNice(minP + (span * 2) / 3, fineStep);
  }

  if (low <= minP || high >= maxP || low >= high) {
    return [];
  }

  return [
    {
      id: "under",
      label: `Under ${formatNaira(low)}`,
      min: 0,
      max: low - 1,
    },
    {
      id: "between",
      label: `${formatNaira(low)} - ${formatNaira(high)}`,
      min: low,
      max: high,
    },
    {
      id: "above",
      label: `Above ${formatNaira(high)}`,
      min: high + 1,
      max: Infinity,
    },
  ];
}

function getNewestTimestamp(product) {
  const raw = product?.createdAt || product?.updatedAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

function FilterAccordion({ title, open, onToggle, activeBadge = false, action = null, divider = true, children }) {
  return (
    <div className={divider ? "border-t border-gray-200/80 pt-4" : ""}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="group flex flex-1 cursor-pointer items-center justify-between gap-2 py-1 text-left"
        >
          <span className="flex items-center gap-2">
            <span className="font-display text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#0D1A3D]">
              {title}
            </span>
            {activeBadge && !open && (
              <span
                aria-label="Filter active"
                className="size-1.5 rounded-full bg-[#C9A24B]"
              />
            )}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 text-gray-400 transition-transform duration-200 group-hover:text-[#0D1A3D] ${
              open ? "rotate-180 text-[#0D1A3D]" : ""
            }`}
            strokeWidth={2}
          />
        </button>
        {action && open ? <div className="shrink-0 pl-1">{action}</div> : null}
      </div>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function CatalogBrowser({
  title,
  description,
  eyebrow,
  heroImage = "/images/hero-campaign.webp",
  products = [],
  categories = [],
  initialCategory = "all",
  initialQuery = "",
  breadcrumbs = [],
}) {
  const role = useSessionStore((state) => state.role);
  const getPrice = useCallback(
    (product) => Number(getUnitPriceForRole(product, role)) || Number(product?.retailPrice) || 0,
    [role]
  );

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedUnit, setSelectedUnit] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [selectedHighlight, setSelectedHighlight] = useState("all");
  const [selectedBundleSize, setSelectedBundleSize] = useState("all");
  const [selectedPrice, setSelectedPrice] = useState("all");
  const [customMin, setCustomMin] = useState("");
  const [customMax, setCustomMax] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [query, setQuery] = useState(initialQuery);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [urlHydrated, setUrlHydrated] = useState(false);
  const [drawerDragX, setDrawerDragX] = useState(0);
  const touchStartRef = useRef(null);

  // Collapsible accordion state
  const [openSections, setOpenSections] = useState({
    unit: true,
    categories: true,
    price: true,
    tags: true,
    highlights: false,
    bundleSize: false,
    availability: true,
  });

  function toggleSection(key) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const readParamsFromUrl = useCallback(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);

    const cat = params.get("category");
    if (cat && initialCategory === "all") setSelectedCategory(cat);
    else setSelectedCategory(initialCategory);

    const unitParam = String(params.get("unit") || "").toLowerCase();
    setSelectedUnit(
      ["piece", "bundle", "bale"].includes(unitParam) ? unitParam : "all"
    );
    setSelectedTag(params.get("tag") || "all");
    setSelectedHighlight(params.get("highlight") || "all");
    setSelectedBundleSize(params.get("pack") || "all");

    const priceParam = params.get("price");
    setSelectedPrice(
      priceParam && ["under", "between", "above"].includes(priceParam)
        ? priceParam
        : "all"
    );

    setCustomMin(params.get("min") || "");
    setCustomMax(params.get("max") || "");
    setInStockOnly(params.get("stock") === "1");

    const sortParam = params.get("sort");
    setSortBy(
      sortParam && ["featured", "newest", "price-asc", "price-desc", "rating"].includes(sortParam)
        ? sortParam
        : "featured"
    );

    const qParam = params.get("q");
    if (qParam !== null) setQuery(qParam);
    else setQuery(initialQuery);
  }, [initialCategory, initialQuery]);

  // Hydrate initial filter state from URL query params (safe for SSG, zero Suspense needed)
  useEffect(() => {
    readParamsFromUrl();
    setUrlHydrated(true);

    const onPopState = () => readParamsFromUrl();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [readParamsFromUrl]);

  // Sync active filters back into the URL query string for shareability & refresh persistence
  useEffect(() => {
    if (!urlHydrated || typeof window === "undefined") return;

    const params = new URLSearchParams();
    if (initialCategory === "all" && selectedCategory !== "all") {
      params.set("category", selectedCategory);
    }
    if (selectedUnit !== "all") params.set("unit", selectedUnit);
    if (selectedTag !== "all") params.set("tag", selectedTag);
    if (selectedHighlight !== "all") params.set("highlight", selectedHighlight);
    if (selectedBundleSize !== "all") params.set("pack", selectedBundleSize);
    if (customMin !== "") params.set("min", customMin);
    if (customMax !== "") params.set("max", customMax);
    if (customMin === "" && customMax === "" && selectedPrice !== "all") {
      params.set("price", selectedPrice);
    }
    if (inStockOnly) params.set("stock", "1");
    if (sortBy !== "featured") params.set("sort", sortBy);
    if (query.trim()) params.set("q", query.trim());

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [
    urlHydrated,
    initialCategory,
    selectedCategory,
    selectedUnit,
    selectedTag,
    selectedHighlight,
    selectedBundleSize,
    selectedPrice,
    customMin,
    customMax,
    inStockOnly,
    sortBy,
    query,
  ]);

  // Reset Load More pagination whenever any filter, search, or sort changes
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [
    selectedCategory,
    selectedTag,
    selectedHighlight,
    selectedBundleSize,
    selectedPrice,
    customMin,
    customMax,
    inStockOnly,
    sortBy,
    query,
    role,
  ]);

  // Lock body scroll & close mobile filter drawer on Escape
  useEffect(() => {
    if (!mobileFilters) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileFilters(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileFilters]);

  const scopedProducts = useMemo(
    () =>
      selectedCategory === "all"
        ? products
        : products.filter((p) => p.categorySlug === selectedCategory),
    [products, selectedCategory]
  );

  // Exact unique sorted prices of products currently on the page (scoped to
  // category, unit, tag, and search - excluding only the price filter itself).
  const availablePrices = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchProducts = scopedProducts.filter((p) => {
      if (selectedUnit !== "all") {
        const u = String(p.unitType || "bundle").toLowerCase();
        if (u !== selectedUnit) return false;
      }
      if (
        selectedTag !== "all" &&
        !(
          Array.isArray(p.tags) &&
          p.tags.some((t) => String(t || "").trim().toLowerCase() === selectedTag.toLowerCase())
        )
      ) {
        return false;
      }
      if (q) {
        if (
          !matchesSmartSearch(
            [
              p.name,
              p.sku,
              p.categoryName,
              p.subcategory,
              Array.isArray(p.tags) ? p.tags.join(" ") : "",
            ],
            q
          )
        ) {
          return false;
        }
      }
      return true;
    });
    const source = matchProducts.length ? matchProducts : scopedProducts.length ? scopedProducts : products;
    const unique = new Set();
    for (const p of source) {
      const val = getPrice(p);
      if (val > 0) unique.add(val);
    }
    return Array.from(unique).sort((a, b) => a - b);
  }, [scopedProducts, products, selectedUnit, selectedTag, query, getPrice]);

  // Scope slider bounds to the exact min & max prices present on the page
  const priceBounds = useMemo(() => {
    if (!availablePrices.length) return { min: 0, max: 60000 };
    return {
      min: availablePrices[0],
      max: availablePrices[availablePrices.length - 1],
    };
  }, [availablePrices]);

  // Compute 3 dynamic balanced tiers (Under / In-between / Above) from role-aware prices
  const dynamicPriceRanges = useMemo(() => {
    const scopedPrices = scopedProducts.map((p) => getPrice(p));
    const fromScoped = buildDynamicPriceRanges(scopedPrices);
    if (fromScoped.length === 3) return fromScoped;
    return buildDynamicPriceRanges(products.map((p) => getPrice(p)));
  }, [scopedProducts, products, getPrice]);

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length };
    for (const p of products) {
      if (p.categorySlug) {
        counts[p.categorySlug] = (counts[p.categorySlug] || 0) + 1;
      }
    }
    return counts;
  }, [products]);

  // Available tags within the active category scope
  const tagCounts = useMemo(() => {
    const map = new Map();
    for (const p of scopedProducts) {
      if (!Array.isArray(p.tags)) continue;
      for (const raw of p.tags) {
        const tag = String(raw || "").trim();
        if (!tag) continue;
        const key = tag.toLowerCase();
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { key, label: tag, count: 1 });
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );
  }, [scopedProducts]);

  // Wholesale-useful highlight badges (New Arrival, Best Seller, Sale, Coming Soon)
  const highlightCounts = useMemo(() => {
    const map = new Map();
    for (const p of scopedProducts) {
      const labels = new Set();
      if (p.badge && String(p.badge).trim()) labels.add(String(p.badge).trim());
      if (resolveStockStatus(p) === "Coming Soon") labels.add("Coming Soon");
      for (const label of labels) {
        const key = label.toLowerCase();
        const existing = map.get(key);
        if (existing) existing.count += 1;
        else map.set(key, { key, label, count: 1 });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );
  }, [scopedProducts]);

  // Counts per selling unit (Piece | Bundle | Bale) within scoped category
  const unitCounts = useMemo(() => {
    const counts = { piece: 0, bundle: 0, bale: 0 };
    for (const p of scopedProducts) {
      const u = String(p.unitType || "bundle").toLowerCase();
      if (u === "piece") counts.piece += 1;
      else if (u === "bale") counts.bale += 1;
      else counts.bundle += 1;
    }
    return counts;
  }, [scopedProducts]);

  // Distinct bundle sizes (only from products sold by bundle; auto-shows when > 1 pack size)
  const bundleSizeCounts = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (String(p.unitType || "bundle").toLowerCase() !== "bundle") continue;
      const size = Number(p.bundleSize);
      if (!Number.isFinite(size) || size <= 1) continue;
      map.set(size, (map.get(size) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [products]);

  // Clear scoped filters if they don't exist in the newly selected category
  useEffect(() => {
    if (
      selectedTag !== "all" &&
      !tagCounts.some((t) => t.key === selectedTag.toLowerCase())
    ) {
      setSelectedTag("all");
    }
  }, [selectedTag, tagCounts]);

  useEffect(() => {
    if (
      selectedHighlight !== "all" &&
      !highlightCounts.some((h) => h.key === selectedHighlight.toLowerCase())
    ) {
      setSelectedHighlight("all");
    }
  }, [selectedHighlight, highlightCounts]);

  const selectedRangeObj = dynamicPriceRanges.find((r) => r.id === selectedPrice);
  const hasCustomRange = customMin !== "" || customMax !== "";
  const effectiveMin = hasCustomRange
    ? customMin === ""
      ? priceBounds.min
      : Math.min(priceBounds.max, Math.max(priceBounds.min, Number(customMin) || priceBounds.min))
    : selectedRangeObj
      ? Math.max(priceBounds.min, selectedRangeObj.min)
      : priceBounds.min;

  const effectiveMax = hasCustomRange
    ? customMax === ""
      ? priceBounds.max
      : Math.min(priceBounds.max, Math.max(effectiveMin, Number(customMax) || priceBounds.max))
    : selectedRangeObj
      ? Math.min(priceBounds.max, selectedRangeObj.max)
      : priceBounds.max;

  // Keep custom price bounds clamped inside the current page's real min/max
  useEffect(() => {
    if (customMin !== "") {
      const n = Number(customMin);
      if (Number.isFinite(n) && (n < priceBounds.min || n > priceBounds.max)) {
        const clamped = Math.min(priceBounds.max, Math.max(priceBounds.min, n));
        setCustomMin(clamped === priceBounds.min ? "" : String(clamped));
      }
    }
    if (customMax !== "") {
      const n = Number(customMax);
      if (Number.isFinite(n) && (n > priceBounds.max || n < priceBounds.min)) {
        const clamped = Math.max(priceBounds.min, Math.min(priceBounds.max, n));
        setCustomMax(clamped === priceBounds.max ? "" : String(clamped));
      }
    }
  }, [priceBounds.min, priceBounds.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const range = dynamicPriceRanges.find((r) => r.id === selectedPrice);
    const q = query.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) return false;
      if (
        selectedTag !== "all" &&
        !(
          Array.isArray(p.tags) &&
          p.tags.some((t) => String(t || "").trim().toLowerCase() === selectedTag.toLowerCase())
        )
      ) {
        return false;
      }
      if (selectedHighlight !== "all") {
        const target = selectedHighlight.toLowerCase();
        const matchesBadge = String(p.badge || "").trim().toLowerCase() === target;
        const matchesComingSoon =
          target === "coming soon" && resolveStockStatus(p) === "Coming Soon";
        if (!matchesBadge && !matchesComingSoon) return false;
      }
      if (
        selectedUnit !== "all" &&
        String(p.unitType || "bundle").toLowerCase() !== selectedUnit
      ) {
        return false;
      }
      if (
        selectedBundleSize !== "all" &&
        (String(p.unitType || "bundle").toLowerCase() !== "bundle" ||
          Number(p.bundleSize) !== Number(selectedBundleSize))
      ) {
        return false;
      }
      const price = getPrice(p);
      if (hasCustomRange) {
        if (customMin !== "" && price < Number(customMin)) return false;
        if (customMax !== "" && price > Number(customMax)) return false;
      } else if (range && (price < range.min || price > range.max)) {
        return false;
      }
      if (inStockOnly && resolveStockStatus(p) === "Out of Stock") return false;
      if (
        q &&
        !matchesSmartSearch(
          [
            p.name,
            p.sku,
            p.categoryName,
            p.subcategory,
            Array.isArray(p.tags) ? p.tags.join(" ") : "",
          ],
          q
        )
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "newest") {
      return [...list].sort((a, b) => {
        const diff = getNewestTimestamp(b) - getNewestTimestamp(a);
        if (diff !== 0) return diff;
        return String(b.id || "").localeCompare(String(a.id || ""));
      });
    }
    if (sortBy === "price-asc") return [...list].sort((a, b) => getPrice(a) - getPrice(b));
    if (sortBy === "price-desc") return [...list].sort((a, b) => getPrice(b) - getPrice(a));
    if (sortBy === "rating") return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (q) {
      return [...list].sort((a, b) => {
        const sa = scoreSmartSearch(
          [a.name, a.sku, a.categoryName, a.subcategory, Array.isArray(a.tags) ? a.tags.join(" ") : ""],
          q
        );
        const sb = scoreSmartSearch(
          [b.name, b.sku, b.categoryName, b.subcategory, Array.isArray(b.tags) ? b.tags.join(" ") : ""],
          q
        );
        return sb - sa;
      });
    }
    return list;
  }, [
    products,
    dynamicPriceRanges,
    selectedCategory,
    selectedUnit,
    selectedTag,
    selectedHighlight,
    selectedBundleSize,
    selectedPrice,
    hasCustomRange,
    customMin,
    customMax,
    inStockOnly,
    sortBy,
    query,
    getPrice,
  ]);

  const priceCounts = useMemo(() => {
    const counts = {};
    for (const range of dynamicPriceRanges) {
      counts[range.id] = scopedProducts.filter((p) => {
        const price = getPrice(p);
        return price >= range.min && price <= range.max;
      }).length;
    }
    return counts;
  }, [scopedProducts, dynamicPriceRanges, getPrice]);

  const shown = filtered.slice(0, visibleCount);

  const isPriceFiltered = selectedPrice !== "all" || hasCustomRange;
  const activeFilterCount =
    (selectedCategory !== initialCategory ? 1 : 0) +
    (selectedUnit !== "all" ? 1 : 0) +
    (selectedTag !== "all" ? 1 : 0) +
    (selectedHighlight !== "all" ? 1 : 0) +
    (selectedBundleSize !== "all" ? 1 : 0) +
    (isPriceFiltered ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const rolePriceNote =
    role === "premium_wholesale"
      ? "Premium Distributor pricing"
      : role === "wholesale"
        ? "Distributor pricing"
        : "";

  function resetFilters() {
    setSelectedCategory(initialCategory);
    setSelectedUnit("all");
    setSelectedTag("all");
    setSelectedHighlight("all");
    setSelectedBundleSize("all");
    setSelectedPrice("all");
    setCustomMin("");
    setCustomMax("");
    setInStockOnly(false);
    setQuery("");
  }

  function applyPresetPrice(id) {
    setSelectedPrice(id);
    setCustomMin("");
    setCustomMax("");
  }

  function handleCategoryChange(slug) {
    setSelectedCategory(slug);
    setCustomMin("");
    setCustomMax("");
  }

  function handleDrawerTouchStart(event) {
    if (event.touches.length !== 1) return;
    const t = event.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, locked: null };
  }

  function handleDrawerTouchMove(event) {
    const start = touchStartRef.current;
    if (!start || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (start.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.locked = Math.abs(dx) > Math.abs(dy) && dx < 0 ? "x" : "y";
    }
    if (start.locked !== "x") return;

    setDrawerDragX(Math.min(0, dx));
  }

  function handleDrawerTouchEnd() {
    const shouldClose = drawerDragX < -72;
    touchStartRef.current = null;
    setDrawerDragX(0);
    if (shouldClose) setMobileFilters(false);
  }

  const activeChips = [];
  if (selectedCategory !== initialCategory && selectedCategory !== "all") {
    const cat = categories.find((c) => c.slug === selectedCategory);
    activeChips.push({
      key: "cat",
      label: cat?.name || selectedCategory,
      clear: () => handleCategoryChange(initialCategory),
    });
  }
  if (selectedUnit !== "all") {
    const unitLabels = { piece: "Pieces", bundle: "Bundles", bale: "Bales" };
    activeChips.push({
      key: "unit",
      label: unitLabels[selectedUnit] || selectedUnit,
      clear: () => setSelectedUnit("all"),
    });
  }
  if (selectedTag !== "all") {
    const match = tagCounts.find((t) => t.key === selectedTag.toLowerCase());
    activeChips.push({
      key: "tag",
      label: match?.label || selectedTag,
      clear: () => setSelectedTag("all"),
    });
  }
  if (selectedHighlight !== "all") {
    const match = highlightCounts.find((h) => h.key === selectedHighlight.toLowerCase());
    activeChips.push({
      key: "highlight",
      label: match?.label || selectedHighlight,
      clear: () => setSelectedHighlight("all"),
    });
  }
  if (selectedBundleSize !== "all") {
    activeChips.push({
      key: "pack",
      label: `${selectedBundleSize} pcs / bundle`,
      clear: () => setSelectedBundleSize("all"),
    });
  }
  if (hasCustomRange) {
    const minLabel =
      customMin !== "" ? formatNaira(Number(customMin)) : formatNaira(priceBounds.min);
    const maxLabel =
      customMax !== "" ? formatNaira(Number(customMax)) : formatNaira(priceBounds.max);
    activeChips.push({
      key: "price",
      label: `${minLabel} - ${maxLabel}`,
      clear: () => applyPresetPrice("all"),
    });
  } else if (selectedPrice !== "all") {
    const range = dynamicPriceRanges.find((r) => r.id === selectedPrice);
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

  const clampedMin = Math.min(Math.max(effectiveMin, priceBounds.min), priceBounds.max);
  const clampedMax = Math.min(Math.max(effectiveMax, clampedMin), priceBounds.max);

  // Snap slider thumbs to real price indices so shifting either thumb always matches >= 1 product
  const maxPriceIdx = Math.max(0, availablePrices.length - 1);
  const minSliderIdx = useMemo(() => {
    if (availablePrices.length <= 1) return 0;
    const idx = availablePrices.findIndex((p) => p >= clampedMin);
    return idx === -1 ? maxPriceIdx : idx;
  }, [availablePrices, clampedMin, maxPriceIdx]);
  const maxSliderIdx = useMemo(() => {
    if (availablePrices.length <= 1) return 0;
    let found = 0;
    for (let i = availablePrices.length - 1; i >= 0; i -= 1) {
      if (availablePrices[i] <= clampedMax) {
        found = i;
        break;
      }
    }
    return Math.max(minSliderIdx, found);
  }, [availablePrices, clampedMax, minSliderIdx]);
  const sliderLeftPct = maxPriceIdx > 0 ? (minSliderIdx / maxPriceIdx) * 100 : 0;
  const sliderRightPct = maxPriceIdx > 0 ? 100 - (maxSliderIdx / maxPriceIdx) * 100 : 0;

  const filterPanel = (
    <div className="space-y-4">
      {/* 0. Selling Unit (Piece | Bundle | Bale) */}
      <FilterAccordion
        title="Selling Unit"
        open={openSections.unit}
        onToggle={() => toggleSection("unit")}
        activeBadge={selectedUnit !== "all"}
        divider={false}
        action={
          selectedUnit !== "all" ? (
            <button
              type="button"
              onClick={() => setSelectedUnit("all")}
              className="cursor-pointer text-[11.5px] font-semibold text-[#8C6A1D] underline underline-offset-2 transition-colors hover:text-[#0D1A3D]"
            >
              Reset
            </button>
          ) : null
        }
      >
        <nav aria-label="Filter by selling unit" className="flex flex-col gap-0.5">
          {[
            {
              id: "all",
              label: "All Units",
              count: unitCounts.piece + unitCounts.bundle + unitCounts.bale,
            },
            { id: "piece", label: "Piece", count: unitCounts.piece },
            { id: "bundle", label: "Bundle", count: unitCounts.bundle },
            { id: "bale", label: "Bale", count: unitCounts.bale },
          ]
            .filter((opt) => opt.id === "all" || opt.count > 0 || selectedUnit === opt.id)
            .map((opt) => {
            const isActive = selectedUnit === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setSelectedUnit(opt.id === "all" ? "all" : isActive ? "all" : opt.id)
                }
                className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] leading-snug tracking-[-0.005em] transition-colors ${
                  isActive
                    ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                    : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                  />
                )}
                <span className="truncate">{opt.label}</span>
                <span
                  className={`text-[12px] tabular-nums ${
                    isActive
                      ? "font-semibold text-[#0D1A3D]/70"
                      : "font-normal text-gray-400 group-hover:text-gray-600"
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </nav>
      </FilterAccordion>

      {/* 1. Categories */}
      {categories.length > 0 && initialCategory === "all" && (
        <FilterAccordion
          title="Categories"
          open={openSections.categories}
          onToggle={() => toggleSection("categories")}
          activeBadge={selectedCategory !== "all"}
          divider={true}
        >
          <nav aria-label="Filter by category" className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] leading-snug tracking-[-0.005em] transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                  : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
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
                className={`text-[12px] tabular-nums ${
                  selectedCategory === "all"
                    ? "font-semibold text-[#0D1A3D]/70"
                    : "font-normal text-gray-400 group-hover:text-gray-600"
                }`}
              >
                {categoryCounts.all || 0}
              </span>
            </button>
            {categories
              .filter((cat) => (categoryCounts[cat.slug] || 0) > 0 || selectedCategory === cat.slug)
              .map((cat) => {
              const isActive = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] leading-snug tracking-[-0.005em] transition-colors ${
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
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
                    className={`text-[12px] tabular-nums ${
                      isActive
                        ? "font-semibold text-[#0D1A3D]/70"
                        : "font-normal text-gray-400 group-hover:text-gray-600"
                    }`}
                  >
                    {categoryCounts[cat.slug] || 0}
                  </span>
                </button>
              );
            })}
          </nav>
        </FilterAccordion>
      )}

      {/* 2. Price Range */}
      <FilterAccordion
        title="Price Range"
        open={openSections.price}
        onToggle={() => toggleSection("price")}
        activeBadge={isPriceFiltered}
        divider={categories.length > 0 && initialCategory === "all"}
        action={
          isPriceFiltered ? (
            <button
              type="button"
              onClick={() => applyPresetPrice("all")}
              className="cursor-pointer text-[11.5px] font-semibold text-[#8C6A1D] underline underline-offset-2 transition-colors hover:text-[#0D1A3D]"
            >
              Reset
            </button>
          ) : null
        }
      >
        {rolePriceNote && (
          <p className="mb-2.5 text-[12px] font-medium text-primary-500/80">
            {rolePriceNote}
          </p>
        )}

        {/* Dual-Handle Price Slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between font-display text-[13px] font-semibold text-[#0D1A3D] tabular-nums">
            <span>{formatNaira(clampedMin)}</span>
            <span className="text-gray-400">-</span>
            <span>{formatNaira(clampedMax)}</span>
          </div>

          {availablePrices.length > 1 ? (
            <div className="relative flex h-6 items-center">
              <div className="h-1.5 w-full rounded-full bg-[#E3EAF4]" />
              <div
                className="absolute h-1.5 rounded-full bg-[#0D1A3D]"
                style={{
                  left: `${sliderLeftPct}%`,
                  right: `${sliderRightPct}%`,
                }}
              />
              <input
                type="range"
                aria-label="Minimum price"
                aria-valuemin={priceBounds.min}
                aria-valuemax={priceBounds.max}
                aria-valuenow={clampedMin}
                aria-valuetext={formatNaira(clampedMin)}
                min={0}
                max={maxPriceIdx}
                step={1}
                value={minSliderIdx}
                onChange={(e) => {
                  const nextIdx = Math.min(Number(e.target.value), maxSliderIdx);
                  const nextMin = availablePrices[nextIdx] ?? priceBounds.min;
                  const keptMax = availablePrices[maxSliderIdx] ?? priceBounds.max;
                  setSelectedPrice("all");
                  setCustomMin(nextIdx === 0 && maxSliderIdx === maxPriceIdx ? "" : String(nextMin));
                  setCustomMax(nextIdx === 0 && maxSliderIdx === maxPriceIdx ? "" : String(keptMax));
                }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#0D1A3D] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#0D1A3D] [&::-moz-range-thumb]:bg-white"
              />
              <input
                type="range"
                aria-label="Maximum price"
                aria-valuemin={priceBounds.min}
                aria-valuemax={priceBounds.max}
                aria-valuenow={clampedMax}
                aria-valuetext={formatNaira(clampedMax)}
                min={0}
                max={maxPriceIdx}
                step={1}
                value={maxSliderIdx}
                onChange={(e) => {
                  const nextIdx = Math.max(Number(e.target.value), minSliderIdx);
                  const keptMin = availablePrices[minSliderIdx] ?? priceBounds.min;
                  const nextMax = availablePrices[nextIdx] ?? priceBounds.max;
                  setSelectedPrice("all");
                  setCustomMin(minSliderIdx === 0 && nextIdx === maxPriceIdx ? "" : String(keptMin));
                  setCustomMax(minSliderIdx === 0 && nextIdx === maxPriceIdx ? "" : String(nextMax));
                }}
                className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#0D1A3D] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#0D1A3D] [&::-moz-range-thumb]:bg-white"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="filter-min-price" className="block text-[11px] font-medium text-gray-600">
                Min (₦)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={priceBounds.min}
                max={priceBounds.max}
                step={500}
                placeholder={String(priceBounds.min)}
                value={customMin}
                onChange={(e) => {
                  setSelectedPrice("all");
                  setCustomMin(e.target.value);
                }}
                onBlur={() => {
                  if (customMin === "") return;
                  const n = Number(customMin);
                  if (!Number.isFinite(n)) {
                    setCustomMin("");
                    return;
                  }
                  const clamped = Math.min(clampedMax, Math.max(priceBounds.min, n));
                  setCustomMin(clamped === priceBounds.min && customMax === "" ? "" : String(clamped));
                }}
                className="mt-1 h-9.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-[13px] font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="block text-[11px] font-medium text-gray-600">
                Max (₦)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={priceBounds.min}
                max={priceBounds.max}
                step={500}
                placeholder={String(priceBounds.max)}
                value={customMax}
                onChange={(e) => {
                  setSelectedPrice("all");
                  setCustomMax(e.target.value);
                }}
                onBlur={() => {
                  if (customMax === "") return;
                  const n = Number(customMax);
                  if (!Number.isFinite(n)) {
                    setCustomMax("");
                    return;
                  }
                  const clamped = Math.max(clampedMin, Math.min(priceBounds.max, n));
                  setCustomMax(clamped === priceBounds.max && customMin === "" ? "" : String(clamped));
                }}
                className="mt-1 h-9.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-[13px] font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Simple Flat Dynamic 3-Tier Ranges */}
        {dynamicPriceRanges.length === 3 && (
          <div className="mt-3.5 flex flex-col gap-0.5">
            {dynamicPriceRanges.map((range) => {
              const isActive = !hasCustomRange && selectedPrice === range.id;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => applyPresetPrice(isActive ? "all" : range.id)}
                  className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] leading-snug tracking-[-0.005em] transition-colors ${
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                    />
                  )}
                  <span className="truncate tabular-nums">{range.label}</span>
                  <span
                    className={`text-[12px] tabular-nums ${
                      isActive
                        ? "font-semibold text-[#0D1A3D]/70"
                        : "font-normal text-gray-400 group-hover:text-gray-600"
                    }`}
                  >
                    {priceCounts[range.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </FilterAccordion>

      {/* 3. Tags */}
      {tagCounts.length > 0 && (
        <FilterAccordion
          title="Tags"
          open={openSections.tags}
          onToggle={() => toggleSection("tags")}
          activeBadge={selectedTag !== "all"}
          action={
            selectedTag !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedTag("all")}
                className="cursor-pointer text-[11.5px] font-semibold text-[#8C6A1D] underline underline-offset-2 transition-colors hover:text-[#0D1A3D]"
              >
                Reset
              </button>
            ) : null
          }
        >
          <div className="flex flex-wrap gap-1.5">
            {tagCounts.map(({ key, label, count }) => {
              const isActive = selectedTag.toLowerCase() === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedTag(isActive ? "all" : label)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium tracking-[-0.005em] transition-colors ${
                    isActive
                      ? "border-[#0D1A3D] bg-[#0D1A3D] font-semibold text-white"
                      : "border-[#DCE3EE] bg-[#F8FAFC] text-[#0D1A3D] hover:border-[#C9A24B] hover:bg-white"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isActive ? "text-white/75" : "text-gray-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      {/* 4. Highlights (New Arrival, Best Seller, Sale, Coming Soon) */}
      {highlightCounts.length > 0 && (
        <FilterAccordion
          title="Highlights"
          open={openSections.highlights}
          onToggle={() => toggleSection("highlights")}
          activeBadge={selectedHighlight !== "all"}
          action={
            selectedHighlight !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedHighlight("all")}
                className="cursor-pointer text-[11.5px] font-semibold text-[#8C6A1D] underline underline-offset-2 transition-colors hover:text-[#0D1A3D]"
              >
                Reset
              </button>
            ) : null
          }
        >
          <div className="flex flex-col gap-0.5">
            {highlightCounts.map(({ key, label, count }) => {
              const isActive = selectedHighlight.toLowerCase() === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedHighlight(isActive ? "all" : label)}
                  className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] leading-snug tracking-[-0.005em] transition-colors ${
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                    />
                  )}
                  <span className="truncate">{label}</span>
                  <span
                    className={`text-[12px] tabular-nums ${
                      isActive
                        ? "font-semibold text-[#0D1A3D]/70"
                        : "font-normal text-gray-400 group-hover:text-gray-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      {/* 5. Bundle Size (auto-shows when catalog has multiple pack sizes) */}
      {bundleSizeCounts.length > 1 && (
        <FilterAccordion
          title="Bundle Size"
          open={openSections.bundleSize}
          onToggle={() => toggleSection("bundleSize")}
          activeBadge={selectedBundleSize !== "all"}
        >
          <div className="flex flex-wrap gap-1.5">
            {bundleSizeCounts.map(([size, count]) => {
              const isActive = String(selectedBundleSize) === String(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedBundleSize(isActive ? "all" : String(size))}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium tabular-nums transition-colors ${
                    isActive
                      ? "border-[#0D1A3D] bg-[#0D1A3D] font-semibold text-white"
                      : "border-[#DCE3EE] bg-[#F8FAFC] text-[#0D1A3D] hover:border-[#C9A24B] hover:bg-white"
                  }`}
                >
                  <span>{size} pcs</span>
                  <span
                    className={`text-[11px] ${
                      isActive ? "text-white/75" : "text-gray-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      {/* 6. Availability */}
      <FilterAccordion
        title="Availability"
        open={openSections.availability}
        onToggle={() => toggleSection("availability")}
        activeBadge={inStockOnly}
      >
        <button
          type="button"
          role="switch"
          aria-checked={inStockOnly}
          onClick={() => setInStockOnly((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#F6F7FA] px-3.5 py-3 text-left transition-colors hover:bg-[#EEF1F7]"
        >
          <div>
            <p className="font-display text-[13.5px] font-semibold leading-snug text-[#0D1A3D]">
              In stock only
            </p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-gray-500">
              Hide sold-out items
            </p>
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
      </FilterAccordion>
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

      {/* Quick Category Filter Bar */}
      {categories.length > 0 && initialCategory === "all" && (
        <div className="border-b border-gray-200 bg-white">
          <div className="site-container py-3.5">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => handleCategoryChange("all")}
                className={`press-scale shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === "all"
                    ? "border-primary-500 bg-primary-500 text-white"
                    : "border-gray-200 bg-[#FAF9F7] text-primary-950 hover:border-primary-400"
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.slug)}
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
        {/* Toolbar with Live Result Count */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search styles, tags, categories, or SKU"
              className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-10 text-base text-gray-900 placeholder:text-gray-500 focus:border-primary-500 focus:outline-none lg:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-gray-500 active:bg-gray-200 hover:bg-gray-100"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
            <p
              aria-live="polite"
              className="hidden whitespace-nowrap text-xs font-medium text-gray-600 tabular-nums md:block"
            >
              {filtered.length === 0
                ? "0 items"
                : shown.length < filtered.length
                  ? `Showing ${shown.length} of ${filtered.length} items`
                  : `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`}
            </p>

            <button
              type="button"
              onClick={() => setMobileFilters(true)}
              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-xs font-bold uppercase tracking-[0.1em] text-primary-500 lg:hidden"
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
                  { value: "newest", label: "Newest First" },
                  { value: "price-asc", label: "Price: Low to High" },
                  { value: "price-desc", label: "Price: High to Low" },
                  { value: "rating", label: "Top Rated" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Mobile Live Result Count */}
        <p
          aria-live="polite"
          className="mt-2.5 text-xs font-medium text-gray-600 tabular-nums md:hidden"
        >
          {filtered.length === 0
            ? "0 items"
            : shown.length < filtered.length
              ? `Showing ${shown.length} of ${filtered.length} items`
              : `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`}
        </p>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-500 hover:bg-primary-100"
              >
                <span>{chip.label}</span>
                <X className="size-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer px-2 text-xs font-semibold text-secondary-500 hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[272px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center justify-between border-b border-gray-200/80 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="size-3.5 text-[#0D1A3D]" aria-hidden="true" />
                  <h2 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0D1A3D]">
                    Filters
                  </h2>
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-[#EEF1F7] px-2 py-0.5 text-[10.5px] font-bold text-[#0D1A3D] tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer text-[11.5px] font-semibold text-[#8C6A1D] transition-colors hover:text-[#0D1A3D]"
                  >
                    Reset all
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
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-7 md:grid-cols-3 xl:gap-x-6 xl:gap-y-8 2xl:grid-cols-4 2xl:gap-x-7 2xl:gap-y-9">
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
                      onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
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

      {/* Mobile Slide-In Filter Drawer */}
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
            onTouchStart={handleDrawerTouchStart}
            onTouchMove={handleDrawerTouchMove}
            onTouchEnd={handleDrawerTouchEnd}
            onTouchCancel={handleDrawerTouchEnd}
            style={
              drawerDragX < 0
                ? { transform: `translateX(${drawerDragX}px)`, transition: "none" }
                : undefined
            }
            className="drawer-panel-left relative z-10 flex h-[100dvh] w-[min(86vw,340px)] flex-col bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between border-b border-gray-200 pb-4">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-primary-500">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilters(false)}
                aria-label="Close filters"
                className="press-scale inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 shadow-2xs transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-500"
              >
                <span>Close</span>
                <X className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pr-1">{filterPanel}</div>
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
