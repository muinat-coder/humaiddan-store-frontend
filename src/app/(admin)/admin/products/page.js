"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { matchesSmartSearch } from "@/lib/smart-search";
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
import { ProductAlertsModal } from "@/components/admin/ProductAlertsModal";
import { getProductBadgeClass } from "@/components/storefront/ProductBadge";
import { Select } from "@/components/ui/select";

const STATUS_TABS = [
  { id: "all", label: "All", dot: null },
  { id: "Active", label: "Active", dot: "bg-emerald-500" },
  { id: "Draft", label: "Draft", dot: "bg-amber-500" },
  { id: "Archived", label: "Archived", dot: "bg-slate-400" },
];

const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All stock levels" },
  { value: "low_or_out", label: "Low or out of stock", dot: "bg-amber-500" },
  { value: "moq_mismatch", label: "Below any minimum", dot: "bg-rose-500" },
  { value: "moq_std", label: "Below buyer min", dot: "bg-rose-500" },
  { value: "moq_dist", label: "Below distributor min", dot: "bg-amber-500" },
  { value: "moq_prem", label: "Below premium min", dot: "bg-sky-500" },
  { value: "In Stock", label: "In stock", dot: "bg-emerald-500" },
  { value: "Limited Stock", label: "Limited stock", dot: "bg-orange-400" },
  { value: "Low Stock", label: "Low stock", dot: "bg-amber-500" },
  { value: "Coming Soon", label: "Coming soon", dot: "bg-[#0D1A3D]" },
  { value: "Out of Stock", label: "Out of stock", dot: "bg-rose-500" },
];

const UNIT_FILTER_OPTIONS = [
  { value: "all", label: "All units" },
  { value: "bundle", label: "Bundles", dot: "bg-[#0D1A3D]" },
  { value: "bale", label: "Bales", dot: "bg-amber-500" },
  { value: "piece", label: "Pieces", dot: "bg-slate-500" },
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
  const searchRef = useRef(null);
  const [statusFilter, setStatusFilter] = useState("all");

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
    const param = new URLSearchParams(window.location.search).get("status");
    if (param && STATUS_TABS.some((t) => t.id === param)) {
      setStatusFilter(param);
    }
  }, []);
  const [unitFilter, setUnitFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState("");
  const [alertCounts, setAlertCounts] = useState({});
  const [waitlistProduct, setWaitlistProduct] = useState(null);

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
        if (!matchesSmartSearch(hay, q)) return false;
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

  const statusCounts = useMemo(() => {
    const counts = { all: products.length, draft_or_archived: 0 };
    for (const p of products) {
      const st = p.status || "Active";
      counts[st] = (counts[st] || 0) + 1;
      if (st === "Draft" || st === "Archived") counts.draft_or_archived += 1;
    }
    return counts;
  }, [products]);

  const railTabs = useMemo(() => {
    const tabs = STATUS_TABS.filter(
      (tab) => tab.id === "all" || (statusCounts[tab.id] || 0) > 0 || statusFilter === tab.id
    ).map((tab) => ({
      ...tab,
      count: statusCounts[tab.id] || 0,
    }));
    if (statusFilter === "draft_or_archived") {
      tabs.push({
        id: "draft_or_archived",
        label: "Draft & Archived",
        dot: "bg-slate-400",
        count: statusCounts.draft_or_archived || 0,
      });
    }
    return tabs;
  }, [statusCounts, statusFilter]);

  const filteredUnits = useMemo(() => {
    let bundles = 0;
    let bales = 0;
    let pieces = 0;
    for (const p of filtered) {
      const qty = Number(p.totalStock ?? p.onHand ?? 0);
      if (qty <= 0) continue;
      const u = getUnitMeta(p).type;
      if (u === "bale") bales += qty;
      else if (u === "piece") pieces += qty;
      else bundles += qty;
    }
    return [
      bundles > 0 && { value: bundles, label: bundles === 1 ? "bundle" : "bundles" },
      bales > 0 && { value: bales, label: bales === 1 ? "bale" : "bales" },
      pieces > 0 && { value: pieces, label: pieces === 1 ? "piece" : "pieces" },
    ].filter(Boolean);
  }, [filtered]);

  const activeChips = [
    statusFilter !== "all" && {
      key: "status",
      label:
        statusFilter === "draft_or_archived"
          ? "Draft & Archived"
          : STATUS_TABS.find((t) => t.id === statusFilter)?.label || statusFilter,
      clear: () => setStatusFilter("all"),
    },
    categoryFilter !== "all" && {
      key: "category",
      label: categories.find((c) => c.slug === categoryFilter)?.name || categoryFilter,
      clear: () => setCategoryFilter("all"),
    },
    unitFilter !== "all" && {
      key: "unit",
      label: UNIT_FILTER_OPTIONS.find((u) => u.value === unitFilter)?.label || unitFilter,
      clear: () => setUnitFilter("all"),
    },
    stockFilter !== "all" && {
      key: "stock",
      label: STOCK_FILTER_OPTIONS.find((s) => s.value === stockFilter)?.label || stockFilter,
      clear: () => setStockFilter("all"),
    },
    query.trim() && {
      key: "query",
      label: `“${query.trim()}”`,
      clear: () => setQuery(""),
    },
  ].filter(Boolean);

  function clearAllFilters() {
    setStatusFilter("all");
    setUnitFilter("all");
    setCategoryFilter("all");
    setStockFilter("all");
    setQuery("");
  }

  const hasFilters = activeChips.length > 0;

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
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setStockFilter("all");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#0D1A3D]/40 sm:p-5 ${
            statusFilter === "all" && stockFilter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Products</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? <KpiHintSkeleton /> : `Across ${categories.length} categories`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "Active" ? "all" : "Active");
            setStockFilter("all");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-emerald-400 sm:p-5 ${
            statusFilter === "Active"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Active Live</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.active}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Visible on storefront</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStockFilter(stockFilter === "low_or_out" ? "all" : "low_or_out");
            setStatusFilter("all");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-amber-400 sm:p-5 ${
            stockFilter === "low_or_out"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Low / Out of Stock</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.lowOrOut}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Need restocking</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "draft_or_archived" ? "all" : "draft_or_archived");
            setStockFilter("all");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-slate-400 sm:p-5 ${
            statusFilter === "draft_or_archived"
              ? "border-slate-600 ring-2 ring-slate-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Drafts & Archived</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 sm:size-9">
              <Archive className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 truncate font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
            {loading ? <KpiValueSkeleton /> : metrics.drafts}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Hidden from buyers</p>
        </button>
      </div>

      {/* Unified Admin Ledger Filter Panel */}
      <section
        aria-label="Filter products"
        className="min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
      >
        <div className="relative border-b border-[#E3EAF4] bg-[#F8FAFC]">
          <div
            role="tablist"
            aria-label="Product status"
            className="flex snap-x items-end gap-1 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 pt-2 touch-pan-x [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
          >
            {railTabs.map((tab) => {
              const selected = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStatusFilter(tab.id)}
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
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search name, SKU, or category"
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

          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              aria-label="Filter by category"
              size="sm"
              popoverWidth="auto"
              leftIcon={Layers}
              active={categoryFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[162px]"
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
              popoverWidth="auto"
              leftIcon={Package}
              active={unitFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[128px]"
              options={UNIT_FILTER_OPTIONS}
            />

            <Select
              value={stockFilter}
              onValueChange={setStockFilter}
              aria-label="Filter by stock status"
              size="sm"
              popoverWidth="auto"
              active={stockFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[166px]"
              options={STOCK_FILTER_OPTIONS}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#EEF2F7] bg-[#FAFBFD] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[12.5px] text-[#5B6C84] tabular-nums" aria-live="polite">
              {loading ? (
                "Loading products…"
              ) : (
                <>
                  <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "product" : "products"}
                  {filteredUnits.map((unit) => (
                    <span key={unit.label}>
                      <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      <span className="font-semibold text-[#0D1A3D]">{unit.value}</span>{" "}
                      {unit.label}
                    </span>
                  ))}
                </>
              )}
            </p>

            {hasFilters && (
              <>
                <span aria-hidden="true" className="hidden h-4 w-px bg-[#E3EAF4] sm:block" />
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
                        <X className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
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
            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="w-[29%] whitespace-nowrap py-3 pl-3.5 pr-1.5 xl:w-auto xl:py-3.5 xl:pl-6 xl:pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Product</span>
                        <SortIndicator column="name" />
                      </button>
                    </th>
                    <th scope="col" className="hidden whitespace-nowrap px-3 py-3.5 xl:table-cell">
                      <button
                        type="button"
                        onClick={() => handleSort("category")}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Category</span>
                        <SortIndicator column="category" />
                      </button>
                    </th>
                    <th scope="col" className="w-[14%] whitespace-nowrap px-1.5 py-3 text-right xl:w-auto xl:px-3 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("retail")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Base<span className="hidden xl:inline"> Price</span></span>
                        <SortIndicator column="retail" />
                      </button>
                    </th>
                    <th scope="col" className="w-[15%] whitespace-nowrap px-1.5 py-3 text-right xl:w-auto xl:px-3 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("wholesale")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Tiers</span>
                        <SortIndicator column="wholesale" />
                      </button>
                    </th>
                    <th scope="col" className="w-[15%] whitespace-nowrap px-1.5 py-3 xl:w-auto xl:px-3 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("stock")}
                        className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Stock</span>
                        <SortIndicator column="stock" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="w-[11%] whitespace-nowrap px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="w-[16%] whitespace-nowrap py-3 pl-1 pr-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-3 xl:pr-6 xl:text-[11px] xl:tracking-[0.09em]"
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
                        <td className="py-3 pl-3.5 pr-1.5 align-middle xl:py-3.5 xl:pl-6 xl:pr-3">
                          <Link href={editHref} className="flex min-w-0 items-center gap-2.5 xl:gap-3.5">
                            <div className="relative h-12 w-9.5 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6 xl:h-14 xl:w-11">
                              {p.images?.[0] ? (
                                <Image
                                  src={getCloudinaryUrl(p.images[0], "thumb")}
                                  alt={p.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover object-[50%_18%]"
                                />
                              ) : (
                                <Package className="m-auto mt-3.5 size-4 text-[#94A3B8] xl:mt-4" />
                              )}
                              {photoCount > 1 && (
                                <span className="absolute bottom-0.5 right-0.5 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white tabular-nums">
                                  <Images className="size-2.5" aria-hidden="true" />
                                  {photoCount}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 xl:max-w-[300px]">
                              <p className="truncate font-display text-[12.5px] font-semibold leading-snug text-[#0D1A3D] group-hover:underline xl:text-[13.5px]">
                                {p.name}
                              </p>
                              <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-[11.5px]">
                                <span className="xl:hidden">{p.categoryName} · </span>
                                <span className="font-mono text-[10.5px] xl:text-[11px]">{p.sku}</span>
                                <span className="hidden xl:inline" aria-hidden="true"> · </span>
                                <span className="hidden xl:inline">{getUnitSummary(p)}</span>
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
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setWaitlistProduct(p);
                                      }}
                                      className="inline-flex cursor-pointer items-center rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-1.5 py-[2px] text-[9px] font-semibold leading-none text-[#6B572B] hover:border-[#DDD0AC] hover:bg-[#F5EFE0]"
                                    >
                                      {wCount} waiting
                                    </button>
                                  );
                                })()}
                              </div>
                            </div>
                          </Link>
                        </td>

                        <td className="hidden whitespace-nowrap px-3 py-3.5 align-middle xl:table-cell">
                          <span className="inline-flex rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155] ring-1 ring-inset ring-[#E5EBF3]">
                            {p.categoryName}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-1.5 py-3 text-right align-middle text-[12px] tabular-nums text-[#334155] xl:px-3 xl:py-3.5 xl:text-[13px]">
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

                        <td className="whitespace-nowrap px-1.5 py-3 text-right align-middle xl:px-3 xl:py-3.5">
                          <TradeTiersCell product={p} />
                        </td>

                        <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3 xl:py-3.5">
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

                        <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3 xl:py-3.5">
                          <PublishStatusBadge status={p.status || "Active"} />
                        </td>

                        <td className="whitespace-nowrap py-3 pl-1 pr-3 text-right align-middle xl:py-3.5 xl:pl-3 xl:pr-6">
                          <div className="inline-flex items-center justify-end gap-1 xl:gap-1.5">
                            <Link
                              href={editHref}
                              aria-label={`Edit ${p.name}`}
                              title="Edit product"
                              className="inline-flex size-8 items-center justify-center gap-1 rounded-full border border-[#DCE3EE] bg-white text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white xl:h-8 xl:w-auto xl:px-3"
                            >
                              <Pencil className="size-3" aria-hidden="true" />
                              <span className="hidden xl:inline">Edit</span>
                            </Link>
                            <Link
                              href={`/admin/products/new?duplicate=${encodeURIComponent(p.slug || p.id || p._id || "")}`}
                              aria-label={`Duplicate ${p.name}`}
                              title="Duplicate product (copies details & photos)"
                              className="hidden size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#5B6C84] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] hover:text-[#0D1A3D] xl:inline-flex"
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
                                aria-label={`Restore ${p.name}`}
                                className="inline-flex size-8 cursor-pointer items-center justify-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white disabled:opacity-50 xl:h-8 xl:w-auto xl:px-3"
                              >
                                <RotateCcw className="size-3" aria-hidden="true" />
                                <span className="hidden xl:inline">{restoringId === (p._id || p.id) ? "Restoring..." : "Restore"}</span>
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
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setWaitlistProduct(p);
                                }}
                                className="inline-flex cursor-pointer items-center rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-1.5 py-[2px] text-[9px] font-semibold leading-none text-[#6B572B] hover:border-[#DDD0AC] hover:bg-[#F5EFE0]"
                              >
                                {wCount} waiting
                              </button>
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

      <ProductAlertsModal
        open={Boolean(waitlistProduct)}
        onOpenChange={(open) => {
          if (!open) setWaitlistProduct(null);
        }}
        productId={waitlistProduct?.id || waitlistProduct?._id || waitlistProduct?.slug || ""}
        productName={waitlistProduct?.name || ""}
        productSlug={waitlistProduct?.slug || ""}
      />
    </div>
  );
}
