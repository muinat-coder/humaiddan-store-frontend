"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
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
  Search,
  Warehouse,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiHintSkeleton, KpiValueSkeleton, MoqMismatchBadge, StatusBadge } from "@/components/admin/AdminWidgets";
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
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "In Stock", label: "In Stock", activeClass: "bg-emerald-700 text-white" },
  { id: "Limited Stock", label: "Limited Stock", activeClass: "bg-orange-600 text-white" },
  { id: "Low Stock", label: "Low Stock", activeClass: "bg-amber-600 text-white" },
  { id: "Out of Stock", label: "Out of Stock", activeClass: "bg-rose-700 text-white" },
];

function getInventoryDisplayStatus(stock, threshold = DEFAULT_LOW_STOCK_THRESHOLD, currentStatus = "In Stock") {
  if (currentStatus === "Coming Soon") return "Coming Soon";
  if (stock <= 0) return "Out of Stock";
  if (stock <= threshold) return "Low Stock";
  if (threshold > 0 && stock <= threshold * 2) return "Limited Stock";
  return "In Stock";
}

function getStockBar(stock, threshold = DEFAULT_LOW_STOCK_THRESHOLD) {
  const scaleMax = Math.max(20, threshold * 4);
  const pct = Math.min(100, Math.round((Math.max(0, stock) / scaleMax) * 100));
  const color =
    stock <= 0
      ? "bg-rose-400"
      : stock <= threshold
        ? "bg-amber-500"
        : threshold > 0 && stock <= threshold * 2
          ? "bg-orange-400"
          : "bg-emerald-500";
  return { pct, color };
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
    "Selling Unit",
    "Pack Size",
    "Units On Hand",
    "Exact Pieces",
    "Stock Status",
  ];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((p) => {
      const stock = Number(p.totalStock ?? p.onHand ?? 0);
      const unitMeta = getUnitMeta(p);
      const packSize =
        unitMeta.type === "bundle"
          ? `${unitMeta.bundleSize} pcs`
          : unitMeta.type === "bale"
            ? unitMeta.baleSizeLabel || "Bulk bale"
            : "1 pc";
      const exactPieces =
        unitMeta.type === "bale" ? "" : stock * unitMeta.bundleSize;
      return [
        p.name || p.productName || "",
        p.sku || "",
        p.categoryName || "",
        unitMeta.label,
        packSize,
        stock,
        exactPieces,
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
  const { products: mockProducts, inventory: mockInventory, adjustInventory } = useAdminStore();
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
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortKey, setSortKey] = useState("stock");
  const [sortDir, setSortDir] = useState("asc");

  // Inline click-to-edit state: { id, field: 'stock' | 'bundleSize', value }
  const [inlineEdit, setInlineEdit] = useState(null);

  // Full Edit Stock Modal
  const [modalItem, setModalItem] = useState(null);
  const [modalStock, setModalStock] = useState("0");
  const [modalBundleSize, setModalBundleSize] = useState("10");
  const [modalLowStock, setModalLowStock] = useState(String(DEFAULT_LOW_STOCK_THRESHOLD));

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

  async function saveInventoryPatch(product, { totalStock, bundleSize, lowStockThreshold }) {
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
        : resolveStockStatus({ ...product, lowStockThreshold: nextThreshold }, nextStock);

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
      toast.success(
        unitMeta.type === "bundle"
          ? `${product.name}: ${nextStock} bundles (${nextBundleSize} pcs/bundle) - ${nextStatus}`
          : `${product.name}: ${nextStock} ${nextStock === 1 ? unitMeta.labelLower : unitMeta.pluralLower} - ${nextStatus}`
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

  const metrics = useMemo(() => {
    let totalBundles = 0;
    let totalPieces = 0;
    let inStock = 0;
    let low = 0;
    let out = 0;
    for (const p of items) {
      const s = Number(p.totalStock ?? p.onHand ?? 0);
      const unitMeta = getUnitMeta(p);
      totalBundles += s;
      if (unitMeta.type !== "bale") {
        totalPieces += s * unitMeta.bundleSize;
      }
      const derived = resolveStockStatus(p, s);
      if (derived === "Coming Soon") continue;
      if (derived === "Out of Stock") out += 1;
      else if (derived === "Low Stock") low += 1;
      else inStock += 1;
    }
    return { totalBundles, totalPieces, inStock, low, out };
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((p) => {
      const stock = Number(p.totalStock ?? p.onHand ?? 0);
      const status = getInventoryDisplayStatus(stock, getLowStockThreshold(p), p.stockStatus);
      if (filter !== "all" && status !== filter) return false;
      if (categoryFilter !== "all" && p.categoryName !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name || p.productName || ""} ${p.sku || ""} ${p.categoryName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        cmp = String(a.name || a.productName || "").localeCompare(String(b.name || b.productName || ""));
      } else if (sortKey === "category") {
        cmp = String(a.categoryName || "").localeCompare(String(b.categoryName || ""));
      } else if (sortKey === "bundleSize") {
        cmp = Number(a.bundleSize || 10) - Number(b.bundleSize || 10);
      } else if (sortKey === "pieces") {
        const aMeta = getUnitMeta(a);
        const bMeta = getUnitMeta(b);
        const aPieces = aMeta.type === "bale" ? 0 : Number(a.totalStock ?? a.onHand ?? 0) * aMeta.bundleSize;
        const bPieces = bMeta.type === "bale" ? 0 : Number(b.totalStock ?? b.onHand ?? 0) * bMeta.bundleSize;
        cmp = aPieces - bPieces;
      } else {
        cmp = Number(a.totalStock ?? a.onHand ?? 0) - Number(b.totalStock ?? b.onHand ?? 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [items, filter, categoryFilter, query, sortKey, sortDir]);

  const filteredTotals = useMemo(() => {
    let bundles = 0;
    let pieces = 0;
    for (const p of filtered) {
      const s = Number(p.totalStock ?? p.onHand ?? 0);
      const unitMeta = getUnitMeta(p);
      bundles += s;
      if (unitMeta.type !== "bale") {
        pieces += s * unitMeta.bundleSize;
      }
    }
    return { bundles, pieces };
  }, [filtered]);

  function SortIndicator({ column }) {
    if (sortKey !== column) {
      return <ArrowUpDown className="size-3 shrink-0 text-[#9AA8BC]" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  const hasFilters = filter !== "all" || categoryFilter !== "all" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Inventory Management"
        description={
          isStaff
            ? "View-only live stock levels across the warehouse. Contact an Admin to adjust stock counts."
            : "Click any bundle size or stock count to edit directly in place - changes sync live to the storefront."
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

      {/* 4 Interactive KPI Cards Aligned with Filters */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setFilter("all");
            if (sortKey === "pieces") {
              setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
            } else {
              setSortKey("pieces");
              setSortDir("desc");
            }
          }}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-[#0D1A3D]/40 ${
            filter === "all" && sortKey === "pieces"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Bundles On Hand</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Boxes className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.totalBundles.toLocaleString("en-NG")}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B] tabular-nums">
            {loading ? (
              <KpiHintSkeleton />
            ) : (
              <>
                {metrics.totalPieces.toLocaleString("en-NG")} pcs ·{" "}
                <span className="font-semibold text-[#0D1A3D]">
                  {sortKey === "pieces" ? (sortDir === "desc" ? "most first" : "fewest first") : "sort by pcs"}
                </span>
              </>
            )}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "In Stock" ? "all" : "In Stock")}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-emerald-400 ${
            filter === "In Stock"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Healthy Stock</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.inStock}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Above alert threshold</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Low Stock" ? "all" : "Low Stock")}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-amber-400 ${
            filter === "Low Stock"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Low Stock</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.low}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Restock recommended soon</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Out of Stock" ? "all" : "Out of Stock")}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-rose-400 ${
            filter === "Out of Stock"
              ? "border-rose-500 ring-2 ring-rose-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Out of Stock</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <XCircle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.out}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Unavailable for ordering</p>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab.id === "all"
                  ? items.length
                  : items.filter(
                      (p) =>
                        getInventoryDisplayStatus(
                          Number(p.totalStock ?? p.onHand ?? 0),
                          getLowStockThreshold(p),
                          p.stockStatus
                        ) === tab.id
                    ).length;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? tab.activeClass
                      : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-[#F4F7FC] text-[#4A607A]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              aria-label="Filter by category"
              size="sm"
              shape="pill"
              popoverWidth="auto"
              leftIcon={Boxes}
              active={categoryFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[168px]"
              options={[
                { value: "all", label: "All categories" },
                ...categories
                  .filter(Boolean)
                  .map((cat) => ({ value: cat, label: cat })),
              ]}
            />

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search product or SKU…"
                className="h-9 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-8 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-[#0D1A3D]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setCategoryFilter("all");
                  setQuery("");
                }}
                className="cursor-pointer text-xs font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified Inventory Table with Inline Click-to-Edit */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Warehouse className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching inventory records
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Adjust your search, category, or stock filter to see products.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[940px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="whitespace-nowrap py-3.5 pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Product / SKU</span>
                        <SortIndicator column="name" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("category")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Category</span>
                        <SortIndicator column="category" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("bundleSize")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Unit / Pack</span>
                        <SortIndicator column="bundleSize" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("pieces")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>{sortKey === "pieces" ? "Total Pieces" : "Units On Hand"}</span>
                        <SortIndicator column={sortKey === "pieces" ? "pieces" : "stock"} />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                    >
                      Status
                    </th>
                    {!isStaff && (
                      <th
                        scope="col"
                        className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                      >
                        Quick Adjust & Edit
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((item) => {
                    const key = item._id || item.id;
                    const stock = Number(item.totalStock ?? item.onHand ?? 0);
                    const unitMeta = getUnitMeta(item);
                    const bundleSize = unitMeta.bundleSize;
                    const totalPieces = unitMeta.type === "bale" ? null : stock * bundleSize;
                    const status = getInventoryDisplayStatus(stock, getLowStockThreshold(item), item.stockStatus);
                    const bar = getStockBar(stock, getLowStockThreshold(item));
                    const isBusy = busyId === key;
                    const isEditingBundle =
                      inlineEdit?.id === key && inlineEdit.field === "bundleSize";
                    const isEditingStock =
                      inlineEdit?.id === key && inlineEdit.field === "stock";

                    return (
                      <tr
                        key={key}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        {/* Product */}
                        <td className="py-4 pl-6 pr-3 align-middle">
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
                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <span className="inline-flex rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-xs font-medium text-[#334155]">
                            {item.categoryName || "-"}
                          </span>
                        </td>

                        {/* Selling Unit / Inline Bundle Size */}
                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          {unitMeta.type === "piece" ? (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                              Piece
                            </span>
                          ) : unitMeta.type === "bale" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200/80">
                              <span>Bale</span>
                              {unitMeta.baleSizeLabel && (
                                <span className="font-normal text-amber-800">
                                  · {unitMeta.baleSizeLabel}
                                </span>
                              )}
                            </span>
                          ) : isEditingBundle ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                autoFocus
                                type="number"
                                min="1"
                                value={inlineEdit.value}
                                onChange={(e) =>
                                  setInlineEdit((prev) => ({ ...prev, value: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitInlineEdit(item);
                                  if (e.key === "Escape") setInlineEdit(null);
                                }}
                                aria-label="Edit bundle size"
                                className="h-8 w-16 rounded-lg border border-[#0D1A3D] bg-white px-2 text-center text-xs font-semibold text-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/15"
                              />
                              <span className="text-[11px] text-[#64748B]">pcs</span>
                              <button
                                type="button"
                                onClick={() => commitInlineEdit(item)}
                                aria-label="Save bundle size"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <Check className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEdit(null)}
                                aria-label="Cancel"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#64748B]"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ) : isStaff ? (
                            <span className="inline-flex items-center rounded-full bg-[#F4F6FA] px-3 py-1 text-xs font-semibold text-[#0D1A3D]">
                              {bundleSize} pcs
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item, "bundleSize")}
                              title="Click to edit pieces per bundle"
                              className="group/edit inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent bg-[#F4F6FA] px-3 py-1 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/30 hover:bg-white"
                            >
                              <span>{bundleSize} pcs</span>
                              <Pencil className="size-3 text-[#94A3B8] transition-colors group-hover/edit:text-[#0D1A3D]" />
                            </button>
                          )}
                        </td>

                        {/* Clickable Inline Bundles On Hand + Health Bar */}
                        <td className="px-3 py-4 align-middle">
                          {isEditingStock ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                autoFocus
                                type="number"
                                min="0"
                                value={inlineEdit.value}
                                onChange={(e) =>
                                  setInlineEdit((prev) => ({ ...prev, value: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitInlineEdit(item);
                                  if (e.key === "Escape") setInlineEdit(null);
                                }}
                                aria-label="Edit bundles on hand"
                                className="h-8 w-20 rounded-lg border border-[#0D1A3D] bg-white px-2 text-center text-xs font-semibold text-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/15"
                              />
                              <button
                                type="button"
                                onClick={() => commitInlineEdit(item)}
                                aria-label="Save stock count"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <Check className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEdit(null)}
                                aria-label="Cancel"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#64748B]"
                              >
                                <X className="size-3.5" />
                              </button>
                            </div>
                          ) : isStaff ? (
                            <div className="w-full max-w-[160px] px-2 py-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-display text-[15px] font-bold text-[#0D1A3D]">
                                  {stock}
                                </span>
                                <span className="text-[11px] font-medium text-[#64748B]">
                                  {totalPieces !== null
                                    ? `${totalPieces.toLocaleString("en-NG")} pcs`
                                    : stock === 1 ? "bale" : "bales"}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                                <div
                                  className={`h-full rounded-full ${bar.color}`}
                                  style={{ width: `${bar.pct}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item, "stock")}
                              title="Click to edit exact bundle count"
                              className="group/stock block w-full max-w-[160px] cursor-pointer rounded-xl px-2 py-1 text-left transition-colors hover:bg-[#EEF2FA]/70"
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-display text-[15px] font-bold text-[#0D1A3D]">
                                  <span>{stock}</span>
                                  <Pencil className="size-3 text-[#94A3B8] opacity-0 transition-opacity group-hover/stock:opacity-100" />
                                </span>
                                <span className="text-[11px] font-medium text-[#64748B]">
                                  {totalPieces !== null
                                    ? `${totalPieces.toLocaleString("en-NG")} pcs`
                                    : stock === 1 ? "bale" : "bales"}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${bar.color}`}
                                  style={{ width: `${bar.pct}%` }}
                                />
                              </div>
                            </button>
                          )}
                        </td>

                        {/* Status */}
                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={status} />
                            <MoqMismatchBadge mismatch={getStockMoqMismatch(item)} />
                          </div>
                        </td>

                        {/* Quick Stepper & Edit Modal */}
                        {!isStaff && (
                          <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy || stock <= 0}
                                onClick={() => handleQuickAdjust(item, -5)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#475569] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35"
                              >
                                -5
                              </button>
                              <button
                                type="button"
                                disabled={isBusy || stock <= 0}
                                onClick={() => handleQuickAdjust(item, -1)}
                                aria-label="Decrease by 1"
                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] hover:bg-[#F7F9FC] disabled:opacity-35"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleQuickAdjust(item, 5)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleQuickAdjust(item, 10)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white hover:bg-[#162857] disabled:opacity-50"
                              >
                                +10
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditModal(item)}
                                aria-label={`Edit stock details for ${item.name || item.productName}`}
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white disabled:opacity-50"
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
                const bundleSize = unitMeta.bundleSize;
                const status = getInventoryDisplayStatus(stock, getLowStockThreshold(item), item.stockStatus);
                const bar = getStockBar(stock, getLowStockThreshold(item));
                const isBusy = busyId === key;
                return (
                  <li key={key} className="space-y-3 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                          {item.name || item.productName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {item.sku}
                          {unitMeta.type === "bundle"
                            ? ` · ${bundleSize} pcs/bundle`
                            : unitMeta.type === "bale"
                              ? ` · Bale${unitMeta.baleSizeLabel ? ` (${unitMeta.baleSizeLabel})` : ""}`
                              : " · Piece"}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={status} />
                        <MoqMismatchBadge mismatch={getStockMoqMismatch(item)} />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-semibold text-[#0D1A3D]">
                          {stock} {stock === 1 ? unitMeta.labelLower : unitMeta.pluralLower}
                        </span>
                        {unitMeta.type === "bundle" && (
                          <span className="text-[#64748B]">
                            {(stock * bundleSize).toLocaleString("en-NG")} pcs
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                        <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                      </div>
                    </div>
                    {!isStaff && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || stock <= 0}
                            onClick={() => handleQuickAdjust(item, -1)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] disabled:opacity-35"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickAdjust(item, 5)}
                            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700"
                          >
                            +5
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleQuickAdjust(item, 10)}
                            className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-3 text-xs font-semibold text-white"
                          >
                            +10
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
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{items.length}</strong> SKUs
              </span>
              <span>
                Filtered total:{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {filteredTotals.bundles.toLocaleString("en-NG")} units
                </strong>
                {filteredTotals.pieces > 0
                  ? ` (${filteredTotals.pieces.toLocaleString("en-NG")} exact pcs)`
                  : ""}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Edit Stock & Bundle Size Modal */}
      <DialogPrimitive.Root
        open={Boolean(modalItem)}
        onOpenChange={(open) => {
          if (!open) setModalItem(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {modalItem && (
              <form onSubmit={handleModalSave}>
                <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                  <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                    Update Stock & Bundle Size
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
                  <div className={getUnitMeta(modalItem).type === "bundle" ? "grid grid-cols-2 gap-3" : ""}>
                    <div>
                      <label htmlFor="inv-stock" className="block text-xs font-semibold text-[#0D1A3D]">
                        {getUnitMeta(modalItem).plural} On Hand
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
                    {getUnitMeta(modalItem).type === "bundle" && (
                      <div>
                        <label htmlFor="inv-size" className="block text-xs font-semibold text-[#0D1A3D]">
                          Bundle Size (pcs)
                        </label>
                        <input
                          id="inv-size"
                          type="number"
                          min="1"
                          required
                          value={modalBundleSize}
                          onChange={(e) => setModalBundleSize(e.target.value)}
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Quick Add Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-medium text-[#64748B]">Quick set:</span>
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

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="inv-low-alert" className="block text-xs font-semibold text-[#0D1A3D]">
                        Low Stock Alert ({getUnitMeta(modalItem).pluralLower})
                      </label>
                      <span className="text-[11px] text-[#94A3B8]">Default 5</span>
                    </div>
                    <input
                      id="inv-low-alert"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={modalLowStock}
                      onChange={(e) => setModalLowStock(e.target.value)}
                      onBlur={() => {
                        if (modalLowStock.trim() === "") setModalLowStock("5");
                      }}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                      {(() => {
                        const lowVal = getLowStockThreshold({ lowStockThreshold: modalLowStock });
                        const unitWord = getUnitMeta(modalItem).pluralLower;
                        return lowVal === 0
                          ? `Low & Limited warnings disabled (Out of Stock at 0 ${unitWord})`
                          : `Low Stock ≤ ${lowVal} · Limited Stock ≤ ${lowVal * 2} ${unitWord}`;
                      })()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3 text-xs tabular-nums">
                    <div>
                      <p className="text-[#64748B]">
                        {getUnitMeta(modalItem).type === "bundle"
                          ? "Calculated total pieces"
                          : getUnitMeta(modalItem).type === "bale"
                            ? "Total bales on hand"
                            : "Total pieces on hand"}
                      </p>
                      <p className="mt-0.5 font-display text-base font-bold text-[#0D1A3D]">
                        {getUnitMeta(modalItem).type === "bundle"
                          ? `${(
                              Math.max(0, Number(modalStock) || 0) *
                              Math.max(1, Number(modalBundleSize) || 1)
                            ).toLocaleString("en-NG")} pcs`
                          : `${Math.max(0, Number(modalStock) || 0).toLocaleString("en-NG")} ${
                              Number(modalStock) === 1
                                ? getUnitMeta(modalItem).labelLower
                                : getUnitMeta(modalItem).pluralLower
                            }`}
                      </p>
                    </div>
                    <StatusBadge
                      status={getInventoryDisplayStatus(
                        Math.max(0, Number(modalStock) || 0),
                        getLowStockThreshold({ lowStockThreshold: modalLowStock }),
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
                    <span>{busyId === (modalItem._id || modalItem.id) ? "Saving..." : "Save Stock"}</span>
                  </button>
                </div>
              </form>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
