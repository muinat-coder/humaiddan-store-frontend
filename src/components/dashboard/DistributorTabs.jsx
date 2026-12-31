"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { csvCell } from "@/lib/csv";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Heart,
  ImagePlus,
  Loader2,
  Minus,
  Package,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { isAbortError, uploadDistributorLogoToCloudinary } from "@/lib/upload-client";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import {
  getBundleSize,
  getDistributorMinQty,
  getEffectiveMinOrderQtyForRole,
  getEffectivePremiumWholesalePrice,
  getEffectivePricing,
  getEffectiveWholesalePrice,
  getPremiumDistributorMinQty,
  getStandardMinQty,
  getUnitMeta,
  getUnitPriceForRole,
  resolveStockStatus,
  shouldHideProductPrice,
} from "@/services";
import { formatNaira } from "@/lib/format";
import { NIGERIAN_STATES, normalizeOrderStatus } from "@/lib/constants";
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

const DELIVERY_SHORT = {
  pickup: "Shop pickup",
  dispatch: "Lagos dispatch",
  park: "Park - Tue & Fri",
};

function buildWishlistOrderMap(wishlistIds = []) {
  const map = new Map();
  wishlistIds.forEach((rawId, idx) => {
    const id = String(rawId || "").trim();
    if (id) map.set(id, idx);
  });
  return map;
}

function getLikedRank(product, wishlistOrderMap) {
  if (!product) return -1;
  const idKey = product.id ? String(product.id) : "";
  const oidKey = product._id ? String(product._id) : "";
  const idRank = idKey && wishlistOrderMap.has(idKey) ? wishlistOrderMap.get(idKey) : -1;
  const oidRank = oidKey && wishlistOrderMap.has(oidKey) ? wishlistOrderMap.get(oidKey) : -1;
  return Math.max(idRank, oidRank);
}

function getWishlistToggleId(product, wishlistOrderMap) {
  if (!product) return "";
  const idKey = product.id ? String(product.id) : "";
  const oidKey = product._id ? String(product._id) : "";
  if (oidKey && wishlistOrderMap.has(oidKey) && !wishlistOrderMap.has(idKey)) {
    return oidKey;
  }
  return idKey || oidKey;
}

function LikeProductButton({ liked, name, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      aria-label={liked ? `Unlike ${name}` : `Like ${name}`}
      aria-pressed={liked}
      title={liked ? "Liked · pinned to top (click to remove)" : "Like product to pin it to the top"}
      className={`inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-150 active:scale-90 print:hidden ${
        liked
          ? "border-[#E5CFA0] bg-[#FEF8EA] text-[#A16E12] hover:border-[#C89B2D] hover:bg-[#FCEFC9]"
          : "border-[#DCE3EE] bg-white text-[#94A3B8] hover:border-[#E5CFA0] hover:bg-[#FFFBF2] hover:text-[#B8860B]"
      } ${className}`}
    >
      <Heart
        className={`size-3.5 transition-transform duration-150 ${liked ? "fill-[#D4A024] text-[#A16E12]" : ""}`}
        strokeWidth={2}
        aria-hidden="true"
      />
    </button>
  );
}

export function downloadOrdersCsv(orders = []) {
  const header = [
    "Order Reference",
    "Date",
    "Delivery Method",
    "Total Pieces",
    "Payment Status",
    "Order Status",
    "Subtotal (NGN)",
    "Discount (NGN)",
    "Total (NGN)",
  ];

  const rows = orders.map((o) => {
    const ref = o.orderRef || o._id || o.id || "";
    const pcs = Array.isArray(o.items)
      ? o.items.reduce((sum, item) => {
          const meta = getUnitMeta(item);
          if (meta.type === "bale") return sum;
          return sum + Number(item.totalPieces || (item.quantity || 1) * meta.bundleSize);
        }, 0)
      : Number(o.totalPieces) || 0;
    return [
      ref,
      o.createdAt ? String(o.createdAt).slice(0, 10) : "",
      DELIVERY_SHORT[o.deliveryMethod] || o.deliveryMethod || "",
      pcs,
      o.paymentStatus || "Awaiting Verification",
      normalizeOrderStatus(o.status),
      Number(o.subtotal || o.total || 0),
      Number(o.discount || 0),
      Number(o.total || 0),
    ]
      .map((cell) => csvCell(cell))
      .join(",");
  });

  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `humaiddan-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  toast.success(`Exported ${orders.length} order(s) to CSV`);
}

export function QuickOrderSheetTab({ catalog = [], role, onAddBulkToCart }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [unitFilter, setUnitFilter] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [likedOnly, setLikedOnly] = useState(false);
  const [qtyMap, setQtyMap] = useState({});
  const [previewOpen, setPreviewOpen] = useState(false);

  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  const isPremium = role === "premium_wholesale";

  const wishlistOrderMap = useMemo(() => buildWishlistOrderMap(wishlistIds), [wishlistIds]);

  const likedCount = useMemo(
    () => catalog.filter((p) => getLikedRank(p, wishlistOrderMap) >= 0).length,
    [catalog, wishlistOrderMap]
  );

  const inStockCount = useMemo(
    () =>
      catalog.filter(
        (p) => !["Coming Soon", "Out of Stock"].includes(resolveStockStatus(p))
      ).length,
    [catalog]
  );

  const availableUnits = useMemo(() => {
    const counts = { piece: 0, bundle: 0, bale: 0 };
    catalog.forEach((p) => {
      const t = getUnitMeta(p).type;
      if (counts[t] !== undefined) counts[t] += 1;
    });
    return counts;
  }, [catalog]);

  const hasMultipleUnits =
    Object.values(availableUnits).filter((n) => n > 0).length > 1;

  function handleToggleLike(product) {
    const toggleId = getWishlistToggleId(product, wishlistOrderMap);
    if (!toggleId) return;
    const added = toggleWishlist(toggleId);
    if (added === true) {
      toast.success(`Liked ${product.name} — moved to top`);
    } else if (added === false) {
      toast.info(`Removed ${product.name} from liked products`);
    }
  }

  const categoryCounts = useMemo(() => {
    const counts = { All: catalog.length };
    catalog.forEach((p) => {
      const cat = p.categoryName || p.category;
      if (cat && typeof cat === "string") {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });
    return counts;
  }, [catalog]);

  const categories = useMemo(() => Object.keys(categoryCounts), [categoryCounts]);

  const filtered = useMemo(() => {
    const base = catalog.filter((p) => {
      const id = p.id || p._id;
      const cat = p.categoryName || p.category || "";
      const st = resolveStockStatus(p);
      const uType = getUnitMeta(p).type;
      if (category !== "All" && cat !== category) return false;
      if (unitFilter !== "All" && uType !== unitFilter) return false;
      if (inStockOnly && ["Coming Soon", "Out of Stock"].includes(st)) return false;
      if (selectedOnly && !(Number(qtyMap[id] || 0) > 0)) return false;
      if (likedOnly && getLikedRank(p, wishlistOrderMap) < 0) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.name || ""} ${p.sku || ""} ${cat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Always pin liked products to the top (most recently liked first), then apply chosen sort.
    return base
      .map((product, index) => {
        const retail = Number(product.retailPrice) || 0;
        const unit = getUnitPriceForRole(product, role);
        const savingPct =
          retail > 0 && unit < retail ? Math.round(((retail - unit) / retail) * 100) : 0;
        return {
          product,
          index,
          likedRank: getLikedRank(product, wishlistOrderMap),
          price: unit || Number.POSITIVE_INFINITY,
          savingPct,
          name: String(product.name || ""),
        };
      })
      .sort((a, b) => {
        const aLiked = a.likedRank >= 0;
        const bLiked = b.likedRank >= 0;
        if (aLiked !== bLiked) return aLiked ? -1 : 1;

        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        if (sortBy === "saving_desc") return b.savingPct - a.savingPct;

        if (aLiked && bLiked && a.likedRank !== b.likedRank) {
          return b.likedRank - a.likedRank;
        }
        return a.index - b.index;
      })
      .map((entry) => entry.product);
  }, [catalog, category, unitFilter, sortBy, inStockOnly, selectedOnly, likedOnly, qtyMap, query, wishlistOrderMap, role]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    category !== "All" ||
    unitFilter !== "All" ||
    sortBy !== "default" ||
    inStockOnly ||
    selectedOnly ||
    likedOnly;

  function resetFilters() {
    setQuery("");
    setCategory("All");
    setUnitFilter("All");
    setSortBy("default");
    setInStockOnly(false);
    setSelectedOnly(false);
    setLikedOnly(false);
  }

  const mainProducts = useMemo(
    () => filtered.filter((p) => resolveStockStatus(p) !== "Coming Soon"),
    [filtered]
  );

  const comingSoonProducts = useMemo(
    () => filtered.filter((p) => resolveStockStatus(p) === "Coming Soon"),
    [filtered]
  );

  const selection = useMemo(() => {
    let lines = 0;
    let totalUnits = 0;
    let totalPieces = 0;
    let estimatedTotal = 0;
    let totalSavings = 0;
    let volumeSavings = 0;
    const items = [];
    for (const p of catalog) {
      const id = p.id || p._id;
      const qty = Number(qtyMap[id] || 0);
      if (qty > 0) {
        lines += 1;
        totalUnits += qty;
        const meta = getUnitMeta(p);
        if (meta.type !== "bale") {
          totalPieces += qty * meta.bundleSize;
        }
        const pricing = getEffectivePricing(p, qty, role);
        const unit = pricing.unitPrice;
        const retail = Number(p.retailPrice || unit);
        const lineTotal = unit * qty;
        estimatedTotal += lineTotal;
        if (retail > unit) {
          totalSavings += (retail - unit) * qty;
        }
        volumeSavings += pricing.totalSavings;
        items.push({
          id,
          product: p,
          qty,
          unitPrice: unit,
          baseUnitPrice: pricing.baseUnitPrice,
          discountLabel: pricing.discountLabel,
          lineTotal,
          meta,
          image: p.images?.[0] || "",
        });
      }
    }
    return { lines, totalUnits, totalPieces, estimatedTotal, totalSavings, volumeSavings, items };
  }, [catalog, qtyMap, role]);

  function handleSubmit(goCheckout = false) {
    if (selection.lines === 0) {
      toast.info("Select at least one product quantity first.");
      return;
    }
    onAddBulkToCart(
      selection.items.map((item) => ({ product: item.product, quantity: item.qty })),
      goCheckout
    );
    setQtyMap({});
    setSelectedOnly(false);
    setPreviewOpen(false);
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
              Quick order sheet
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                isPremium
                  ? "bg-[#FEF8EA] text-[#8E6514] ring-[#E9D5A1]"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }`}
            >
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              <span>{isPremium ? "Premium rates" : "Distributor rates"}</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Tap quantities or <strong className="font-semibold text-[#0D1A3D]">+MOQ</strong> across products, then send everything to checkout in one click.
          </p>
        </div>

        <p className="text-xs text-[#64748B] tabular-nums">
          Showing{" "}
          <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
          of {catalog.length} products
        </p>
      </div>

      {/* Unified Command Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#DCE4F0] bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(13,26,61,0.08)] sm:p-4">
        {/* Row 1: Search + Category + Unit + Sort */}
        <div
          className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${
            hasMultipleUnits
              ? "xl:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.9fr)_minmax(140px,0.7fr)_minmax(160px,0.8fr)]"
              : "xl:grid-cols-[minmax(0,1.6fr)_minmax(190px,1fr)_minmax(170px,0.85fr)]"
          }`}
        >
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7B8BA3]" />
            <Input
              type="search"
              enterKeyHint="search"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product name, SKU, or category…"
              className="h-10 rounded-xl border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-9 text-sm text-[#0D1A3D] transition-colors placeholder:text-[#8B9BB0] focus:bg-white sm:text-xs [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E8EEF6] hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <Select
            value={category}
            onValueChange={setCategory}
            size="sm"
            aria-label="Filter by category"
            className="h-10 rounded-xl border-[#DCE3EE] bg-[#F8FAFC]"
            options={categories.map((cat) => ({
              value: cat,
              label:
                cat === "All"
                  ? `All categories (${categoryCounts[cat]})`
                  : `${cat} (${categoryCounts[cat]})`,
            }))}
          />

          {hasMultipleUnits && (
            <Select
              value={unitFilter}
              onValueChange={setUnitFilter}
              size="sm"
              aria-label="Filter by unit type"
              className="h-10 rounded-xl border-[#DCE3EE] bg-[#F8FAFC]"
              options={[
                { value: "All", label: `All units (${catalog.length})` },
                ...(availableUnits.bundle > 0
                  ? [{ value: "bundle", label: `Bundles (${availableUnits.bundle})` }]
                  : []),
                ...(availableUnits.bale > 0
                  ? [{ value: "bale", label: `Bales (${availableUnits.bale})` }]
                  : []),
                ...(availableUnits.piece > 0
                  ? [{ value: "piece", label: `Pieces (${availableUnits.piece})` }]
                  : []),
              ]}
            />
          )}

          <Select
            value={sortBy}
            onValueChange={setSortBy}
            size="sm"
            aria-label="Sort products"
            className="h-10 rounded-xl border-[#DCE3EE] bg-[#F8FAFC]"
            options={[
              { value: "default", label: "Sort: Liked first" },
              { value: "name", label: "Name (A–Z)" },
              { value: "price_asc", label: "Lowest price" },
              { value: "price_desc", label: "Highest price" },
              { value: "saving_desc", label: "Highest saving %" },
            ]}
          />
        </div>

        {/* Row 2: Quick Toggle Chips + Active Filters Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-2.5">
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              aria-pressed={inStockOnly}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors ${
                inStockOnly
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-2xs"
                  : "border-[#DCE3EE] bg-[#FAFBFD] text-[#526379] hover:border-emerald-200 hover:text-emerald-800"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${inStockOnly ? "bg-emerald-600" : "bg-slate-400"}`}
              />
              <span>In stock</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  inStockOnly ? "bg-emerald-200/70 text-emerald-900" : "bg-[#EEF2F7] text-[#64748B]"
                }`}
              >
                {inStockCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLikedOnly((v) => !v)}
              aria-pressed={likedOnly}
              disabled={likedCount === 0 && !likedOnly}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                likedOnly
                  ? "border-[#D4B46A] bg-[#FEF8EA] text-[#7A540E] shadow-2xs"
                  : "border-[#DCE3EE] bg-[#FAFBFD] text-[#526379] hover:border-[#E5CFA0] hover:text-[#7A540E]"
              }`}
            >
              <Heart
                className={`size-3 ${likedOnly ? "fill-[#D4A024] text-[#A16E12]" : ""}`}
                aria-hidden="true"
              />
              <span>Liked</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  likedOnly ? "bg-[#F3DFAA] text-[#7A540E]" : "bg-[#EEF2F7] text-[#64748B]"
                }`}
              >
                {likedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedOnly((v) => !v)}
              aria-pressed={selectedOnly}
              disabled={selection.lines === 0 && !selectedOnly}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                selectedOnly
                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white shadow-2xs"
                  : "border-[#DCE3EE] bg-[#FAFBFD] text-[#526379] hover:border-[#0D1A3D]/35 hover:text-[#0D1A3D]"
              }`}
            >
              <ShoppingCart className="size-3" aria-hidden="true" />
              <span>Selected</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  selectedOnly ? "bg-white/20 text-white" : "bg-[#EEF2F7] text-[#64748B]"
                }`}
              >
                {selection.lines}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-[#F1F5FA] px-2.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#E2E8F0]"
              >
                <X className="size-3" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
            {selection.lines > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQtyMap({});
                  setSelectedOnly(false);
                  setPreviewOpen(false);
                }}
                className="cursor-pointer font-semibold text-rose-600 hover:underline"
              >
                Clear qty
              </button>
            )}
          </div>
        </div>

        {/* Active Filter Summary Chips (so users never forget why results are narrowed) */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
            <span className="font-medium text-[#7B8BA3]">Active:</span>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#EEF2FA] px-2 py-0.5 font-semibold text-[#0D1A3D] hover:bg-[#DDE6F7]"
              >
                <span>“{query.trim()}”</span>
                <X className="size-2.5" aria-hidden="true" />
              </button>
            )}
            {category !== "All" && (
              <button
                type="button"
                onClick={() => setCategory("All")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#EEF2FA] px-2 py-0.5 font-semibold text-[#0D1A3D] hover:bg-[#DDE6F7]"
              >
                <span>{category}</span>
                <X className="size-2.5" aria-hidden="true" />
              </button>
            )}
            {unitFilter !== "All" && (
              <button
                type="button"
                onClick={() => setUnitFilter("All")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#EEF2FA] px-2 py-0.5 font-semibold text-[#0D1A3D] capitalize hover:bg-[#DDE6F7]"
              >
                <span>{unitFilter}s</span>
                <X className="size-2.5" aria-hidden="true" />
              </button>
            )}
            {sortBy !== "default" && (
              <button
                type="button"
                onClick={() => setSortBy("default")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#EEF2FA] px-2 py-0.5 font-semibold text-[#0D1A3D] hover:bg-[#DDE6F7]"
              >
                <span>
                  {sortBy === "name"
                    ? "Name (A–Z)"
                    : sortBy === "price_asc"
                      ? "Lowest price"
                      : sortBy === "price_desc"
                        ? "Highest price"
                        : "Highest saving %"}
                </span>
                <X className="size-2.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Product Rows / Cards */}
      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {mainProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 ring-1 ring-gray-200/70">
              <ShoppingCart className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
              {comingSoonProducts.length > 0
                ? "No ready-to-order products match"
                : "No matching products"}
            </h3>
            <p className="mt-1 text-[13px] text-gray-500">
              {selectedOnly
                ? "You have not added any quantities yet."
                : likedOnly
                  ? "Tap the heart on any product to pin it to your liked list."
                  : comingSoonProducts.length > 0
                    ? "Upcoming arrivals matching your filter are listed in the Coming soon table below."
                    : "Try clearing your search or choosing another category."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile / Tablet / POS Cards (zero horizontal scroll at 1024×768) */}
            <div className="grid grid-cols-1 divide-y divide-[#EDF1F7] md:grid-cols-2 md:gap-3 md:divide-y-0 md:bg-[#F5F7FA] md:p-3 xl:hidden">
              {mainProducts.map((p) => {
                const id = p.id || p._id;
                const qty = Number(qtyMap[id] || 0);
                const liked = getLikedRank(p, wishlistOrderMap) >= 0;
                const stockStatus = resolveStockStatus(p);
                const unavailable = stockStatus === "Out of Stock";
                const hiddenPrice = shouldHideProductPrice(p);
                const pricing = hiddenPrice ? null : getEffectivePricing(p, qty > 0 ? qty : 1, role);
                const unitPrice = hiddenPrice ? 0 : pricing.unitPrice;
                const retailPrice = Number(p.retailPrice || unitPrice);
                const savingPct =
                  !hiddenPrice && retailPrice > unitPrice && retailPrice > 0
                    ? Math.round(((retailPrice - unitPrice) / retailPrice) * 100)
                    : 0;
                const extraUnlocked =
                  Boolean(pricing && qty > 0 && pricing.unlockedTier !== "none" && pricing.savingsPerUnit > 0);
                const pcsPerPack = getBundleSize(p);
                const meta = getUnitMeta(p);
                const moq = getEffectiveMinOrderQtyForRole(p, role);
                const img = p.images?.[0];
                const packLabel =
                  meta.type === "piece"
                    ? "Single piece"
                    : meta.type === "bale"
                      ? meta.baleSizeLabel
                        ? `Bale (${meta.baleSizeLabel})`
                        : "Whole bale"
                      : `${pcsPerPack} pcs/bundle`;

                return (
                  <div
                    key={`m-${id}`}
                    className={`space-y-2.5 p-3.5 transition-colors md:rounded-xl md:border md:border-[#E3EAF4] md:shadow-[0_1px_2px_rgba(13,26,61,0.03)] ${
                      qty > 0
                        ? "bg-[#F2F6FC]"
                        : liked
                          ? "bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A]"
                          : unavailable
                            ? "bg-[#FAFBFD] opacity-75"
                            : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {img ? (
                        <span className="relative block h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                          <img
                            src={getCloudinaryUrl(img, "thumb")}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover object-[50%_18%]"
                          />
                        </span>
                      ) : (
                        <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                          <Package className="size-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                              {p.name}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {savingPct > 0 && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                -{savingPct}%
                              </span>
                            )}
                            <LikeProductButton
                              liked={liked}
                              name={p.name}
                              onClick={() => handleToggleLike(p)}
                            />
                          </div>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {packLabel}
                          {p.sku ? ` · ${p.sku}` : ""}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={stockStatus} />
                          {liked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[10px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                              <Heart className="size-2.5 fill-[#D4A024] text-[#A16E12]" aria-hidden="true" />
                              Liked
                            </span>
                          )}
                          {!unavailable && (
                            <span className="text-[10.5px] font-medium text-[#64748B]">
                              Min {moq}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                          {hiddenPrice ? (
                            <span className="text-xs font-medium text-[#64748B]">Price on arrival</span>
                          ) : (
                            <>
                              <span className="font-display text-[14px] font-bold text-[#0D1A3D]">
                                {formatNaira(unitPrice)}
                              </span>
                              {savingPct > 0 && (
                                <span className="text-[11px] text-gray-400 line-through">
                                  {formatNaira(retailPrice)}
                                </span>
                              )}
                              {meta.type === "bundle" && pcsPerPack > 1 && (
                                <span className="text-[10.5px] text-[#64748B]">
                                  ({formatNaira(Math.round(unitPrice / pcsPerPack))}/pc)
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {!unavailable && (
                      <>
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1.5">
                            <div className="flex items-center gap-0.5 rounded-full border border-[#DCE3EE] bg-white p-0.5">
                              <button
                                type="button"
                                aria-label={`Decrease ${p.name}`}
                                onClick={() =>
                                  setQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.max(0, (prev[id] || 0) - 1),
                                  }))
                                }
                                disabled={qty <= 0}
                                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors active:scale-95 hover:bg-[#F4F6FA] disabled:opacity-30"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={99}
                                aria-label={`${p.name} quantity`}
                                value={qty}
                                onChange={(e) => {
                                  const next = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                                  setQtyMap((prev) => ({ ...prev, [id]: next }));
                                }}
                                className="w-10 bg-transparent text-center text-sm font-bold text-[#0D1A3D] tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                aria-label={`Increase ${p.name}`}
                                onClick={() =>
                                  setQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.min(99, (prev[id] || 0) + 1),
                                  }))
                                }
                                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors active:scale-95 hover:bg-[#F4F6FA]"
                              >
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setQtyMap((prev) => ({
                                  ...prev,
                                  [id]: Math.min(99, (prev[id] || 0) + moq),
                                }))
                              }
                              className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#D8E2F5] bg-[#EEF2FA] px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:bg-[#DDE6F7]"
                            >
                              +{moq} MOQ
                            </button>
                          </div>
                          <p className="font-display text-sm font-bold text-[#0D1A3D] tabular-nums">
                            {qty > 0 ? formatNaira(unitPrice * qty) : "—"}
                          </p>
                        </div>
                        {extraUnlocked && (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/85 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 tabular-nums">
                            {pricing.discountLabel} unlocked · Saving {formatNaira(pricing.savingsPerUnit)}/{meta.shortLabel}
                          </div>
                        )}
                        {qty > 0 && pricing?.isCloseToNextTier && pricing.nextTier && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/90 bg-[#FFFBF2] px-2.5 py-1.5 text-[11px] text-[#6B4B10]">
                            <span className="tabular-nums">
                              Add <strong>{pricing.nextTier.remainingQty}</strong> more for{" "}
                              <strong className="text-emerald-700">{formatNaira(pricing.nextTier.nextUnitPrice)}/{meta.shortLabel}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setQtyMap((prev) => ({
                                  ...prev,
                                  [id]: Math.min(99, pricing.nextTier.targetQty),
                                }))
                              }
                              className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full border border-[#D4B46A] bg-white px-2 text-[10px] font-bold text-[#0D1A3D]"
                            >
                              Jump to {pricing.nextTier.targetQty}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop & Big-Screen Table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                    <th className="py-3 pl-5 pr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                      Product
                    </th>
                    <th className="px-3 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                      Status &amp; MOQ
                    </th>
                    <th className="px-3 py-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                      Your rate
                    </th>
                    <th className="px-3 py-3 text-center text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                      Quantity
                    </th>
                    <th className="py-3 pl-3 pr-5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {mainProducts.map((p) => {
                    const id = p.id || p._id;
                    const qty = Number(qtyMap[id] || 0);
                    const liked = getLikedRank(p, wishlistOrderMap) >= 0;
                    const stockStatus = resolveStockStatus(p);
                    const unavailable = stockStatus === "Out of Stock";
                    const hiddenPrice = shouldHideProductPrice(p);
                    const pricing = hiddenPrice ? null : getEffectivePricing(p, qty > 0 ? qty : 1, role);
                    const unitPrice = hiddenPrice ? 0 : pricing.unitPrice;
                    const retailPrice = Number(p.retailPrice || unitPrice);
                    const savingPct =
                      !hiddenPrice && retailPrice > unitPrice && retailPrice > 0
                        ? Math.round(((retailPrice - unitPrice) / retailPrice) * 100)
                        : 0;
                    const extraUnlocked =
                      Boolean(pricing && qty > 0 && pricing.unlockedTier !== "none" && pricing.savingsPerUnit > 0);
                    const pcsPerPack = getBundleSize(p);
                    const meta = getUnitMeta(p);
                    const moq = getEffectiveMinOrderQtyForRole(p, role);
                    const img = p.images?.[0];

                    return (
                      <tr
                        key={id}
                        className={`transition-colors ${
                          qty > 0
                            ? "bg-[#F2F6FC]"
                            : liked
                              ? "bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A] hover:bg-[#F3F6FC]"
                              : unavailable
                                ? "bg-[#FAFBFD] opacity-70"
                                : "bg-white hover:bg-[#F8FAFE]"
                        }`}
                      >
                        <td className="py-3 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            <LikeProductButton
                              liked={liked}
                              name={p.name}
                              onClick={() => handleToggleLike(p)}
                            />
                            {img ? (
                              <span className="relative block h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                                <img
                                  src={getCloudinaryUrl(img, "thumb")}
                                  alt={p.name}
                                  className="size-full object-cover object-[50%_18%]"
                                />
                              </span>
                            ) : (
                              <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                                <Package className="size-4" aria-hidden="true" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                                  {p.name}
                                </p>
                                {liked && (
                                  <span className="shrink-0 rounded-full bg-[#FEF8EA] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                                    Liked
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#64748B]">
                                {p.sku ? <span className="font-mono">{p.sku}</span> : null}
                                {p.sku ? " · " : ""}
                                {meta.type === "piece"
                                  ? "Single piece"
                                  : meta.type === "bale"
                                    ? meta.baleSizeLabel
                                      ? `Bale (${meta.baleSizeLabel})`
                                      : "Whole bale"
                                    : `${pcsPerPack} pcs/bundle`}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={stockStatus} />
                            {!unavailable && (
                              <span className="text-[10.5px] font-medium text-[#64748B]">
                                Min {moq} {moq === 1 ? meta.labelLower : meta.pluralLower}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right">
                          {hiddenPrice ? (
                            <span className="text-xs font-medium text-[#64748B]">TBD</span>
                          ) : (
                            <div>
                              <div className="flex items-baseline justify-end gap-1.5">
                                <span className="font-display text-[14px] font-bold text-[#0D1A3D]">
                                  {formatNaira(unitPrice)}
                                </span>
                                {savingPct > 0 && (
                                  <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                    -{savingPct}%
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[10.5px] text-[#64748B]">
                                {savingPct > 0 && (
                                  <span className="mr-1.5 text-gray-400 line-through">
                                    {formatNaira(retailPrice)}
                                  </span>
                                )}
                                {meta.type === "bundle" && pcsPerPack > 1
                                  ? `${formatNaira(Math.round(unitPrice / pcsPerPack))}/pc`
                                  : `per ${meta.labelLower}`}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {unavailable ? (
                            <p className="text-center text-[11px] font-medium text-[#94A3B8]">
                              Out of stock
                            </p>
                          ) : (
                            <div className="flex items-center justify-center gap-1.5">
                              <div className="flex w-fit items-center gap-0.5 rounded-full border border-[#DCE3EE] bg-white p-0.5">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${p.name}`}
                                  onClick={() =>
                                    setQtyMap((prev) => ({
                                      ...prev,
                                      [id]: Math.max(0, (prev[id] || 0) - 1),
                                    }))
                                  }
                                  disabled={qty <= 0}
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-[#F4F6FA] disabled:opacity-30"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={99}
                                  aria-label={`${p.name} quantity`}
                                  value={qty}
                                  onChange={(e) => {
                                    const next = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                                    setQtyMap((prev) => ({ ...prev, [id]: next }));
                                  }}
                                  className="w-10 bg-transparent text-center text-xs font-bold text-[#0D1A3D] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`Increase ${p.name}`}
                                  onClick={() =>
                                    setQtyMap((prev) => ({
                                      ...prev,
                                      [id]: Math.min(99, (prev[id] || 0) + 1),
                                    }))
                                  }
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors hover:bg-[#F4F6FA]"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                title={`Add minimum order (${moq})`}
                                onClick={() =>
                                  setQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.min(99, (prev[id] || 0) + moq),
                                  }))
                                }
                                className="inline-flex h-7 cursor-pointer items-center rounded-full border border-[#D8E2F5] bg-[#EEF2FA] px-2 text-[10.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-white"
                              >
                                +{moq}
                              </button>
                            </div>
                          )}
                          {!unavailable && extraUnlocked && (
                            <p className="mt-1 text-center text-[10px] font-semibold text-emerald-700 tabular-nums">
                              {pricing.discountLabel} unlocked!
                            </p>
                          )}
                          {!unavailable && qty > 0 && pricing?.isCloseToNextTier && pricing.nextTier && (
                            <div className="mt-1.5 flex items-center justify-center gap-1.5 text-[10px] text-[#6B4B10] tabular-nums">
                              <span>
                                +{pricing.nextTier.remainingQty} for{" "}
                                <strong className="text-emerald-700">
                                  {formatNaira(pricing.nextTier.nextUnitPrice)}
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setQtyMap((prev) => ({
                                    ...prev,
                                    [id]: Math.min(99, pricing.nextTier.targetQty),
                                  }))
                                }
                                className="cursor-pointer rounded-full border border-[#D4B46A] bg-[#FFFBF2] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                              >
                                Jump to {pricing.nextTier.targetQty}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right font-display text-[14px] font-bold text-[#0D1A3D]">
                          {qty > 0 ? formatNaira(unitPrice * qty) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Coming Soon Products — Separate Table Below */}
      {comingSoonProducts.length > 0 && (
        <section
          aria-label="Coming soon products"
          className="overflow-hidden rounded-2xl border border-amber-200/80 bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 bg-[#FFFBF2] px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <Clock className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                    Coming soon
                  </h2>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 tabular-nums">
                    {comingSoonProducts.length} upcoming
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#7A6338]">
                  Not yet available to order. Like items to keep them pinned when stock arrives.
                </p>
              </div>
            </div>
          </div>

          {/* Mobile / Tablet / POS Cards */}
          <div className="grid grid-cols-1 divide-y divide-[#F1ECDF] md:grid-cols-2 md:gap-3 md:divide-y-0 md:bg-[#FDFBF5] md:p-3 xl:hidden">
            {comingSoonProducts.map((p) => {
              const id = p.id || p._id;
              const liked = getLikedRank(p, wishlistOrderMap) >= 0;
              const hiddenPrice = shouldHideProductPrice(p);
              const unitPrice = hiddenPrice ? 0 : getUnitPriceForRole({ ...p, quantity: 1 }, role);
              const pcsPerPack = getBundleSize(p);
              const meta = getUnitMeta(p);
              const img = p.images?.[0];
              const packLabel =
                meta.type === "piece"
                  ? "Single piece"
                  : meta.type === "bale"
                    ? meta.baleSizeLabel
                      ? `Bale (${meta.baleSizeLabel})`
                      : "Whole bale"
                    : `${pcsPerPack} pcs/bundle`;

              return (
                <div
                  key={`cs-m-${id}`}
                  className={`flex items-start gap-3 p-3.5 transition-colors md:rounded-xl md:border md:border-[#EFE8D5] ${
                    liked ? "bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A]" : "bg-white"
                  }`}
                >
                  {img ? (
                    <span className="relative block h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                      <img
                        src={getCloudinaryUrl(img, "thumb")}
                        alt={p.name}
                        className="size-full object-cover object-[50%_18%]"
                      />
                    </span>
                  ) : (
                    <span className="flex h-14 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                      <Package className="size-4" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                        {p.name}
                      </p>
                      <LikeProductButton
                        liked={liked}
                        name={p.name}
                        onClick={() => handleToggleLike(p)}
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {packLabel}
                      {p.sku ? ` · ${p.sku}` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status="Coming Soon" />
                        <span className="text-xs font-medium text-[#64748B] tabular-nums">
                          {hiddenPrice ? "Price on arrival" : formatNaira(unitPrice)}
                        </span>
                      </div>
                      {p.slug && (
                        <Link
                          href={`/products/${encodeURIComponent(p.slug)}`}
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                        >
                          <span>Details</span>
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop & Big-Screen Table */}
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#EFE8D5] bg-[#FDF9F0]">
                  <th className="py-3 pl-5 pr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7A6338]">
                    Product
                  </th>
                  <th className="px-3 py-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7A6338]">
                    Status
                  </th>
                  <th className="px-3 py-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7A6338]">
                    Estimated rate
                  </th>
                  <th className="py-3 pl-3 pr-5 text-right text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7A6338]">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECDF]">
                {comingSoonProducts.map((p) => {
                  const id = p.id || p._id;
                  const liked = getLikedRank(p, wishlistOrderMap) >= 0;
                  const hiddenPrice = shouldHideProductPrice(p);
                  const unitPrice = hiddenPrice ? 0 : getUnitPriceForRole({ ...p, quantity: 1 }, role);
                  const pcsPerPack = getBundleSize(p);
                  const meta = getUnitMeta(p);
                  const img = p.images?.[0];

                  return (
                    <tr
                      key={`cs-${id}`}
                      className={`transition-colors ${
                        liked ? "bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A] hover:bg-[#F3F6FC]" : "bg-white hover:bg-[#FDFBF5]"
                      }`}
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <LikeProductButton
                            liked={liked}
                            name={p.name}
                            onClick={() => handleToggleLike(p)}
                          />
                          {img ? (
                            <span className="relative block h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              <img
                                src={getCloudinaryUrl(img, "thumb")}
                                alt={p.name}
                                className="size-full object-cover object-[50%_18%]"
                              />
                            </span>
                          ) : (
                            <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                              <Package className="size-4" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                                {p.name}
                              </p>
                              {liked && (
                                <span className="shrink-0 rounded-full bg-[#FEF8EA] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                                  Liked
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {p.sku ? <span className="font-mono">{p.sku}</span> : null}
                              {p.sku ? " · " : ""}
                              {meta.type === "piece"
                                ? "Single piece"
                                : meta.type === "bale"
                                  ? meta.baleSizeLabel
                                    ? `Bale (${meta.baleSizeLabel})`
                                    : "Whole bale"
                                  : `${pcsPerPack} pcs/bundle`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs">
                        <StatusBadge status="Coming Soon" />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        {hiddenPrice ? (
                          <span className="text-xs font-medium text-[#64748B]">Price on arrival</span>
                        ) : (
                          <div>
                            <span className="font-display text-[14px] font-bold text-[#0D1A3D]">
                              {formatNaira(unitPrice)}
                            </span>
                            <p className="mt-0.5 text-[10.5px] text-[#64748B]">
                              {meta.type === "bundle" && pcsPerPack > 1
                                ? `${formatNaira(Math.round(unitPrice / pcsPerPack))}/pc`
                                : `per ${meta.labelLower}`}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right">
                        {p.slug ? (
                          <Link
                            href={`/products/${encodeURIComponent(p.slug)}`}
                            className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                          >
                            <span>View product</span>
                            <ExternalLink className="size-3" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sticky Floating Order Summary Bar (sits cleanly above mobile bottom nav) */}
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 overflow-hidden rounded-2xl border border-[#1B2F63] bg-[#0D1A3D] text-white shadow-[0_18px_38px_-14px_rgba(13,26,61,0.5)] lg:bottom-3">
        {/* Expandable Selected Order Items Preview (with product images) */}
        {previewOpen && selection.items.length > 0 && (
          <div className="border-b border-white/10 bg-[#091430] px-4 py-3 sm:px-5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#EAD08B]">
                Current order ({selection.lines}{" "}
                {selection.lines === 1 ? "item" : "items"})
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQtyMap({});
                    setSelectedOnly(false);
                    setPreviewOpen(false);
                  }}
                  className="cursor-pointer text-[11px] font-semibold text-rose-300 hover:text-rose-200 hover:underline"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Hide order preview"
                  className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
                >
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <ul className="max-h-56 divide-y divide-white/10 overflow-y-auto pr-1">
              {selection.items.map((item) => {
                const unitLabel =
                  item.qty === 1 ? item.meta.labelLower : item.meta.pluralLower;
                return (
                  <li
                    key={`sel-${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 first:pt-0.5 last:pb-0.5 sm:flex-nowrap"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {item.image ? (
                        <span className="relative block h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-white/10 ring-1 ring-white/15">
                          <img
                            src={getCloudinaryUrl(item.image, "thumb")}
                            alt={item.product.name}
                            className="size-full object-cover object-[50%_18%]"
                          />
                        </span>
                      ) : (
                        <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/60 ring-1 ring-white/15">
                          <Package className="size-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-white">
                          {item.product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-white/65 tabular-nums">
                          {item.qty} {unitLabel} × {formatNaira(item.unitPrice)}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-2.5">
                      <div className="flex items-center gap-0.5 rounded-full border border-white/15 bg-white/5 p-0.5">
                        <button
                          type="button"
                          aria-label={`Decrease ${item.product.name}`}
                          onClick={() =>
                            setQtyMap((prev) => ({
                              ...prev,
                              [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                            }))
                          }
                          className="flex size-7 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white sm:size-6"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="min-w-6 text-center text-[11px] font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${item.product.name}`}
                          onClick={() =>
                            setQtyMap((prev) => ({
                              ...prev,
                              [item.id]: Math.min(99, (prev[item.id] || 0) + 1),
                            }))
                          }
                          className="flex size-7 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white sm:size-6"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="min-w-[68px] text-right font-display text-[13px] font-bold text-white tabular-nums">
                          {formatNaira(item.lineTotal)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.product.name}`}
                          onClick={() =>
                            setQtyMap((prev) => {
                              const next = { ...prev };
                              delete next[item.id];
                              return next;
                            })
                          }
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-white/50 hover:bg-white/10 hover:text-rose-300"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center md:justify-between lg:flex-col lg:items-stretch xl:flex-row xl:items-center xl:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {selection.items.length > 0 && (
              <button
                type="button"
                onClick={() => setPreviewOpen((v) => !v)}
                aria-expanded={previewOpen}
                aria-label={previewOpen ? "Hide selected products" : "Show selected products"}
                className="group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 p-1 pr-2 transition-colors hover:border-[#EAD08B]/60 hover:bg-white/10"
              >
                <div className="flex -space-x-2">
                  {selection.items.slice(0, 4).map((item) => (
                    <span
                      key={`thumb-${item.id}`}
                      className="relative block size-9 overflow-hidden rounded-lg bg-white/10 ring-2 ring-[#0D1A3D]"
                      title={`${item.product.name} (${item.qty})`}
                    >
                      {item.image ? (
                        <img
                          src={getCloudinaryUrl(item.image, "thumb")}
                          alt={item.product.name}
                          className="size-full object-cover object-[50%_18%]"
                        />
                      ) : (
                        <span className="flex size-full items-center justify-center text-white/60">
                          <Package className="size-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </span>
                  ))}
                  {selection.items.length > 4 && (
                    <span className="flex size-9 items-center justify-center rounded-lg bg-[#1B2F63] text-[10.5px] font-bold text-[#EAD08B] ring-2 ring-[#0D1A3D] tabular-nums">
                      +{selection.items.length - 4}
                    </span>
                  )}
                </div>
                {previewOpen ? (
                  <ChevronDown className="size-3.5 text-white/75 group-hover:text-white" aria-hidden="true" />
                ) : (
                  <ChevronUp className="size-3.5 text-white/75 group-hover:text-white" aria-hidden="true" />
                )}
              </button>
            )}

            <div className="min-w-0 space-y-0.5 text-xs tabular-nums">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#EAD08B]">
                  {selection.lines} {selection.lines === 1 ? "product" : "products"}
                </span>
                <span className="text-white/40">·</span>
                <span className="text-white/85">
                  {selection.totalUnits} {selection.totalUnits === 1 ? "unit" : "units"}
                  {selection.totalPieces > 0 ? ` (${selection.totalPieces} pcs)` : ""}
                </span>
                {selection.totalSavings > 0 && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                    Save {formatNaira(selection.totalSavings)}
                    {selection.volumeSavings > 0 && selection.volumeSavings < selection.totalSavings
                      ? ` (incl. ${formatNaira(selection.volumeSavings)} vol.)`
                      : ""}
                  </span>
                )}
              </div>
              <p className="text-white/75">
                Estimated total:{" "}
                <strong className="font-display text-base font-bold text-white">
                  {formatNaira(selection.estimatedTotal)}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0 md:items-center lg:grid lg:grid-cols-2 xl:flex xl:shrink-0 xl:items-center">
            <button
              type="button"
              disabled={selection.lines === 0}
              onClick={() => handleSubmit(false)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-transparent px-4 text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add to cart
            </button>
            <button
              type="button"
              disabled={selection.lines === 0}
              onClick={() => handleSubmit(true)}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EAD08B] px-5 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Checkout</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DistributorPromosTab({ activePromos = [], onGoQuickOrder }) {
  const [copiedCode, setCopiedCode] = useState("");

  async function copyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Copied promo code: ${code}`);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? "" : prev));
      }, 2000);
    } catch {
      toast.error("Could not copy code.");
    }
  }

  function formatExpiry(value) {
    if (!value) return "";
    const raw = String(value).length === 10 ? `${value}T00:00:00` : value;
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return String(value);
    return dt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
            Promos &amp; offers
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Copy eligible distributor promo codes to apply at checkout.
          </p>
        </div>
        {onGoQuickOrder && (
          <button
            type="button"
            onClick={onGoQuickOrder}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-[#162857] sm:h-9 sm:w-auto"
          >
            <ShoppingCart className="size-3.5" aria-hidden="true" />
            <span>Open quick order sheet</span>
          </button>
        )}
      </div>

      {activePromos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e3eaf4] bg-white px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-[#FEF8EA] text-[#9A7218] ring-1 ring-[#E9D5A1]">
            <Tag className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
            No active promo codes right now
          </h3>
          <p className="mt-1 max-w-md text-[13px] text-gray-500">
            Your distributor tier pricing is automatically applied across the catalog and quick order sheet.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activePromos.map((p) => {
            const isCopied = copiedCode === p.code;
            return (
              <div
                key={p.id || p._id || p.code}
                className="flex flex-col justify-between rounded-2xl border border-dashed border-[#C9A24B]/70 bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold text-[#0D1A3D]">
                      {p.code}
                    </span>
                    {p.audience && (
                      <span className="rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                        {p.audience}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium text-[#0D1A3D]">{p.title}</p>
                  <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                    {p.type === "Percentage"
                      ? `${p.value}% discount`
                      : p.type === "Fixed"
                        ? `${formatNaira(p.value)} off`
                        : p.type}
                    {p.minSpend > 0 ? ` · Min spend ${formatNaira(p.minSpend)}` : ""}
                    {p.endsAt ? ` · Ends ${formatExpiry(p.endsAt)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(p.code)}
                  className={`mt-4 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors active:scale-[0.98] sm:h-9 sm:w-fit ${
                    isCopied
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-[#DCE3EE] bg-white text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>Copy code</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DistributorApplicationTab({
  application,
  businessName,
  roleLabel,
  isApproved,
  embedded = false,
}) {
  return (
    <div className="space-y-5">
      {!embedded && (
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
            Distributor application
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track your distributor approval status and submitted business details.
          </p>
        </div>
      )}

      {!application && !isApproved ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e3eaf4] bg-white px-6 py-14 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-[#EEF1F7] text-[#0D1A3D]">
            <BadgeCheck className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
            No distributor application found
          </h3>
          <p className="mt-1 max-w-sm text-[13px] text-gray-500">
            Submit your business details once to unlock distributor tier pricing across Humaiddan Stores.
          </p>
          <Button
            asChild
            size="sm"
            shape="pill"
            className="mt-5 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
          >
            <Link href="/distributor/apply">Apply as a distributor</Link>
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A7A2E]">
                Current status
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#0D1A3D]">
                {application?.businessName || businessName || roleLabel}
              </h2>
            </div>
            <StatusBadge
              status={isApproved ? "Approved" : application?.status || "Pending"}
            />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Submitted", done: true },
              { label: "Under review", done: Boolean(application || isApproved) },
              {
                label: application?.status === "Rejected" ? "Rejected" : "Approved",
                done: isApproved || application?.status === "Rejected",
              },
            ].map((step, i) => (
              <div
                key={step.label}
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
                  step.done
                    ? "border-[#0D1A3D]/15 bg-[#EEF1F7] text-[#0D1A3D]"
                    : "border-[#E7ECF4] bg-[#F8FAFD] text-gray-400"
                }`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    step.done
                      ? "bg-[#0D1A3D] text-[#EAD08B]"
                      : "bg-white text-gray-400 ring-1 ring-gray-200"
                  }`}
                >
                  {step.done ? <Check className="size-3" strokeWidth={2.5} /> : i + 1}
                </span>
                <span>{step.label}</span>
              </div>
            ))}
          </div>

          {application?.reviewerNote && (
            <div className="mt-5 rounded-xl border border-[#EADCC0] bg-[#FEFBF3] px-4 py-3 text-xs text-[#6B5D42]">
              <strong className="text-[#0D1A3D]">Reviewer note:</strong>{" "}
              {application.reviewerNote}
            </div>
          )}

          {application && (
            <dl className="mt-6 grid gap-4 border-t border-[#EDF1F7] pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Contact
                </dt>
                <dd className="mt-0.5 font-medium text-[#0D1A3D]">
                  {application.contactName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Email
                </dt>
                <dd className="mt-0.5 text-[#334155]">{application.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Phone
                </dt>
                <dd className="mt-0.5 text-[#334155] tabular-nums">
                  {application.phone}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Location
                </dt>
                <dd className="mt-0.5 text-[#334155]">
                  {[application.city, application.state].filter(Boolean).join(", ") || "-"}
                </dd>
              </div>
              {application.channel && (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                    Sales channel
                  </dt>
                  <dd className="mt-0.5 text-[#334155]">{application.channel}</dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Monthly volume
                </dt>
                <dd className="mt-0.5 text-[#334155]">
                  {application.monthlyBudget || "-"}
                </dd>
              </div>
            </dl>
          )}

          {application?.status === "Rejected" && (
            <div className="mt-6 border-t border-[#EDF1F7] pt-5">
              <Button
                asChild
                size="sm"
                shape="pill"
                className="bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
              >
                <Link href="/distributor/apply">Reapply with updated details</Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const UPGRADE_VOLUME_OPTIONS = [
  { value: "", label: "Select estimated monthly volume (optional)" },
  { value: "₦250,000 – ₦500,000 / month", label: "₦250,000 – ₦500,000 / month" },
  { value: "₦500,000 – ₦1,000,000 / month", label: "₦500,000 – ₦1,000,000 / month" },
  { value: "₦1,000,000 – ₦2,500,000 / month", label: "₦1,000,000 – ₦2,500,000 / month" },
  { value: "₦2,500,000+ / month", label: "₦2,500,000+ / month" },
];

export function PremiumUpgradeCard({
  upgradeRequest = null,
  onRequested,
  compact = false,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [openForm, setOpenForm] = useState(false);
  const [monthlyBudget, setMonthlyBudget] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isPending = upgradeRequest?.status === "Pending";
  const isRejected = upgradeRequest?.status === "Rejected";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!liveApi) {
      toast.info("Live API is required to submit an upgrade request.");
      return;
    }
    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        toast.error("Your session expired. Sign in again.");
        return;
      }
      const res = await commerceApi.requestPremiumUpgrade(
        { monthlyBudget, note: note.trim() },
        token
      );
      toast.success(res?.message || "Upgrade request submitted!");
      setOpenForm(false);
      setNote("");
      onRequested?.(res?.data || null);
    } catch (err) {
      toast.error(err?.message || "Could not submit upgrade request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5CFA0] bg-gradient-to-br from-[#FEFBF3] via-white to-[#F7F9FD] shadow-[0_2px_10px_rgba(142,101,20,0.06)]">
      <div
        className={`flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
          compact ? "p-4" : "p-5 sm:p-6"
        }`}
      >
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B] shadow-2xs">
            <Crown className="size-5" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                Upgrade to Premium Distributor
              </h2>
              {isPending && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-900 ring-1 ring-inset ring-amber-300">
                  Pending review
                </span>
              )}
              {isRejected && !openForm && (
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                  Declined
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#526071]">
              {isPending
                ? "Your request is with our admin team. You will receive an email once your Premium Wholesale tier is activated."
                : isRejected
                  ? upgradeRequest?.reviewerNote
                    ? `Previous request declined: ${upgradeRequest.reviewerNote}`
                    : "Your previous request was declined. You can reapply below with updated order volume details."
                  : "Unlock lower Premium Wholesale pricing, priority restock allocation, and deeper bulk savings across every product."}
            </p>
          </div>
        </div>

        {!isPending && !openForm && (
          <button
            type="button"
            onClick={() => setOpenForm(true)}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-[#EAD08B] shadow-xs transition-colors hover:bg-[#162857]"
          >
            <Crown className="size-3.5" aria-hidden="true" />
            <span>{isRejected ? "Request again" : "Request upgrade"}</span>
          </button>
        )}
      </div>

      {openForm && !isPending && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 border-t border-[#ECE1C8] bg-white/85 px-5 py-4 sm:px-6"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#0D1A3D]">
                Estimated monthly volume
              </label>
              <div className="mt-1">
                <Select
                  value={monthlyBudget}
                  onValueChange={setMonthlyBudget}
                  size="md"
                  className="h-10 rounded-xl"
                  options={UPGRADE_VOLUME_OPTIONS}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="upgrade-note-input"
                className="block text-[11px] font-semibold text-[#0D1A3D]"
              >
                Short note <span className="font-normal text-[#64748B]">(optional)</span>
              </label>
              <input
                id="upgrade-note-input"
                type="text"
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Ordering 20+ bundles monthly for 2 shops"
                className="mt-1 h-10 w-full rounded-xl border border-[#DCE3EE] bg-white px-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setOpenForm(false)}
              className="inline-flex h-9 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#526379] hover:border-[#0D1A3D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-[#EAD08B] hover:bg-[#162857] disabled:opacity-55"
            >
              {submitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Crown className="size-3.5" />
              )}
              <span>Submit upgrade request</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function DistributorBusinessProfileTab({
  user,
  isApproved,
  isPremium = false,
  application = null,
  upgradeRequest = null,
  onUpgradeRequested,
  roleLabel = "Distributor",
  initialSubTab = "profile",
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const liveApi = isApiConfigured();
  const existing = user?.businessProfile || {};
  const [subTab, setSubTab] = useState(
    initialSubTab === "application" ? "application" : "profile"
  );

  const [form, setForm] = useState({
    businessName: user?.businessName || "",
    logoUrl: existing.logoUrl || "",
    businessAddress: existing.businessAddress || "",
    businessCity: existing.businessCity || "",
    businessState: existing.businessState || "Lagos",
    businessPhone: existing.businessPhone || user?.phone || "",
    whatsapp: existing.whatsapp || "",
    bio: existing.bio || "",
  });
  const [logoProgress, setLogoProgress] = useState(null);
  const [logoUploadId, setLogoUploadId] = useState(null);
  const logoAbortRef = useRef(null);
  const uploadingLogo = logoProgress !== null;
  const [saving, setSaving] = useState(false);

  async function handleLogoFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a PNG, JPG, or WebP logo image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Distributor logo must be 2 MB or smaller.");
      return;
    }

    if (!liveApi) {
      const previewUrl = URL.createObjectURL(file);
      setForm((prev) => ({ ...prev, logoUrl: previewUrl }));
      toast.success("Logo preview updated (offline mode).");
      return;
    }

    if (logoAbortRef.current) {
      logoAbortRef.current.abort();
      logoAbortRef.current = null;
    }
    const previousUploadId = logoUploadId;
    const controller = new AbortController();
    logoAbortRef.current = controller;

    setLogoProgress(0);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again to upload your logo.");
      const uploaded = await uploadDistributorLogoToCloudinary(file, token, {
        signal: controller.signal,
        onProgress: (pct) => {
          if (logoAbortRef.current === controller) {
            setLogoProgress(pct);
          }
        },
      });
      if (logoAbortRef.current !== controller) return;
      if (!uploaded?.secureUrl) {
        throw new Error("Could not upload logo image.");
      }

      setForm((prev) => ({ ...prev, logoUrl: uploaded.secureUrl }));
      setLogoUploadId(uploaded.id || null);
      toast.success("Logo uploaded. Click Save business profile to publish.");

      if (previousUploadId && previousUploadId !== uploaded.id) {
        commerceApi.deleteMyUpload(previousUploadId, token).catch(() => {});
      }
    } catch (err) {
      if (logoAbortRef.current !== controller) return;
      if (isAbortError(err)) {
        toast.info("Logo upload cancelled.");
      } else {
        toast.error(err?.message || "Could not upload logo.");
      }
    } finally {
      if (logoAbortRef.current === controller) {
        logoAbortRef.current = null;
        setLogoProgress(null);
      }
    }
  }

  function handleCancelLogoUpload() {
    if (logoAbortRef.current) {
      logoAbortRef.current.abort();
      logoAbortRef.current = null;
    }
    setLogoProgress(null);
  }

  async function handleRemoveLogo() {
    handleCancelLogoUpload();
    const uploadId = logoUploadId;
    setForm((prev) => ({ ...prev, logoUrl: "" }));
    setLogoUploadId(null);

    if (uploadId && liveApi) {
      try {
        const token = await getValidAccessToken();
        if (token) await commerceApi.deleteMyUpload(uploadId, token);
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form.businessName.trim()) {
      toast.error("Please enter your business name.");
      return;
    }

    if (!liveApi) {
      setUser({
        ...(user || {}),
        businessName: form.businessName.trim(),
        businessProfile: { ...form },
      });
      toast.success("Business profile saved (preview mode).");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.updateMyBusinessProfile(
        {
          businessName: form.businessName.trim(),
          logoUrl: form.logoUrl.trim(),
          businessAddress: form.businessAddress.trim(),
          businessCity: form.businessCity.trim(),
          businessState: form.businessState.trim(),
          businessPhone: form.businessPhone.trim(),
          whatsapp: form.whatsapp.trim(),
          bio: form.bio.trim(),
        },
        token
      );
      if (res?.user) setUser(res.user);
      toast.success("Business profile saved.");
    } catch (err) {
      toast.error(err?.message || "Could not save business profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
            Business profile
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your distributor directory listing and review your approval status.
          </p>
        </div>
        <Link
          href="/distributors"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
        >
          <span>View public directory</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Unified Tab Switcher: Business Profile | Application Status */}
      {(isApproved || application) && (
        <div
          role="tablist"
          aria-label="Business profile sections"
          className="inline-flex rounded-xl bg-[#F1F5FA] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "profile"}
            onClick={() => setSubTab("profile")}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === "profile"
                ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                : "text-[#5B6C84] hover:text-[#0D1A3D]"
            }`}
          >
            <Building2 className="size-3.5" aria-hidden="true" />
            <span>Business profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "application"}
            onClick={() => setSubTab("application")}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors ${
              subTab === "application"
                ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                : "text-[#5B6C84] hover:text-[#0D1A3D]"
            }`}
          >
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            <span>Application status</span>
          </button>
        </div>
      )}

      {subTab === "application" && (isApproved || application) ? (
        <DistributorApplicationTab
          embedded
          application={application}
          businessName={form.businessName || user?.businessName}
          roleLabel={roleLabel}
          isApproved={isApproved}
        />
      ) : (
        <>
          {isApproved && !isPremium && (
            <PremiumUpgradeCard
              upgradeRequest={upgradeRequest}
              onRequested={onUpgradeRequested}
              compact
            />
          )}

          {/* Listing Visibility Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-xs ${
          isApproved
            ? "border-[#CDE0D5] bg-[#F4F7F5] text-[#1D5438]"
            : "border-[#EADCC0] bg-[#FEFBF3] text-[#6B5D42]"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${isApproved ? "bg-emerald-500" : "bg-amber-500"}`}
          />
          <p>
            {isApproved ? (
              <>
                <strong className="font-semibold text-[#0D1A3D]">Listed publicly.</strong>{" "}
                Your business appears on the public Distributors page grouped under{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {form.businessState || "your state"}
                </strong>.
              </>
            ) : (
              <>
                <strong className="font-semibold text-[#0D1A3D]">Hidden until approved.</strong>{" "}
                You can prepare your logo and address now; your listing appears publicly once an admin approves your account.
              </>
            )}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-7"
      >
        {/* Business Logo Uploader */}
        <div className="flex flex-col items-start gap-5 border-b border-[#EDF1F7] pb-6 sm:flex-row sm:items-center">
          <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E3EAF4] bg-[#F7F9FC]">
            {form.logoUrl ? (
              <Image
                src={getCloudinaryUrl(form.logoUrl, "thumb")}
                alt={form.businessName || "Business logo"}
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            ) : (
              <Building2 className="size-8 text-[#94A3B8]" strokeWidth={1.5} aria-hidden="true" />
            )}
          </div>
          <div className="space-y-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Business logo
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Square PNG, JPG, or WebP up to 2 MB. Uploads automatically when selected.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]">
                <ImagePlus className="size-3.5" aria-hidden="true" />
                <span>{uploadingLogo ? "Uploading…" : form.logoUrl ? "Replace logo" : "Upload logo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoFile}
                  disabled={uploadingLogo}
                  className="sr-only"
                />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  disabled={uploadingLogo}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E3EAF4] bg-white px-3.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
            {uploadingLogo && (
              <UploadProgress
                label="Business logo"
                value={logoProgress}
                onCancel={handleCancelLogoUpload}
                cancelLabel="Stop"
              />
            )}
          </div>
        </div>

        {/* Fields */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="bp-name" label="Business name" required>
            <Input
              id="bp-name"
              required
              value={form.businessName}
              onChange={(e) => setForm((prev) => ({ ...prev, businessName: e.target.value }))}
              placeholder="e.g. Zainab Style Hub"
            />
          </FormField>

          <FormField id="bp-state" label="State (for directory grouping)" required>
            <Select
              id="bp-state"
              value={form.businessState}
              onValueChange={(val) => setForm((prev) => ({ ...prev, businessState: val }))}
              options={NIGERIAN_STATES}
            />
          </FormField>

          <FormField id="bp-city" label="City / Area" required>
            <Input
              id="bp-city"
              required
              value={form.businessCity}
              onChange={(e) => setForm((prev) => ({ ...prev, businessCity: e.target.value }))}
              placeholder="e.g. Ikeja, Wuse II, Onitsha"
            />
          </FormField>

          <FormField id="bp-address" label="Business / Storefront address" required>
            <Input
              id="bp-address"
              required
              value={form.businessAddress}
              onChange={(e) => setForm((prev) => ({ ...prev, businessAddress: e.target.value }))}
              placeholder="Street, plaza, landmark"
            />
          </FormField>

          <FormField id="bp-phone" label="Business phone">
            <PhoneInput
              id="bp-phone"
              value={form.businessPhone}
              onChange={(e) => setForm((prev) => ({ ...prev, businessPhone: e.target.value }))}
              placeholder="e.g. +234 802 553 9901"
            />
          </FormField>

          <FormField id="bp-whatsapp" label="WhatsApp number" hint="Optional - defaults to business phone">
            <PhoneInput
              id="bp-whatsapp"
              value={form.whatsapp}
              onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
              placeholder="e.g. +234 802 553 9901"
            />
          </FormField>
        </div>

        <FormField id="bp-bio" label="Short business description" hint="Up to 400 characters">
          <textarea
            id="bp-bio"
            rows={3}
            maxLength={400}
            value={form.bio}
            onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
            placeholder="Tell buyers what you stock, store hours, or pickup availability."
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
        </FormField>

        <div className="flex items-center justify-end border-t border-[#EDF1F7] pt-5">
          <Button
            type="submit"
            size="sm"
            shape="pill"
            disabled={saving || uploadingLogo}
            className="h-11 w-full bg-[#0D1A3D] px-6 text-xs font-semibold normal-case tracking-normal text-white active:scale-[0.98] hover:bg-[#162857] sm:h-10 sm:w-auto"
          >
            {saving ? "Saving…" : "Save business profile"}
          </Button>
        </div>
      </form>
        </>
      )}
    </div>
  );
}

export function DistributorPricingTab({
  catalog = [],
  role = "wholesale",
  onGoQuickOrder,
  onAddBulkToCart,
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("all");
  const [likedOnly, setLikedOnly] = useState(false);
  const [sortBy, setSortBy] = useState("default");

  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const wishlistOrderMap = useMemo(() => buildWishlistOrderMap(wishlistIds), [wishlistIds]);

  const likedCount = useMemo(
    () => catalog.filter((p) => getLikedRank(p, wishlistOrderMap) >= 0).length,
    [catalog, wishlistOrderMap]
  );

  function handleToggleLike(product) {
    const toggleId = getWishlistToggleId(product, wishlistOrderMap);
    if (!toggleId) return;
    const added = toggleWishlist(toggleId);
    if (added === true) {
      toast.success(`Liked ${product.name} — moved to top`);
    } else if (added === false) {
      toast.info(`Removed ${product.name} from liked products`);
    }
  }

  const isPremium = role === "premium_wholesale";

  const categoryCounts = useMemo(() => {
    const counts = { All: catalog.length };
    catalog.forEach((p) => {
      const cat = p.categoryName || p.category;
      if (cat && typeof cat === "string") {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });
    return counts;
  }, [catalog]);

  const categories = useMemo(() => Object.keys(categoryCounts), [categoryCounts]);

  const rows = useMemo(() => {
    const mapped = catalog
      .map((p) => {
        const meta = getUnitMeta(p);
        const pcsPerPack = getBundleSize(p);
        const stockStatus = resolveStockStatus(p);
        const unavailable = ["Coming Soon", "Out of Stock"].includes(stockStatus);
        const hiddenPrice = shouldHideProductPrice(p);
        const retailPrice = Number(p.retailPrice) || 0;
        const wholesalePrice = getEffectiveWholesalePrice(p);
        const premiumPrice = getEffectivePremiumWholesalePrice(p);
        const yourPrice = hiddenPrice ? 0 : getUnitPriceForRole(p, role);
        const yourMoq = getEffectiveMinOrderQtyForRole(p, role);
        const savingsAmount =
          !hiddenPrice && retailPrice > yourPrice ? retailPrice - yourPrice : 0;
        const savingsPct =
          savingsAmount > 0 && retailPrice > 0
            ? Math.round((savingsAmount / retailPrice) * 100)
            : 0;
        const extraPremSavingPct =
          !isPremium &&
          !hiddenPrice &&
          wholesalePrice &&
          premiumPrice &&
          premiumPrice < wholesalePrice
            ? Math.round(((wholesalePrice - premiumPrice) / wholesalePrice) * 100)
            : 0;

        return {
          product: p,
          id: p.id || p._id,
          likedRank: getLikedRank(p, wishlistOrderMap),
          liked: getLikedRank(p, wishlistOrderMap) >= 0,
          name: p.name || "Product",
          slug: p.slug || "",
          sku: p.sku || "",
          category: p.categoryName || p.category || "General",
          image: Array.isArray(p.images) ? p.images[0] : "",
          meta,
          pcsPerPack,
          stockStatus,
          unavailable,
          hiddenPrice,
          retailPrice,
          wholesalePrice,
          premiumPrice,
          yourPrice,
          yourMoq,
          savingsAmount,
          savingsPct,
          extraPremSavingPct,
          stdMoq: getStandardMinQty(p),
          distMoq: getDistributorMinQty(p),
          premMoq: getPremiumDistributorMinQty(p),
        };
      })
      .filter((r) => {
        if (category !== "All" && r.category !== category) return false;
        if (stockFilter === "available" && r.unavailable) return false;
        if (stockFilter === "coming" && r.stockStatus !== "Coming Soon") return false;
        if (likedOnly && !r.liked) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const hay = `${r.name} ${r.sku} ${r.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    // Always pin liked products to the top, then apply the selected sort within each group.
    mapped.sort((a, b) => {
      if (a.liked !== b.liked) return a.liked ? -1 : 1;
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "price_asc") {
        return (a.yourPrice || Infinity) - (b.yourPrice || Infinity);
      }
      if (sortBy === "saving_desc") {
        return b.savingsPct - a.savingsPct;
      }
      if (a.liked && b.liked && a.likedRank !== b.likedRank) {
        return b.likedRank - a.likedRank;
      }
      return 0;
    });
    return mapped;
  }, [catalog, category, stockFilter, likedOnly, query, role, sortBy, isPremium, wishlistOrderMap]);

  const stats = useMemo(() => {
    const priced = rows.filter((r) => !r.hiddenPrice && r.retailPrice > 0);
    const discounted = priced.filter((r) => r.savingsPct > 0);
    const avgSaving =
      discounted.length > 0
        ? Math.round(discounted.reduce((s, r) => s + r.savingsPct, 0) / discounted.length)
        : 0;
    const availableCount = rows.filter(
      (r) => !["Coming Soon", "Out of Stock"].includes(r.stockStatus)
    ).length;
    return { total: rows.length, availableCount, avgSaving, discountedCount: discounted.length };
  }, [rows]);

  function handleDownloadCsv() {
    if (rows.length === 0) {
      toast.info("No products to export.");
      return;
    }
    const header = [
      "Product",
      "SKU",
      "Category",
      "Unit",
      "Availability",
      "Standard Price (NGN)",
      "Distributor Price (NGN)",
      "Distributor Min Qty",
      "Premium Price (NGN)",
      "Premium Min Qty",
      "Your Saving (%)",
    ];
    const body = rows.map((r) => [
      r.name,
      r.sku,
      r.category,
      r.meta.label,
      r.stockStatus,
      r.hiddenPrice ? "TBD" : r.retailPrice,
      r.hiddenPrice ? "TBD" : r.wholesalePrice ?? r.retailPrice,
      r.distMoq,
      r.hiddenPrice ? "TBD" : r.premiumPrice ?? r.wholesalePrice ?? r.retailPrice,
      r.premMoq,
      r.hiddenPrice ? "-" : `${r.savingsPct}%`,
    ]);
    const csv = [header, ...body]
      .map((line) => line.map((cell) => csvCell(cell)).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `humaiddan-distribution-pricing-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} product prices to CSV`);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
              Distribution pricing
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                isPremium
                  ? "bg-[#FEF8EA] text-[#8E6514] ring-[#E9D5A1]"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }`}
            >
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              <span>{isPremium ? "Premium Distributor" : "Distributor"}</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Live wholesale and premium bulk rates with minimum order quantities across the catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => window.print()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] disabled:opacity-45"
          >
            <Printer className="size-3.5" aria-hidden="true" />
            <span>Print</span>
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={handleDownloadCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] disabled:opacity-45"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          {onGoQuickOrder && (
            <button
              type="button"
              onClick={onGoQuickOrder}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
            >
              <ShoppingCart className="size-3.5" aria-hidden="true" />
              <span>Quick order sheet</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Compact Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
            Products shown
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0D1A3D] tabular-nums">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {stats.availableCount} available to order now
          </p>
        </div>
        <div className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
            Your active tier
          </p>
          <p className="mt-1.5 font-display text-xl font-bold text-[#0D1A3D]">
            {isPremium ? "Premium rate" : "Distributor rate"}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {isPremium
              ? "Lowest bulk tier unlocked on every item"
              : "Applied automatically at checkout & quick order"}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-[#F3FBF7] to-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-800">
            Average saving
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.avgSaving > 0 ? `${stats.avgSaving}% off` : "—"}
          </p>
          <p className="mt-0.5 text-xs text-emerald-800/80">
            Compared to standard pricing ({stats.discountedCount} items)
          </p>
        </div>
      </div>

      {/* Search + Filters + Sort */}
      <div className="space-y-3 rounded-2xl border border-[#e3eaf4] bg-white p-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-4 print:hidden">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              type="search"
              enterKeyHint="search"
              autoCapitalize="none"
              autoCorrect="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product or SKU…"
              className="h-10 rounded-xl border-[#e3eaf4] bg-[#F8FAFC] pl-9 pr-9 text-sm sm:text-xs [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#F1F5FA] p-1">
              {[
                { id: "all", label: "All items" },
                { id: "available", label: "In stock" },
                { id: "coming", label: "Coming soon" },
              ].map((opt) => {
                const active = stockFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStockFilter(opt.id)}
                    className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                        : "text-[#5B6C84] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setLikedOnly((v) => !v)}
              disabled={likedCount === 0 && !likedOnly}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                likedOnly
                  ? "border-[#D4B46A] bg-[#FEF8EA] text-[#7A540E]"
                  : "border-[#DCE3EE] bg-[#FAFBFD] text-[#526379] hover:border-[#E5CFA0] hover:text-[#7A540E]"
              }`}
            >
              <Heart
                className={`size-3.5 ${likedOnly ? "fill-[#D4A024] text-[#A16E12]" : ""}`}
                aria-hidden="true"
              />
              <span>Liked ({likedCount})</span>
            </button>

            <div className="w-[164px]">
              <Select
                value={sortBy}
                onValueChange={setSortBy}
                size="sm"
                className="h-10 rounded-xl"
                options={[
                  { value: "default", label: "Sort: Default" },
                  { value: "name", label: "Name (A–Z)" },
                  { value: "price_asc", label: "Lowest price" },
                  { value: "saving_desc", label: "Highest saving %" },
                ]}
              />
            </div>
          </div>
        </div>

        {categories.length > 1 && (
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 sm:flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === cat
                    ? "bg-[#0D1A3D] text-white"
                    : "border border-[#e3eaf4] bg-[#FAFBFD] text-[#526379] hover:border-[#0D1A3D]/30 hover:text-[#0D1A3D]"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    category === cat
                      ? "bg-white/20 text-white"
                      : "bg-[#EEF2F7] text-[#64748B]"
                  }`}
                >
                  {categoryCounts[cat]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Price List */}
      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 ring-1 ring-gray-200/70">
              <Package className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
              No matching products
            </h3>
            <p className="mt-1 text-[13px] text-gray-500">
              Try clearing your search or choosing another category.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile / Tablet / POS Cards (zero horizontal scroll at 1024×768) */}
            <div className="grid grid-cols-1 divide-y divide-[#EDF1F7] md:grid-cols-2 md:gap-3 md:divide-y-0 md:bg-[#F5F7FA] md:p-3 xl:hidden">
              {rows.map((r) => (
                <div key={`m-${r.id}`} className={`space-y-3 p-4 md:rounded-xl md:border md:border-[#E3EAF4] md:bg-white ${r.liked ? "bg-[#FAFBFD] md:bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A]" : "bg-white"}`}>
                  <div className="flex items-start gap-3">
                    <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F4F6FA]">
                      {r.image ? (
                        <Image
                          src={getCloudinaryUrl(r.image, "thumb")}
                          alt={r.name}
                          fill
                          sizes="48px"
                          className="object-cover object-[50%_18%]"
                        />
                      ) : (
                        <Package className="size-4 text-[#94A3B8]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                          {r.name}
                        </p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {r.savingsPct > 0 && !r.hiddenPrice && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              -{r.savingsPct}%
                            </span>
                          )}
                          <LikeProductButton
                            liked={r.liked}
                            name={r.name}
                            onClick={() => handleToggleLike(r.product)}
                          />
                        </div>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {r.sku ? `${r.sku} · ` : ""}
                        {r.meta.type === "bundle"
                          ? `Bundle (${r.meta.bundleSize} pcs)`
                          : r.meta.label}
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={r.stockStatus} />
                      </div>
                    </div>
                  </div>

                  {r.hiddenPrice ? (
                    <div className="rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] px-3 py-2 text-center text-xs font-medium text-[#64748B]">
                      Price announced on arrival
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] p-2.5 text-center tabular-nums">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#64748B]">
                          Standard
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#64748B]">
                          {formatNaira(r.retailPrice)}
                        </p>
                        <p className="text-[10px] text-[#94A3B8]">Min {r.stdMoq}</p>
                      </div>
                      <div
                        className={`rounded-lg py-0.5 ${
                          !isPremium ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : ""
                        }`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-emerald-800">
                          Distributor
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#0D1A3D]">
                          {formatNaira(r.wholesalePrice ?? r.retailPrice)}
                        </p>
                        <p className="text-[10px] text-[#64748B]">Min {r.distMoq}</p>
                      </div>
                      <div
                        className={`rounded-lg py-0.5 ${
                          isPremium ? "bg-[#FEF8EA] ring-1 ring-inset ring-[#E9D5A1]" : ""
                        }`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#8E6514]">
                          Premium
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#0D1A3D]">
                          {formatNaira(r.premiumPrice ?? r.wholesalePrice ?? r.retailPrice)}
                        </p>
                        <p className="text-[10px] text-[#64748B]">Min {r.premMoq}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
                    {r.slug && (
                      <Link
                        href={`/products/${encodeURIComponent(r.slug)}`}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                      >
                        <span>View</span>
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    )}
                    {onAddBulkToCart && !r.unavailable && !r.hiddenPrice && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddBulkToCart([{ product: r.product, quantity: r.yourMoq }], false)
                        }
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white hover:bg-[#162857]"
                      >
                        <Plus className="size-3" aria-hidden="true" />
                        <span>Add {r.yourMoq}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop & Big-Screen Table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EEF2F7] bg-[#F8FAFC] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                    <th className="px-5 py-3">Product</th>
                    <th className="px-3 py-3 text-right">Standard</th>
                    <th
                      className={`px-3 py-3 text-right ${
                        !isPremium ? "bg-emerald-50/70 text-emerald-800" : ""
                      }`}
                    >
                      Distributor {!isPremium ? "· Your tier" : ""}
                    </th>
                    <th
                      className={`px-3 py-3 text-right ${
                        isPremium ? "bg-[#FEF8EA]/80 text-[#8E6514]" : ""
                      }`}
                    >
                      Premium {isPremium ? "· Your tier" : ""}
                    </th>
                    <th className="px-3 py-3 text-center">Saving</th>
                    <th className="px-5 py-3 text-right">Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className={`transition-colors ${
                        r.liked ? "bg-[#FAFBFD] shadow-[inset_3px_0_0_#D4B46A] hover:bg-[#F3F6FC]" : "hover:bg-[#FAFBFD]"
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <LikeProductButton
                            liked={r.liked}
                            name={r.name}
                            onClick={() => handleToggleLike(r.product)}
                          />
                          <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F4F6FA]">
                            {r.image ? (
                              <Image
                                src={getCloudinaryUrl(r.image, "thumb")}
                                alt={r.name}
                                fill
                                sizes="40px"
                                className="object-cover object-[50%_18%]"
                              />
                            ) : (
                              <Package className="size-4 text-[#94A3B8]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-display text-[13px] font-semibold text-[#0D1A3D]">
                                {r.name}
                              </p>
                              {r.liked && (
                                <span className="shrink-0 rounded-full bg-[#FEF8EA] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] print:hidden">
                                  Liked
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                              {r.sku && <span className="font-mono text-[10.5px]">{r.sku}</span>}
                              <span>
                                ·{" "}
                                {r.meta.type === "bundle"
                                  ? `${r.meta.label} (${r.meta.bundleSize} pcs)`
                                  : r.meta.label}
                              </span>
                              <StatusBadge status={r.stockStatus} />
                            </div>
                          </div>
                        </div>
                      </td>

                      {r.hiddenPrice ? (
                        <td
                          colSpan={4}
                          className="px-3 py-3.5 text-center text-xs font-medium text-[#64748B]"
                        >
                          Price announced on arrival
                        </td>
                      ) : (
                        <>
                          <td className="px-3 py-3.5 text-right tabular-nums">
                            <p className="font-medium text-[#64748B]">
                              {formatNaira(r.retailPrice)}
                            </p>
                            <p className="text-[10.5px] text-[#94A3B8]">
                              {r.meta.type === "bundle" && r.pcsPerPack > 1
                                ? `${formatNaira(Math.round(r.retailPrice / r.pcsPerPack))}/pc · `
                                : ""}
                              Min {r.stdMoq}
                            </p>
                          </td>
                          <td
                            className={`px-3 py-3.5 text-right tabular-nums ${
                              !isPremium ? "bg-emerald-50/40" : ""
                            }`}
                          >
                            <p className={`font-semibold ${!isPremium ? "text-emerald-800" : "text-[#0D1A3D]"}`}>
                              {formatNaira(r.wholesalePrice ?? r.retailPrice)}
                            </p>
                            <p className="text-[10.5px] text-[#64748B]">
                              {r.meta.type === "bundle" && r.pcsPerPack > 1
                                ? `${formatNaira(Math.round((r.wholesalePrice ?? r.retailPrice) / r.pcsPerPack))}/pc · `
                                : ""}
                              Min {r.distMoq}
                            </p>
                          </td>
                          <td
                            className={`px-3 py-3.5 text-right tabular-nums ${
                              isPremium ? "bg-[#FEF8EA]/50" : ""
                            }`}
                          >
                            <p className={`font-semibold ${isPremium ? "text-[#8E6514]" : "text-[#0D1A3D]"}`}>
                              {formatNaira(r.premiumPrice ?? r.wholesalePrice ?? r.retailPrice)}
                            </p>
                            <p className="text-[10.5px] text-[#64748B]">
                              {r.meta.type === "bundle" && r.pcsPerPack > 1
                                ? `${formatNaira(Math.round((r.premiumPrice ?? r.wholesalePrice ?? r.retailPrice) / r.pcsPerPack))}/pc · `
                                : ""}
                              Min {r.premMoq}
                            </p>
                            {r.extraPremSavingPct > 0 && (
                              <span className="mt-0.5 inline-block text-[9.5px] font-semibold text-[#8E6514]">
                                Extra {r.extraPremSavingPct}% off
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 text-center tabular-nums">
                            {r.savingsPct > 0 ? (
                              <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                -{r.savingsPct}%
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                        </>
                      )}

                      <td className="px-5 py-3.5 text-right print:hidden">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {onAddBulkToCart && !r.unavailable && !r.hiddenPrice && (
                            <button
                              type="button"
                              title={`Add minimum order (${r.yourMoq})`}
                              onClick={() =>
                                onAddBulkToCart([{ product: r.product, quantity: r.yourMoq }], false)
                              }
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#162857]"
                            >
                              <Plus className="size-3" aria-hidden="true" />
                              <span>Add {r.yourMoq}</span>
                            </button>
                          )}
                          {r.slug && (
                            <Link
                              href={`/products/${encodeURIComponent(r.slug)}`}
                              title="View product"
                              className="inline-flex size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                            >
                              <ExternalLink className="size-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
