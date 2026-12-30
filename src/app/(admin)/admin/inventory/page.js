"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { matchesSmartSearch } from "@/lib/smart-search";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Boxes,
  Check,
  CheckCircle2,
  Download,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Warehouse,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import {
  AdminPageHeader,
  KpiHintSkeleton,
  KpiValueSkeleton,
  MoqMismatchBadge,
  StatusBadge,
} from "@/components/admin/AdminWidgets";
import {
  DEFAULT_LOW_STOCK_THRESHOLD,
  getLowStockThreshold,
  getStockMoqMismatch,
  getUnitMeta,
  resolveStockStatus,
} from "@/services";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const STATUS_TABS = [
  { id: "all", label: "All", dot: null },
  { id: "In Stock", label: "In stock", dot: "bg-emerald-500" },
  { id: "Limited Stock", label: "Limited", dot: "bg-orange-500" },
  { id: "Low Stock", label: "Low stock", dot: "bg-amber-500" },
  { id: "Out of Stock", label: "Out of stock", dot: "bg-rose-500" },
  { id: "Coming Soon", label: "Coming soon", dot: "bg-slate-400" },
];

const UNIT_FILTER_OPTIONS = [
  { value: "all", label: "All units" },
  { value: "bundle", label: "Bundles", dot: "bg-[#0D1A3D]" },
  { value: "bale", label: "Bales", dot: "bg-amber-500" },
  { value: "piece", label: "Pieces", dot: "bg-slate-500" },
];

function getInventoryDisplayStatus(
  stock,
  threshold = DEFAULT_LOW_STOCK_THRESHOLD,
  currentStatus = "In Stock"
) {
  if (currentStatus === "Coming Soon") return "Coming Soon";
  if (stock <= 0) return "Out of Stock";
  if (stock <= threshold) return "Low Stock";
  if (threshold > 0 && stock <= threshold * 2) return "Limited Stock";
  return "In Stock";
}

function getStockUnitWord(unitMeta, count) {
  if (unitMeta.type === "bale") return count === 1 ? "bale" : "bales";
  if (unitMeta.type === "piece") return count === 1 ? "piece" : "pieces";
  return count === 1 ? "bundle" : "bundles";
}

function summarizeUnits(rows) {
  let bundles = 0;
  let bales = 0;
  let pieces = 0;
  for (const p of rows) {
    const qty = Number(p.totalStock ?? p.onHand ?? 0);
    if (qty <= 0) continue;
    const u = getUnitMeta(p).type;
    if (u === "bale") bales += qty;
    else if (u === "piece") pieces += qty;
    else bundles += qty;
  }
  return [
    bundles > 0 && {
      value: bundles,
      label: bundles === 1 ? "bundle" : "bundles",
    },
    bales > 0 && {
      value: bales,
      label: bales === 1 ? "bale" : "bales",
    },
    pieces > 0 && {
      value: pieces,
      label: pieces === 1 ? "piece" : "pieces",
    },
  ].filter(Boolean);
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportInventoryCsv(rows) {
  const headers = [
    "Product",
    "SKU",
    "Category",
    "Sold As",
    "Pieces Per Bundle",
    "Stock Count",
    "Unit",
    "Stock Status",
  ];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((p) => {
      const stock = Number(p.totalStock ?? p.onHand ?? 0);
      const unitMeta = getUnitMeta(p);
      const pcsPerBundle = unitMeta.type === "bundle" ? unitMeta.bundleSize : "";
      return [
        p.name || p.productName || "",
        p.sku || "",
        p.categoryName || "",
        unitMeta.label,
        pcsPerBundle,
        stock,
        getStockUnitWord(unitMeta, stock),
        getInventoryDisplayStatus(stock, getLowStockThreshold(p), p.stockStatus),
      ]
        .map(csvCell)
        .join(",");
    }),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `humaiddan-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminInventoryPage() {
  const {
    products: mockProducts,
    inventory: mockInventory,
    adjustInventory,
  } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [items, setItems] = useState(
    liveApi ? [] : mockProducts.length ? mockProducts : mockInventory
  );
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [unitFilter, setUnitFilter] = useState("all");
  const [sortKey, setSortKey] = useState("stock");
  const [sortDir, setSortDir] = useState("asc");

  // Inline click-to-edit state: { id, field: 'stock' | 'bundleSize', value }
  const [inlineEdit, setInlineEdit] = useState(null);

  // Full Edit Stock Modal
  const [modalItem, setModalItem] = useState(null);
  const [modalStock, setModalStock] = useState("0");
  const [modalBundleSize, setModalBundleSize] = useState("10");
  const [modalLowStock, setModalLowStock] = useState(
    String(DEFAULT_LOW_STOCK_THRESHOLD)
  );

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getProductsAdmin(token);
        if (active) setItems(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load inventory.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function saveInventoryPatch(
    product,
    { totalStock, bundleSize, lowStockThreshold }
  ) {
    const key = product._id || product.id;
    const nextStock =
      totalStock !== undefined
        ? Math.max(0, Math.floor(Number(totalStock) || 0))
        : Number(product.totalStock ?? product.onHand ?? 0);
    const nextBundleSize =
      bundleSize !== undefined
        ? Math.max(1, Math.floor(Number(bundleSize) || 1))
        : Number(product.bundleSize || 10);
    const nextThreshold =
      lowStockThreshold !== undefined
        ? getLowStockThreshold({ lowStockThreshold })
        : getLowStockThreshold(product);
    const nextStatus =
      product.stockStatus === "Coming Soon"
        ? "Coming Soon"
        : resolveStockStatus(
            { ...product, lowStockThreshold: nextThreshold },
            nextStock
          );

    const patch = {
      totalStock: nextStock,
      bundleSize: nextBundleSize,
      lowStockThreshold: nextThreshold,
      stockStatus: nextStatus,
    };

    if (!liveApi) {
      const prevStock = Number(product.totalStock ?? product.onHand ?? 0);
      if (nextStock !== prevStock) {
        adjustInventory(key, nextStock - prevStock, "Manual inventory edit");
      }
      setItems((prev) =>
        prev.map((p) =>
          (p._id || p.id) === key ? { ...p, ...patch, onHand: nextStock } : p
        )
      );
      toast.success(`Updated ${product.name || product.productName}`);
      return true;
    }

    setBusyId(key);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProduct(key, patch, token);
      setItems((prev) =>
        prev.map((p) => ((p._id || p.id) === key ? { ...p, ...patch } : p))
      );
      const unitMeta = getUnitMeta(product);
      const word = getStockUnitWord(unitMeta, nextStock);
      toast.success(
        unitMeta.type === "bundle"
          ? `${product.name}: ${nextStock} ${word} (${nextBundleSize} pcs each)`
          : `${product.name}: ${nextStock} ${word}`
      );
      return true;
    } catch (err) {
      toast.error(err.message || "Could not update inventory.");
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function handleQuickAdjust(product, delta) {
    const current = Number(product.totalStock ?? product.onHand ?? 0);
    await saveInventoryPatch(product, { totalStock: Math.max(0, current + delta) });
  }

  function startInlineEdit(item, field) {
    const key = item._id || item.id;
    const initialVal =
      field === "bundleSize"
        ? String(item.bundleSize || 10)
        : String(item.totalStock ?? item.onHand ?? 0);
    setInlineEdit({ id: key, field, value: initialVal });
  }

  async function commitInlineEdit(item) {
    if (!inlineEdit) return;
    const key = item._id || item.id;
    if (inlineEdit.id !== key) return;
    const field = inlineEdit.field;
    const raw = inlineEdit.value;
    setInlineEdit(null);
    if (field === "bundleSize") {
      const nextSize = Math.max(1, Math.floor(Number(raw) || 1));
      if (nextSize === Number(item.bundleSize || 10)) return;
      await saveInventoryPatch(item, { bundleSize: nextSize });
    } else {
      const nextStock = Math.max(0, Math.floor(Number(raw) || 0));
      if (nextStock === Number(item.totalStock ?? item.onHand ?? 0)) return;
      await saveInventoryPatch(item, { totalStock: nextStock });
    }
  }

  function openEditModal(item) {
    setModalItem(item);
    setModalStock(String(item.totalStock ?? item.onHand ?? 0));
    setModalBundleSize(String(item.bundleSize || 10));
    setModalLowStock(String(getLowStockThreshold(item)));
  }

  async function handleModalSave(e) {
    e.preventDefault();
    if (!modalItem) return;
    const ok = await saveInventoryPatch(modalItem, {
      totalStock: modalStock,
      bundleSize: modalBundleSize,
      lowStockThreshold: modalLowStock,
    });
    if (ok) setModalItem(null);
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" || key === "category" ? "asc" : "desc");
    }
  }

  const categories = useMemo(() => {
    const set = new Set();
    for (const p of items) {
      if (p.categoryName) set.add(p.categoryName);
    }
    return Array.from(set).sort();
  }, [items]);

  const statusCounts = useMemo(() => {
    const counts = { all: items.length };
    for (const p of items) {
      const stock = Number(p.totalStock ?? p.onHand ?? 0);
      const st = getInventoryDisplayStatus(
        stock,
        getLowStockThreshold(p),
        p.stockStatus
      );
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
  }, [items]);

  const railTabs = useMemo(
    () =>
      STATUS_TABS.filter(
        (t) => t.id === "all" || (statusCounts[t.id] || 0) > 0 || filter === t.id
      ).map((t) => ({
        ...t,
        count: statusCounts[t.id] || 0,
      })),
    [statusCounts, filter]
  );

  const metrics = useMemo(() => {
    let activeCount = 0;
    let inStock = 0;
    let low = 0;
    let out = 0;
    for (const p of items) {
      const s = Number(p.totalStock ?? p.onHand ?? 0);
      const derived = resolveStockStatus(p, s);
      if (derived === "Coming Soon") continue;
      activeCount += 1;
      if (derived === "Out of Stock") out += 1;
      else if (derived === "Low Stock") low += 1;
      else inStock += 1;
    }
    return {
      activeCount,
      inStock,
      low,
      out,
      units: summarizeUnits(items),
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((p) => {
      const stock = Number(p.totalStock ?? p.onHand ?? 0);
      const status = getInventoryDisplayStatus(
        stock,
        getLowStockThreshold(p),
        p.stockStatus
      );
      const uType = getUnitMeta(p).type;
      if (filter !== "all" && status !== filter) return false;
      if (categoryFilter !== "all" && p.categoryName !== categoryFilter)
        return false;
      if (unitFilter !== "all" && uType !== unitFilter) return false;
      if (q) {
        const hay =
          `${p.name || p.productName || ""} ${p.sku || ""} ${p.categoryName || ""}`.toLowerCase();
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        cmp = String(a.name || a.productName || "").localeCompare(
          String(b.name || b.productName || "")
        );
      } else if (sortKey === "category") {
        cmp = String(a.categoryName || "").localeCompare(
          String(b.categoryName || "")
        );
      } else if (sortKey === "unit") {
        cmp = getUnitMeta(a).label.localeCompare(getUnitMeta(b).label);
      } else {
        cmp =
          Number(a.totalStock ?? a.onHand ?? 0) -
          Number(b.totalStock ?? b.onHand ?? 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [items, filter, categoryFilter, unitFilter, query, sortKey, sortDir]);

  const filteredUnits = useMemo(() => summarizeUnits(filtered), [filtered]);

  function SortIndicator({ column }) {
    if (sortKey !== column) {
      return (
        <ArrowUpDown
          className="size-3 shrink-0 text-[#9AA8BC]"
          aria-hidden="true"
        />
      );
    }
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  const activeChips = [
    filter !== "all" && {
      key: "status",
      label: STATUS_TABS.find((t) => t.id === filter)?.label || filter,
      clear: () => setFilter("all"),
    },
    unitFilter !== "all" && {
      key: "unit",
      label:
        UNIT_FILTER_OPTIONS.find((u) => u.value === unitFilter)?.label ||
        unitFilter,
      clear: () => setUnitFilter("all"),
    },
    categoryFilter !== "all" && {
      key: "category",
      label: categoryFilter,
      clear: () => setCategoryFilter("all"),
    },
    query.trim() && {
      key: "query",
      label: `“${query.trim()}”`,
      clear: () => setQuery(""),
    },
  ].filter(Boolean);

  function clearAllFilters() {
    setFilter("all");
    setUnitFilter("all");
    setCategoryFilter("all");
    setQuery("");
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Inventory"
        description={
          isStaff
            ? "Live stock counts across bundles, bales, and pieces (view only)."
            : "Every product is counted in the exact unit you sell it in: bundles, bales, or pieces."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isStaff && (
              <span className="inline-flex h-9 items-center rounded-full border border-[#DCE3EE] bg-[#F6F8FB] px-3.5 text-xs font-semibold text-[#475569]">
                View only
              </span>
            )}
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={filtered.length === 0}
              onClick={() => exportInventoryCsv(filtered)}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {/* 4 Clear KPI Cards (No mixed sums or converted pieces) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#0D1A3D]/40 sm:p-5 ${
            filter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Active Products
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <Boxes className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.activeCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] tabular-nums sm:mt-2.5 sm:text-xs">
            {loading ? (
              <KpiHintSkeleton />
            ) : metrics.units.length > 0 ? (
              metrics.units.map((u) => `${u.value} ${u.label}`).join(" · ")
            ) : (
              "No stock recorded yet"
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "In Stock" ? "all" : "In Stock")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-emerald-400 sm:p-5 ${
            filter === "In Stock"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              In Stock
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2
                className="size-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.inStock}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            Ready to sell
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Low Stock" ? "all" : "Low Stock")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-amber-400 sm:p-5 ${
            filter === "Low Stock"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Low Stock
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <AlertTriangle
                className="size-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.low}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            Restock soon
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setFilter(filter === "Out of Stock" ? "all" : "Out of Stock")
          }
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-rose-400 sm:p-5 ${
            filter === "Out of Stock"
              ? "border-rose-500 ring-2 ring-rose-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
              Out of Stock
            </p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 sm:size-9">
              <XCircle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.out}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            Sold out
          </p>
        </button>
      </div>

      {/* Unified Admin Ledger Filter Panel */}
      <section
        aria-label="Filter inventory"
        className="min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
      >
        <div className="relative border-b border-[#E3EAF4] bg-[#F8FAFC]">
          <div
            role="tablist"
            aria-label="Stock status"
            className="flex snap-x items-end gap-1 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 pt-2 touch-pan-x [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
          >
            {railTabs.map((tab) => {
              const selected = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setFilter(tab.id)}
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
                  <span
                    className={`inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${
                      selected
                        ? "bg-[#0D1A3D] text-white"
                        : "bg-[#E6ECF5] text-[#526379]"
                    }`}
                  >
                    {loading ? "–" : tab.count}
                  </span>
                </button>
              );
            })}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#F8FAFC] to-transparent sm:hidden"
          />
        </div>

        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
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
              aria-label="Search inventory"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search product or SKU"
              className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-11 text-base text-[#0D1A3D] transition-colors placeholder:text-[#94A3B8] hover:border-[#C9D4E3] focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] sm:h-10 sm:pr-12 sm:text-[13px] [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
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

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:shrink-0">
            <Select
              value={unitFilter}
              onValueChange={setUnitFilter}
              aria-label="Filter by unit type"
              size="sm"
              popoverWidth="auto"
              active={unitFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[132px]"
              options={UNIT_FILTER_OPTIONS}
            />

            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              aria-label="Filter by category"
              size="sm"
              popoverWidth="auto"
              leftIcon={Boxes}
              active={categoryFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[168px]"
              options={[
                { value: "all", label: "All categories" },
                ...categories.filter(Boolean).map((cat) => ({
                  value: cat,
                  label: cat,
                })),
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#EEF2F7] bg-[#FAFBFD] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[12.5px] text-[#5B6C84] tabular-nums" aria-live="polite">
              {loading ? (
                "Loading inventory…"
              ) : (
                <>
                  <span className="font-semibold text-[#0D1A3D]">
                    {filtered.length}
                  </span>{" "}
                  {filtered.length === 1 ? "product" : "products"}
                  {filteredUnits.map((unit) => (
                    <span key={unit.label}>
                      <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      <span className="font-semibold text-[#0D1A3D]">
                        {unit.value}
                      </span>{" "}
                      {unit.label}
                    </span>
                  ))}
                </>
              )}
            </p>

            {activeChips.length > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-4 w-px bg-[#E3EAF4] sm:block"
                />
                <ul className="flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={`Remove filter ${chip.label}`}
                        className="inline-flex h-7 max-w-[200px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3EAF4] bg-white pl-2.5 pr-1.5 text-xs font-medium text-[#0D1A3D] transition-colors hover:border-[#C9D4E3] hover:bg-[#F7F9FC]"
                      >
                        <span className="truncate">{chip.label}</span>
                        <X
                          className="size-3.5 shrink-0 text-[#94A3B8]"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                  {activeChips.length > 1 && (
                    <li>
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="inline-flex h-7 cursor-pointer items-center px-1.5 text-xs font-semibold text-[#8E6514] underline-offset-4 transition-colors hover:text-[#0D1A3D] hover:underline"
                      >
                        Clear all
                      </button>
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Clean, Honest Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Warehouse className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching products
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your search, unit type, category, or stock status.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="whitespace-nowrap py-3.5 pl-3.5 xl:pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Product</span>
                        <SortIndicator column="name" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("category")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Category</span>
                        <SortIndicator column="category" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("unit")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Sold As</span>
                        <SortIndicator column="unit" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("stock")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>In Stock</span>
                        <SortIndicator column="stock" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]"
                    >
                      Status
                    </th>
                    {!isStaff && (
                      <th
                        scope="col"
                        className="whitespace-nowrap py-3.5 pl-3 pr-3.5 xl:pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]"
                      >
                        Adjust
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((item) => {
                    const key = item._id || item.id;
                    const stock = Number(item.totalStock ?? item.onHand ?? 0);
                    const unitMeta = getUnitMeta(item);
                    const threshold = getLowStockThreshold(item);
                    const unitWord = getStockUnitWord(unitMeta, stock);
                    const status = getInventoryDisplayStatus(
                      stock,
                      threshold,
                      item.stockStatus
                    );
                    const isBusy = busyId === key;
                    const isEditingBundle =
                      inlineEdit?.id === key &&
                      inlineEdit.field === "bundleSize";
                    const isEditingStock =
                      inlineEdit?.id === key && inlineEdit.field === "stock";

                    return (
                      <tr
                        key={key}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EEF4FC]"
                      >
                        {/* Product */}
                        <td className="py-3 xl:py-4 pl-3.5 xl:pl-6 pr-3 align-middle">
                          <Link
                            href={`/admin/products/${item.slug || item.id}`}
                            className="flex items-center gap-3.5"
                          >
                            <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              {item.images?.[0] ? (
                                <Image
                                  src={getCloudinaryUrl(item.images[0], "thumb")}
                                  alt={item.name || "Product"}
                                  fill
                                  sizes="40px"
                                  className="object-cover object-[50%_18%]"
                                />
                              ) : (
                                <Package className="m-auto mt-3.5 size-4 text-[#94A3B8]" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-display text-[13.5px] font-semibold text-[#0D1A3D] group-hover:underline">
                                {item.name || item.productName}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                                {item.sku}
                              </p>
                            </div>
                          </Link>
                        </td>

                        {/* Category */}
                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 align-middle">
                          <span className="inline-flex rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-xs font-medium text-[#334155]">
                            {item.categoryName || "-"}
                          </span>
                        </td>

                        {/* Sold As (Plain-English Unit + Pack Size Reference) */}
                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 align-middle">
                          {unitMeta.type === "piece" ? (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                              Piece
                            </span>
                          ) : unitMeta.type === "bale" ? (
                            <div className="flex flex-col items-start gap-0.5">
                              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200/80">
                                Bale
                              </span>
                              {unitMeta.baleSizeLabel && (
                                <span className="text-[11px] text-[#64748B]">
                                  {unitMeta.baleSizeLabel}
                                </span>
                              )}
                            </div>
                          ) : isEditingBundle ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                autoFocus
                                type="number"
                                min="1"
                                value={inlineEdit.value}
                                onChange={(e) =>
                                  setInlineEdit((prev) => ({
                                    ...prev,
                                    value: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitInlineEdit(item);
                                  if (e.key === "Escape") setInlineEdit(null);
                                }}
                                aria-label="Pieces per bundle"
                                className="h-8 w-16 rounded-lg border border-[#0D1A3D] bg-white px-2 text-center text-xs font-semibold text-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/15"
                              />
                              <span className="text-[11px] text-[#64748B]">
                                pcs
                              </span>
                              <button
                                type="button"
                                onClick={() => commitInlineEdit(item)}
                                aria-label="Save pieces per bundle"
                                className="inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <Check className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEdit(null)}
                                aria-label="Cancel"
                                className="inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#64748B]"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ) : isStaff ? (
                            <div className="flex flex-col items-start gap-0.5">
                              <span className="inline-flex items-center rounded-full bg-[#EEF2FA] px-2.5 py-0.5 text-xs font-semibold text-[#0D1A3D]">
                                Bundle
                              </span>
                              <span className="text-[11px] text-[#64748B]">
                                {unitMeta.bundleSize} pieces each
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item, "bundleSize")}
                              title="Click to update pieces per bundle"
                              className="group/edit flex cursor-pointer flex-col items-start gap-0.5 text-left"
                            >
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FA] px-2.5 py-0.5 text-xs font-semibold text-[#0D1A3D] transition-colors group-hover/edit:bg-[#E1E8F7]">
                                <span>Bundle</span>
                                <Pencil className="size-2.5 text-[#5B6C84] opacity-55 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/edit:opacity-100" />
                              </span>
                              <span className="text-[11px] text-[#64748B] group-hover/edit:text-[#0D1A3D]">
                                {unitMeta.bundleSize} pieces each
                              </span>
                            </button>
                          )}
                        </td>

                        {/* Exact Stock Count (No progress bar, no fake conversions) */}
                        <td className="px-3 py-3 xl:py-4 align-middle">
                          {isEditingStock ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                autoFocus
                                type="number"
                                min="0"
                                value={inlineEdit.value}
                                onChange={(e) =>
                                  setInlineEdit((prev) => ({
                                    ...prev,
                                    value: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitInlineEdit(item);
                                  if (e.key === "Escape") setInlineEdit(null);
                                }}
                                aria-label={`Edit ${unitMeta.pluralLower} in stock`}
                                className="h-8 w-20 rounded-lg border border-[#0D1A3D] bg-white px-2 text-center text-xs font-semibold text-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/15"
                              />
                              <span className="text-[11px] text-[#64748B]">
                                {getStockUnitWord(
                                  unitMeta,
                                  Number(inlineEdit.value) || 0
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => commitInlineEdit(item)}
                                aria-label="Save stock count"
                                className="inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <Check className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEdit(null)}
                                aria-label="Cancel"
                                className="inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#64748B]"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ) : isStaff ? (
                            <div>
                              <p className="font-display text-[15px] font-bold text-[#0D1A3D]">
                                {stock}{" "}
                                <span className="font-sans text-xs font-medium text-[#526379]">
                                  {unitWord}
                                </span>
                              </p>
                              {threshold > 0 && status !== "Coming Soon" && (
                                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                  Low alert at {threshold}
                                </p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item, "stock")}
                              title={`Click to edit ${unitMeta.pluralLower} in stock`}
                              className="group/stock cursor-pointer rounded-xl px-2 py-1 text-left transition-colors hover:bg-[#E7EEF9]/80"
                            >
                              <p className="inline-flex items-center gap-1.5 font-display text-[15px] font-bold text-[#0D1A3D]">
                                <span>{stock}</span>
                                <span className="font-sans text-xs font-medium text-[#526379]">
                                  {unitWord}
                                </span>
                                <Pencil className="size-3 text-[#94A3B8] opacity-55 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/stock:opacity-100" />
                              </p>
                              {threshold > 0 && status !== "Coming Soon" && (
                                <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                  Low alert at {threshold}
                                </p>
                              )}
                            </button>
                          )}
                        </td>

                        {/* Status + Plain-English Minimum Warning */}
                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 align-middle">
                          <div className="flex flex-col items-start gap-1.5">
                            <StatusBadge status={status} />
                            <MoqMismatchBadge
                              mismatch={getStockMoqMismatch(item)}
                            />
                          </div>
                        </td>

                        {/* Calm Quick Adjust Controls */}
                        {!isStaff && (
                          <td className="whitespace-nowrap py-3 xl:py-4 pl-3 pr-3.5 xl:pr-6 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy || stock <= 0}
                                onClick={() => handleQuickAdjust(item, -1)}
                                aria-label={`Remove 1 ${unitMeta.labelLower}`}
                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleQuickAdjust(item, 1)}
                                aria-label={`Add 1 ${unitMeta.labelLower}`}
                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-35"
                              >
                                <Plus className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleQuickAdjust(item, 5)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditModal(item)}
                                aria-label={`Edit stock details for ${item.name || item.productName}`}
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white disabled:opacity-50"
                              >
                                <Pencil className="size-3" />
                                <span>Edit</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((item) => {
                const key = item._id || item.id;
                const stock = Number(item.totalStock ?? item.onHand ?? 0);
                const unitMeta = getUnitMeta(item);
                const threshold = getLowStockThreshold(item);
                const unitWord = getStockUnitWord(unitMeta, stock);
                const status = getInventoryDisplayStatus(
                  stock,
                  threshold,
                  item.stockStatus
                );
                const isBusy = busyId === key;
                return (
                  <li key={key} className="space-y-3 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                          {item.images?.[0] ? (
                            <Image
                              src={getCloudinaryUrl(item.images[0], "thumb")}
                              alt={item.name || "Product"}
                              fill
                              sizes="40px"
                              className="object-cover object-[50%_18%]"
                            />
                          ) : (
                            <Package className="m-auto mt-3.5 size-4 text-[#94A3B8]" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                            {item.name || item.productName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {item.sku}
                            {unitMeta.type === "bundle"
                              ? ` · Bundle (${unitMeta.bundleSize} pieces each)`
                              : unitMeta.type === "bale"
                                ? ` · Bale${unitMeta.baleSizeLabel ? ` (${unitMeta.baleSizeLabel})` : ""}`
                                : " · Piece"}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusBadge status={status} />
                        <MoqMismatchBadge
                          mismatch={getStockMoqMismatch(item)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <p className="font-display text-sm font-bold text-[#0D1A3D]">
                        {stock}{" "}
                        <span className="font-sans text-xs font-medium text-[#526379]">
                          {unitWord} in stock
                        </span>
                      </p>
                      {threshold > 0 && status !== "Coming Soon" && (
                        <span className="text-[11px] text-[#94A3B8]">
                          Alert at {threshold}
                        </span>
                      )}
                    </div>

                    {!isStaff && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || stock <= 0}
                            onClick={() => handleQuickAdjust(item, -1)}
                            aria-label={`Remove 1 ${unitMeta.labelLower}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] disabled:opacity-35"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickAdjust(item, 1)}
                            aria-label={`Add 1 ${unitMeta.labelLower}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] disabled:opacity-35"
                          >
                            <Plus className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickAdjust(item, 5)}
                            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700"
                          >
                            +5
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D]"
                        >
                          <Pencil className="size-3" />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {filtered.length}
                </strong>{" "}
                of{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {items.length}
                </strong>{" "}
                products
              </span>
              <span>
                {filteredUnits.length > 0 ? (
                  filteredUnits.map((unit, idx) => (
                    <span key={unit.label}>
                      {idx > 0 && (
                        <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      )}
                      <strong className="font-semibold text-[#0D1A3D]">
                        {unit.value}
                      </strong>{" "}
                      {unit.label}
                    </span>
                  ))
                ) : (
                  "0 in stock"
                )}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Edit Stock Modal (No piece calculator) */}
      <DialogPrimitive.Root
        open={Boolean(modalItem)}
        onOpenChange={(open) => {
          if (!open) setModalItem(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {modalItem && (() => {
              const meta = getUnitMeta(modalItem);
              const stockNum = Math.max(0, Number(modalStock) || 0);
              const word = getStockUnitWord(meta, stockNum);
              const lowVal = getLowStockThreshold({
                lowStockThreshold: modalLowStock,
              });

              return (
                <form onSubmit={handleModalSave}>
                  <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                    <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                      Update Stock
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description className="mt-1 truncate text-xs text-white/70">
                      {modalItem.name || modalItem.productName} · {modalItem.sku}
                    </DialogPrimitive.Description>
                    <DialogPrimitive.Close
                      aria-label="Close modal"
                      className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                    >
                      <X className="size-4" />
                    </DialogPrimitive.Close>
                  </div>

                  <div className="space-y-4 p-6">
                    <div>
                      <label
                        htmlFor="inv-stock"
                        className="block text-xs font-semibold text-[#0D1A3D]"
                      >
                        {meta.plural} in stock
                      </label>
                      <input
                        id="inv-stock"
                        type="number"
                        min="0"
                        required
                        value={modalStock}
                        onChange={(e) => setModalStock(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Quick Set Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-medium text-[#64748B]">
                        Quick set:
                      </span>
                      {[0, 5, 10, 25, 50, 100].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setModalStock(String(val))}
                          className="cursor-pointer rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] hover:bg-[#EEF2FA]"
                        >
                          {val}
                        </button>
                      ))}
                    </div>

                    {meta.type === "bundle" && (
                      <div>
                        <label
                          htmlFor="inv-size"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Pieces per bundle
                        </label>
                        <input
                          id="inv-size"
                          type="number"
                          min="1"
                          required
                          value={modalBundleSize}
                          onChange={(e) => setModalBundleSize(e.target.value)}
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          Shown to buyers as pack info. Stock is still counted in bundles.
                        </p>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="inv-low-alert"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Low stock alert ({meta.pluralLower})
                        </label>
                        <span className="text-[11px] text-[#94A3B8]">
                          Default 5
                        </span>
                      </div>
                      <input
                        id="inv-low-alert"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={modalLowStock}
                        onChange={(e) => setModalLowStock(e.target.value)}
                        onBlur={() => {
                          if (modalLowStock.trim() === "")
                            setModalLowStock("5");
                        }}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        {lowVal === 0
                          ? `Low stock warnings off (out of stock only at 0 ${meta.pluralLower}).`
                          : `Warn when stock drops to ${lowVal} ${meta.pluralLower} or less.`}
                      </p>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3 text-xs tabular-nums">
                      <div>
                        <p className="font-display text-sm font-bold text-[#0D1A3D]">
                          {stockNum.toLocaleString("en-NG")} {word} in stock
                        </p>
                        {meta.type === "bundle" && (
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {Math.max(1, Number(modalBundleSize) || 1)} pieces per bundle
                          </p>
                        )}
                      </div>
                      <StatusBadge
                        status={getInventoryDisplayStatus(
                          stockNum,
                          lowVal,
                          modalItem?.stockStatus
                        )}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                    <Button
                      type="button"
                      variant="outlineWhite"
                      size="sm"
                      shape="pill"
                      onClick={() => setModalItem(null)}
                    >
                      Cancel
                    </Button>
                    <button
                      type="submit"
                      disabled={busyId === (modalItem._id || modalItem.id)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                    >
                      <span>
                        {busyId === (modalItem._id || modalItem.id)
                          ? "Saving..."
                          : "Save Stock"}
                      </span>
                    </button>
                  </div>
                </form>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
