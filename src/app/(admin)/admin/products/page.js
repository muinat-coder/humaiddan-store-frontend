"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Copy,
  ExternalLink,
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
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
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
  "Low Stock": "bg-amber-500",
  "Coming Soon": "bg-sky-500",
  "Out of Stock": "bg-rose-500",
};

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
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState("");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const [prodRes, catRes] = await Promise.all([
          token ? adminApi.getProductsAdmin(token) : adminApi.getProducts(),
          adminApi.getCategories(),
        ]);
        if (active) {
          setProducts(prodRes?.data || []);
          setCategories(catRes?.data || []);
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
      ["Low Stock", "Out of Stock"].includes(p.stockStatus)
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
      if (categoryFilter !== "all" && p.categorySlug !== categoryFilter) return false;
      if (stockFilter === "low_or_out") {
        if (!["Low Stock", "Out of Stock"].includes(p.stockStatus)) return false;
      } else if (stockFilter !== "all" && (p.stockStatus || "In Stock") !== stockFilter) {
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
  }, [products, statusFilter, categoryFilter, stockFilter, query, sortKey, sortDir]);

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
    categoryFilter !== "all" ||
    stockFilter !== "all" ||
    Boolean(query.trim());

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Products"
        description="Manage wholesale bundles, pricing tiers, multi-photo galleries, and storefront publishing."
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
            {metrics.total}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Across {categories.length} categories</p>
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
            {metrics.active}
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
            {metrics.lowOrOut}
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
            {metrics.drafts}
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
                { value: "In Stock", label: "In Stock", dot: "bg-emerald-500" },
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
                        <span>Bundle Base</span>
                        <SortIndicator column="retail" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("wholesale")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Wholesale</span>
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
                    const dotClass = STOCK_DOT[p.stockStatus] || STOCK_DOT["In Stock"];

                    return (
                      <tr
                        key={p.id || p.slug}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-4 pl-6 pr-3 align-middle">
                          <Link href={editHref} className="flex items-center gap-3.5">
                            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              {p.images?.[0] ? (
                                <Image
                                  src={p.images[0]}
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
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate font-display text-[13.5px] font-semibold text-[#0D1A3D] group-hover:underline">
                                  {p.name}
                                </p>
                                {p.badge && (
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${getProductBadgeClass(p.badge)}`}
                                  >
                                    {p.badge}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                <span className="font-mono">{p.sku}</span>
                                {p.bundleSize ? ` · ${p.bundleSize} pcs/bundle` : ""}
                              </p>
                            </div>
                          </Link>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <span className="inline-flex rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-xs font-medium text-[#334155]">
                            {p.categoryName}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle text-[13px] text-[#475569]">
                          {formatNaira(p.retailPrice)}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle font-display text-[14.5px] font-semibold text-[#0D1A3D]">
                          {Number(p.wholesalePrice) > 0 ? (
                            formatNaira(p.wholesalePrice)
                          ) : (
                            <span className="font-sans text-xs font-medium text-[#94A3B8]">
                              Uses base
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <div className="flex items-center gap-2 text-xs">
                            <span className={`size-2 rounded-full ${dotClass}`} aria-hidden="true" />
                            <span className="font-semibold text-[#0D1A3D]">{p.totalStock ?? 0}</span>
                            <span className="text-[#64748B]">{p.stockStatus || "In Stock"}</span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 align-middle">
                          <StatusBadge status={p.status || "Active"} />
                        </td>

                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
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

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((p) => {
                const editHref = `/admin/products/${p.slug || p.id}`;
                return (
                  <li key={p.id || p.slug} className="space-y-3 bg-white p-4">
                    <div className="flex items-start gap-3">
                      <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA]">
                        {p.images?.[0] && (
                          <Image
                            src={p.images[0]}
                            alt={p.name}
                            fill
                            sizes="44px"
                            className="object-cover object-[50%_18%]"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={editHref}
                          className="line-clamp-2 font-display text-sm font-semibold text-[#0D1A3D]"
                        >
                          {p.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {p.sku} · {p.categoryName}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-display text-sm font-bold text-[#0D1A3D]">
                          {Number(p.wholesalePrice) > 0
                            ? formatNaira(p.wholesalePrice)
                            : formatNaira(p.retailPrice)}
                        </span>
                        <span className="text-[#64748B]">Stock: {p.totalStock ?? 0}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.status || "Active"} />
                        <Link
                          href={editHref}
                          className="rounded-full border border-[#DCE3EE] px-3 py-1 text-[11px] font-semibold text-[#0D1A3D]"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/admin/products/new?duplicate=${encodeURIComponent(p.slug || p.id || p._id || "")}`}
                          aria-label={`Duplicate ${p.name}`}
                          title="Duplicate product"
                          className="inline-flex size-7 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#5B6C84] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                        >
                          <Copy className="size-3" aria-hidden="true" />
                        </Link>
                        {!isStaff && (p.status === "Archived" ? (
                          <button
                            type="button"
                            disabled={restoringId === (p._id || p.id)}
                            onClick={() => void handleRestore(p)}
                            className="cursor-pointer rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                          >
                            Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Archive ${p.name}`}
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{products.length}</strong> products
              </span>
              <span>Click Edit to reorder multiple photos and update bundle details</span>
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
