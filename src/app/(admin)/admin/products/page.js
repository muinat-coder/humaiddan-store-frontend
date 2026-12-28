"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Copy,
  ExternalLink,
  FilePenLine,
  Images,
  Layers,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import {
  getLowStockThreshold,
  getStockMoqMismatch,
  getUnitMeta,
  resolveStockStatus,
} from "@/services";
import { AdminPageHeader, KpiHintSkeleton, KpiValueSkeleton, MoqMismatchBadge } from "@/components/admin/AdminWidgets";
import { DeleteProductModal } from "@/components/admin/DeleteProductModal";
import { getProductBadgeClass } from "@/components/storefront/ProductBadge";
import { Select } from "@/components/ui/select";

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Active", label: "Active", activeClass: "bg-emerald-700 text-white" },
  { id: "Draft", label: "Draft", activeClass: "bg-amber-600 text-white" },
  { id: "Archived", label: "Archived", activeClass: "bg-slate-700 text-white" },
];

const STOCK_DOT = {
  "In Stock": "bg-emerald-500",
  "Limited Stock": "bg-orange-400",
  "Low Stock": "bg-amber-500",
  "Coming Soon": "bg-sky-500",
  "Out of Stock": "bg-rose-500",
};

const STOCK_BADGE_CLASS = {
  "In Stock": "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/90",
  "Limited Stock": "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200/90",
  "Low Stock": "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/90",
  "Coming Soon": "bg-[#0D1A3D] text-[#EAD08B] ring-1 ring-inset ring-[#0D1A3D]",
  "Out of Stock": "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/90",
};

function getStockBadgeClass(status = "In Stock") {
  return STOCK_BADGE_CLASS[status] || STOCK_BADGE_CLASS["In Stock"];
}

function getUnitSummary(product) {
  const meta = getUnitMeta(product);
  if (meta.type === "piece") return "Piece";
  if (meta.type === "bale") {
    return meta.baleSizeLabel ? `Bale · ${meta.baleSizeLabel}` : "Bale";
  }
  return `${meta.bundleSize} pcs/bundle`;
}

function getStockCountLabel(product) {
  const qty = Number(product?.totalStock ?? 0);
  const meta = getUnitMeta(product);
  const unitWord = qty === 1 ? meta.labelLower : meta.pluralLower;
  return { qty, unitWord };
}

/**
 * Products-table-only display status: adds "Limited Stock" when
 * lowLimit < stock <= lowLimit * 2 (disabled when lowLimit is 0).
 */
function getProductsTableStatus(product) {
  const baseStatus = resolveStockStatus(product);
  if (baseStatus !== "In Stock") return baseStatus;
  const qty = Number(product?.totalStock ?? 0);
  const lowLimit = getLowStockThreshold(product);
  if (lowLimit > 0 && qty > lowLimit && qty <= lowLimit * 2) {
    return "Limited Stock";
  }
  return baseStatus;
}

function PublishStatusBadge({ status = "Active" }) {
  const normalized = status || "Active";
  if (normalized === "Draft") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold leading-tight text-amber-800 ring-1 ring-inset ring-amber-200/90">
        <FilePenLine className="size-3 shrink-0 text-amber-600" strokeWidth={2} aria-hidden="true" />
        <span>Draft</span>
      </span>
    );
  }
  if (normalized === "Archived") {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold leading-tight text-slate-600 ring-1 ring-inset ring-slate-200/90">
        <Archive className="size-3 shrink-0 text-slate-500" strokeWidth={2} aria-hidden="true" />
        <span>Archived</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold leading-tight text-emerald-800 ring-1 ring-inset ring-emerald-200/90">
      <CheckCircle2 className="size-3 shrink-0 text-emerald-600" strokeWidth={2} aria-hidden="true" />
      <span>Active</span>
    </span>
  );
}

function AvailabilityBadge({ status = "In Stock", className = "" }) {
  const dotClass = STOCK_DOT[status] || STOCK_DOT["In Stock"];
  const dotColor = status === "Coming Soon" ? "bg-[#EAD08B]" : dotClass;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-[2px] text-[9.5px] font-semibold leading-none ${getStockBadgeClass(status)} ${className}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

function TradeTiersCell({ product }) {
  const base = Number(product?.retailPrice) || 0;
  const dist = Number(product?.wholesalePrice) > 0 ? Number(product.wholesalePrice) : null;
  const prem =
    Number(product?.premiumWholesalePrice) > 0
      ? Number(product.premiumWholesalePrice)
      : null;

  if (base <= 0 && !dist && !prem) {
    return <span className="font-sans text-xs text-[#94A3B8]">—</span>;
  }

  return (
    <div className="ml-auto inline-flex flex-col items-end gap-1 tabular-nums">
      <div className="flex items-center gap-1.5">
        <span className="inline-flex h-[16px] items-center rounded bg-emerald-50 px-1 text-[9px] font-bold uppercase tracking-[0.04em] text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
          Dist
        </span>
        {dist ? (
          <span className="font-display text-[12.5px] font-semibold leading-none text-emerald-800">
            {formatNaira(dist)}
          </span>
        ) : (
          <span className="text-[11px] font-medium leading-none text-[#94A3B8]">
            Base
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="inline-flex h-[16px] items-center rounded bg-[#FEF8EA] px-1 text-[9px] font-bold uppercase tracking-[0.04em] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]/90">
          Prem
        </span>
        {prem ? (
          <span className="font-display text-[12.5px] font-semibold leading-none text-[#8E6514]">
            {formatNaira(prem)}
          </span>
        ) : (
          <span className="text-[11px] font-medium leading-none text-[#94A3B8]">
            {dist ? "Dist" : "Base"}
          </span>
        )}
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const { products: mockProducts, categories: mockCategories } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [products, setProducts] = useState(liveApi ? [] : mockProducts);
  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [loading, setLoading] = useState(liveApi);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [unitFilter, setUnitFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState("");
  const [alertCounts, setAlertCounts] = useState({});

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const [prodRes, catRes, countsRes] = await Promise.all([
          token ? adminApi.getProductsAdmin(token) : adminApi.getProducts(),
          adminApi.getCategories(),
          token ? adminApi.getProductAlertCounts(token).catch(() => null) : Promise.resolve(null),
        ]);
        if (active) {
          setProducts(prodRes?.data || []);
          setCategories(catRes?.data || []);
          setAlertCounts(countsRes?.data || {});
        }
      } catch (err) {
        if (active) toast.error(err.message || "Could not load products.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function confirmDeleteProduct() {
    if (!deleteTarget) return;
    const pid = deleteTarget._id || deleteTarget.id;
    setDeleting(true);
    if (!liveApi) {
      setProducts((prev) =>
        prev.map((p) =>
          (p._id || p.id) === pid
            ? { ...p, status: "Archived", deletedAt: new Date().toISOString() }
            : p
        )
      );
      toast.success(`"${deleteTarget.name}" archived safely`);
      setDeleting(false);
      setDeleteTarget(null);
      return;
    }
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.deleteProduct(pid, token);
      setProducts((prev) =>
        prev.map((p) =>
          (p._id || p.id) === pid
            ? { ...p, status: "Archived", deletedAt: res?.deletedAt || new Date().toISOString() }
            : p
        )
      );
      const preserved = res?.impact?.orders || 0;
      toast.success(
        preserved > 0
          ? `"${deleteTarget.name}" archived (${preserved} order${preserved === 1 ? "" : "s"} preserved)`
          : `"${deleteTarget.name}" archived & hidden from storefront`
      );
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || "Could not remove product.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRestore(product) {
    const pid = product._id || product.id;
    setRestoringId(pid);
    if (!liveApi) {
      setProducts((prev) =>
        prev.map((p) =>
          (p._id || p.id) === pid ? { ...p, status: "Active", deletedAt: null } : p
        )
      );
      toast.success(`"${product.name}" restored to storefront`);
      setRestoringId("");
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProduct(pid, { status: "Active" }, token);
      setProducts((prev) =>
        prev.map((p) =>
          (p._id || p.id) === pid ? { ...p, status: "Active", deletedAt: null } : p
        )
      );
      toast.success(`"${product.name}" restored & live on storefront`);
    } catch (err) {
      toast.error(err.message || "Could not restore product.");
    } finally {
      setRestoringId("");
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" || key === "category" ? "asc" : "desc");
    }
  }

  const metrics = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => (p.status || "Active") === "Active").length;
    const lowOrOut = products.filter((p) =>
      ["Low Stock", "Out of Stock"].includes(resolveStockStatus(p))
    ).length;
    const drafts = products.filter((p) =>
      ["Draft", "Archived"].includes(p.status)
    ).length;
    return { total, active, lowOrOut, drafts };
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (statusFilter === "draft_or_archived") {
        if (!["Draft", "Archived"].includes(p.status)) return false;
      } else if (statusFilter !== "all" && (p.status || "Active") !== statusFilter) {
        return false;
      }
      if (
        unitFilter !== "all" &&
        getUnitMeta(p).type !== unitFilter
      ) {
        return false;
      }
      if (categoryFilter !== "all" && p.categorySlug !== categoryFilter) return false;
      const effectiveStatus = getProductsTableStatus(p);
      if (stockFilter === "low_or_out") {
        if (!["Low Stock", "Out of Stock"].includes(effectiveStatus)) return false;
      } else if (stockFilter === "moq_mismatch") {
        if (!getStockMoqMismatch(p).hasMismatch) return false;
      } else if (stockFilter === "moq_std") {
        if (!getStockMoqMismatch(p).isStandardBlocked) return false;
      } else if (stockFilter === "moq_dist") {
        if (!getStockMoqMismatch(p).isDistributorBlocked) return false;
      } else if (stockFilter === "moq_prem") {
        if (!getStockMoqMismatch(p).isPremiumBlocked) return false;
      } else if (stockFilter !== "all" && effectiveStatus !== stockFilter) {
        return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.sku,
          p.categoryName,
          p.subcategory,
          ...(Array.isArray(p.tags) ? p.tags : []),
          p.badge,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "category") {
        cmp = String(a.categoryName || "").localeCompare(String(b.categoryName || ""));
      } else if (sortKey === "retail") {
        cmp = (Number(a.retailPrice) || 0) - (Number(b.retailPrice) || 0);
      } else if (sortKey === "wholesale") {
        const effectiveA =
          Number(a.wholesalePrice) > 0 ? Number(a.wholesalePrice) : Number(a.retailPrice) || 0;
        const effectiveB =
          Number(b.wholesalePrice) > 0 ? Number(b.wholesalePrice) : Number(b.retailPrice) || 0;
        cmp = effectiveA - effectiveB;
      } else if (sortKey === "stock") {
        cmp = (Number(a.totalStock) || 0) - (Number(b.totalStock) || 0);
      } else {
        cmp = String(a.name || "").localeCompare(String(b.name || ""));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [products, statusFilter, unitFilter, categoryFilter, stockFilter, query, sortKey, sortDir]);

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

  const hasFilters =
    statusFilter !== "all" ||
    unitFilter !== "all" ||
    categoryFilter !== "all" ||
    stockFilter !== "all" ||
    Boolean(query.trim());

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Products"
        description="Manage pieces, bundles, bales, pricing tiers, multi-photo galleries, and storefront publishing."
        actions={
          <Link
            href="/admin/products/new"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857]"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Add Product</span>
          </Link>
        }
      />

      {/* 4 Interactive KPI Cards Aligned with Filters */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setStockFilter("all");
          }}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-[#0D1A3D]/40 ${
            statusFilter === "all" && stockFilter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Products</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {loading ? <KpiHintSkeleton /> : `Across ${categories.length} categories`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "Active" ? "all" : "Active");
            setStockFilter("all");
          }}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-emerald-400 ${
            statusFilter === "Active"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Active Live</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.active}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Visible on storefront</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStockFilter(stockFilter === "low_or_out" ? "all" : "low_or_out");
            setStatusFilter("all");
          }}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-amber-400 ${
            stockFilter === "low_or_out"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Low / Out of Stock</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.lowOrOut}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Need restocking</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "draft_or_archived" ? "all" : "draft_or_archived");
            setStockFilter("all");
          }}
          className={`cursor-pointer rounded-2xl border bg-white p-5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-slate-400 ${
            statusFilter === "draft_or_archived"
              ? "border-slate-600 ring-2 ring-slate-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Drafts & Archived</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Archive className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.drafts}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Hidden from buyers</p>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab.id === "all"
                  ? products.length
                  : products.filter((p) => (p.status || "Active") === tab.id).length;
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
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

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, SKU, category…"
              className="h-10 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-9 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              aria-label="Filter by category"
              size="sm"
              shape="pill"
              popoverWidth="auto"
              leftIcon={Layers}
              active={categoryFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[168px]"
              options={[
                { value: "all", label: "All categories" },
                ...categories
                  .filter((cat) => Boolean(cat.slug))
                  .map((cat) => ({ value: cat.slug, label: cat.name })),
              ]}
            />

            <Select
              value={unitFilter}
              onValueChange={setUnitFilter}
              aria-label="Filter by selling unit"
              size="sm"
              shape="pill"
              popoverWidth="auto"
              leftIcon={Package}
              active={unitFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[144px]"
              options={[
                { value: "all", label: "All units" },
                { value: "piece", label: "Piece" },
                { value: "bundle", label: "Bundle" },
                { value: "bale", label: "Bale" },
              ]}
            />

            <Select
              value={stockFilter}
              onValueChange={setStockFilter}
              aria-label="Filter by stock status"
              size="sm"
              shape="pill"
              popoverWidth="auto"
              leftIcon={Package}
              active={stockFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[168px]"
              options={[
                { value: "all", label: "All stock levels" },
                { value: "low_or_out", label: "Low or Out of Stock", dot: "bg-amber-500" },
                { value: "moq_mismatch", label: "MOQ > Stock: Any", dot: "bg-rose-500" },
                { value: "moq_std", label: "MOQ > Stock: Standard", dot: "bg-rose-500" },
                { value: "moq_dist", label: "MOQ > Stock: Distributor", dot: "bg-amber-500" },
                { value: "moq_prem", label: "MOQ > Stock: Premium", dot: "bg-sky-500" },
                { value: "In Stock", label: "In Stock", dot: "bg-emerald-500" },
                { value: "Limited Stock", label: "Limited Stock", dot: "bg-orange-400" },
                { value: "Low Stock", label: "Low Stock", dot: "bg-amber-500" },
                { value: "Coming Soon", label: "Coming Soon", dot: "bg-[#0D1A3D]" },
                { value: "Out of Stock", label: "Out of Stock", dot: "bg-rose-500" },
              ]}
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setUnitFilter("all");
                setCategoryFilter("all");
                setStockFilter("all");
                setQuery("");
              }}
              className="cursor-pointer text-xs font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Unified Products Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Package className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching products
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your filters or add a new bundle to your catalog.
            </p>
            <Link
              href="/admin/products/new"
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857]"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add Product</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="whitespace-nowrap py-3.5 pl-6 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Product</span>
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
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("retail")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Base Price</span>
                        <SortIndicator column="retail" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("wholesale")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Trade Tiers</span>
                        <SortIndicator column="wholesale" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("stock")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Stock</span>
                        <SortIndicator column="stock" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((p) => {
                    const editHref = `/admin/products/${p.slug || p.id}`;
                    const photoCount = Array.isArray(p.images) ? p.images.length : 0;
                    const effectiveStatus = getProductsTableStatus(p);
                    const { qty, unitWord } = getStockCountLabel(p);
                    const lowLimit = getLowStockThreshold(p);
                    const isHiddenComingSoonPrice =
                      effectiveStatus === "Coming Soon" && Boolean(p.hidePriceWhenComingSoon);

                    return (
                      <tr
                        key={p.id || p.slug}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-3.5 pl-6 pr-3 align-middle">
                          <Link href={editHref} className="flex items-center gap-3.5">
                            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              {p.images?.[0] ? (
                                <Image
                                  src={getCloudinaryUrl(p.images[0], "thumb")}
                                  alt={p.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover object-[50%_18%]"
                                />
                              ) : (
                                <Package className="m-auto mt-4 size-4 text-[#94A3B8]" />
                              )}
                              {photoCount > 1 && (
                                <span className="absolute bottom-0.5 right-0.5 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white tabular-nums">
                                  <Images className="size-2.5" aria-hidden="true" />
                                  {photoCount}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 max-w-[300px]">
                              <p className="truncate font-display text-[13.5px] font-semibold leading-snug text-[#0D1A3D] group-hover:underline">
                                {p.name}
                              </p>
                              <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">
                                <span className="font-mono text-[11px]">{p.sku}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{getUnitSummary(p)}</span>
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {p.badge && (
                                  <span
                                    className={`inline-flex items-center rounded-full px-1.5 py-[2px] text-[9px] font-semibold leading-none tracking-[0.02em] ${getProductBadgeClass(p.badge)}`}
                                  >
                                    {p.badge}
                                  </span>
                                )}
                                {(() => {
                                  const wCount = alertCounts[p._id] || alertCounts[p.id] || 0;
                                  if (!wCount) return null;
                                  return (
                                    <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-[2px] text-[9px] font-bold leading-none text-amber-800 ring-1 ring-inset ring-amber-200">
                                      {wCount} waiting
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>
                          </Link>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                          <span className="inline-flex rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155] ring-1 ring-inset ring-[#E5EBF3]">
                            {p.categoryName}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle text-[13px] tabular-nums text-[#334155]">
                          {Number(p.retailPrice) > 0 ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                                {formatNaira(p.retailPrice)}
                              </span>
                              {isHiddenComingSoonPrice && (
                                <span className="mt-0.5 rounded-full bg-[#F2F5FC] px-1.5 py-[2px] text-[9px] font-semibold leading-none text-[#233A68] ring-1 ring-inset ring-[#D8E2F5]">
                                  Hidden
                                </span>
                              )}
                            </div>
                          ) : effectiveStatus === "Coming Soon" ? (
                            <span className="inline-flex items-center rounded-full bg-[#F2F5FC] px-2 py-0.5 text-[10px] font-semibold text-[#233A68] ring-1 ring-inset ring-[#D8E2F5]">
                              Unset
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 text-right align-middle">
                          <TradeTiersCell product={p} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                          {(() => {
                            const mismatch = getStockMoqMismatch(p);
                            return (
                              <div className="flex flex-col items-start gap-1">
                                <p className="text-[12px] leading-tight tabular-nums text-[#64748B]">
                                  <span className="font-display text-[13.5px] font-bold text-[#0D1A3D]">
                                    {qty}
                                  </span>{" "}
                                  <span>{unitWord}</span>
                                  {effectiveStatus !== "Coming Soon" && lowLimit !== 5 && (
                                    <span className="ml-1 text-[10px] text-[#94A3B8]">
                                      · ≤{lowLimit}
                                    </span>
                                  )}
                                </p>
                                <div className="flex flex-wrap items-center gap-1">
                                  <AvailabilityBadge status={effectiveStatus} />
                                  <MoqMismatchBadge mismatch={mismatch} />
                                </div>
                              </div>
                            );
                          })()}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5 align-middle">
                          <PublishStatusBadge status={p.status || "Active"} />
                        </td>

                        <td className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right align-middle">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              href={editHref}
                              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                            >
                              <Pencil className="size-3" aria-hidden="true" />
                              <span>Edit</span>
                            </Link>
                            <Link
                              href={`/admin/products/new?duplicate=${encodeURIComponent(p.slug || p.id || p._id || "")}`}
                              aria-label={`Duplicate ${p.name}`}
                              title="Duplicate product (copies details & photos)"
                              className="inline-flex size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#5B6C84] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] hover:text-[#0D1A3D]"
                            >
                              <Copy className="size-3.5" aria-hidden="true" />
                            </Link>
                            {p.slug && (
                              <Link
                                href={`/products/${p.slug}`}
                                target="_blank"
                                aria-label={`View ${p.name} live`}
                                className="inline-flex size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#5B6C84] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                              >
                                <ExternalLink className="size-3.5" aria-hidden="true" />
                              </Link>
                            )}
                            {!isStaff && (p.status === "Archived" ? (
                              <button
                                type="button"
                                disabled={restoringId === (p._id || p.id)}
                                onClick={() => void handleRestore(p)}
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                              >
                                <RotateCcw className="size-3" aria-hidden="true" />
                                <span>{restoringId === (p._id || p.id) ? "Restoring..." : "Restore"}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                aria-label={`Archive ${p.name}`}
                                title="Remove product (archives safely)"
                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Touch-Friendly Card List */}
            <ul className="divide-y divide-[#E8EEF5] md:hidden">
              {filtered.map((p) => {
                const editHref = `/admin/products/${p.slug || p.id}`;
                const photoCount = Array.isArray(p.images) ? p.images.length : 0;
                const effectiveStatus = getProductsTableStatus(p);
                const { qty, unitWord } = getStockCountLabel(p);
                const lowLimit = getLowStockThreshold(p);
                const isHiddenComingSoonPrice =
                  effectiveStatus === "Coming Soon" && Boolean(p.hidePriceWhenComingSoon);
                const base = Number(p.retailPrice) || 0;
                const dist = Number(p.wholesalePrice) > 0 ? Number(p.wholesalePrice) : null;
                const prem =
                  Number(p.premiumWholesalePrice) > 0
                    ? Number(p.premiumWholesalePrice)
                    : null;

                return (
                  <li key={p.id || p.slug} className="space-y-3 odd:bg-white even:bg-[#FAFBFD] p-4">
                    <div className="flex items-start gap-3">
                      <Link
                        href={editHref}
                        className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F4F6FA] ring-1 ring-black/6"
                      >
                        {p.images?.[0] ? (
                          <Image
                            src={getCloudinaryUrl(p.images[0], "thumb")}
                            alt={p.name}
                            fill
                            sizes="48px"
                            className="object-cover object-[50%_18%]"
                          />
                        ) : (
                          <Package className="m-auto mt-5 size-4 text-[#94A3B8]" />
                        )}
                        {photoCount > 1 && (
                          <span className="absolute bottom-0.5 right-0.5 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white tabular-nums">
                            <Images className="size-2.5" aria-hidden="true" />
                            {photoCount}
                          </span>
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={editHref}
                            className="line-clamp-2 font-display text-[14px] font-semibold leading-snug text-[#0D1A3D]"
                          >
                            {p.name}
                          </Link>
                          <PublishStatusBadge status={p.status || "Active"} />
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">
                          <span className="font-mono text-[11px]">{p.sku}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{p.categoryName}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{getUnitSummary(p)}</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {p.badge && (
                            <span
                              className={`inline-flex items-center rounded-full px-1.5 py-[2px] text-[9px] font-semibold leading-none tracking-[0.02em] ${getProductBadgeClass(p.badge)}`}
                            >
                              {p.badge}
                            </span>
                          )}
                          {(() => {
                            const wCount = alertCounts[p._id] || alertCounts[p.id] || 0;
                            if (!wCount) return null;
                            return (
                              <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-[2px] text-[9px] font-bold leading-none text-amber-800 ring-1 ring-inset ring-amber-200">
                                {wCount} waiting
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* 3-Tier Price Strip + Stock Row */}
                    <div className="overflow-hidden rounded-xl border border-[#E8EEF5] bg-[#F8FAFC] tabular-nums">
                      <div className="grid grid-cols-3 divide-x divide-[#E8EEF5] px-2.5 py-2 text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                            Base
                          </p>
                          {base > 0 ? (
                            <div className="mt-0.5 flex flex-wrap items-center gap-1">
                              <span className="truncate font-display text-[12.5px] font-bold text-[#0D1A3D]">
                                {formatNaira(base)}
                              </span>
                              {isHiddenComingSoonPrice && (
                                <span className="rounded-full bg-[#EEF2FA] px-1 py-[1px] text-[8.5px] font-semibold leading-none text-[#233A68]">
                                  Hidden
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="mt-0.5 text-[11.5px] font-semibold text-[#64748B]">
                              {effectiveStatus === "Coming Soon" ? "Unset" : "—"}
                            </p>
                          )}
                        </div>

                        <div className="min-w-0 px-2">
                          <p className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-emerald-700">
                            Distributor
                          </p>
                          <p
                            className={`mt-0.5 truncate text-[12.5px] ${
                              dist
                                ? "font-display font-bold text-emerald-700"
                                : "font-sans text-[11px] font-medium text-[#94A3B8]"
                            }`}
                          >
                            {dist ? formatNaira(dist) : base > 0 ? "Base" : "—"}
                          </p>
                        </div>

                        <div className="min-w-0 pl-2">
                          <p className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#8E6514]">
                            Premium
                          </p>
                          <p
                            className={`mt-0.5 truncate text-[12.5px] ${
                              prem
                                ? "font-display font-bold text-[#8E6514]"
                                : "font-sans text-[11px] font-medium text-[#94A3B8]"
                            }`}
                          >
                            {prem ? formatNaira(prem) : dist ? "Dist" : base > 0 ? "Base" : "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EEF5] bg-white/70 px-3 py-1.5 text-[11px]">
                        <span className="text-[#64748B]">
                          <strong className="font-display text-[12.5px] font-bold text-[#0D1A3D]">
                            {qty}
                          </strong>{" "}
                          {unitWord}
                          {effectiveStatus !== "Coming Soon" && lowLimit !== 5
                            ? ` · alert ≤${lowLimit}`
                            : ""}
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <AvailabilityBadge status={effectiveStatus} />
                          <MoqMismatchBadge mismatch={getStockMoqMismatch(p)} />
                        </div>
                      </div>
                    </div>

                    {/* Touch-friendly Action Bar */}
                    <div className="flex items-center gap-2">
                      <Link
                        href={editHref}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Link>
                      <Link
                        href={`/admin/products/new?duplicate=${encodeURIComponent(p.slug || p.id || p._id || "")}`}
                        aria-label={`Duplicate ${p.name}`}
                        title="Duplicate product"
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] active:scale-[0.98]"
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </Link>
                      {p.slug && (
                        <Link
                          href={`/products/${p.slug}`}
                          target="_blank"
                          aria-label={`View ${p.name} live`}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#5B6C84] active:scale-[0.98]"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </Link>
                      )}
                      {!isStaff && (p.status === "Archived" ? (
                        <button
                          type="button"
                          disabled={restoringId === (p._id || p.id)}
                          onClick={() => void handleRestore(p)}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700"
                        >
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Archive ${p.name}`}
                          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E5EBF3] bg-white text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3 text-xs text-[#5B6C84] tabular-nums sm:px-6">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{products.length}</strong> products
              </span>
              <span className="hidden sm:inline">
                Click Edit to update photos, pricing, and selling unit
              </span>
            </div>
          </>
        )}
      </div>

      <DeleteProductModal
        open={Boolean(deleteTarget)}
        product={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDeleteProduct()}
      />
    </div>
  );
}
