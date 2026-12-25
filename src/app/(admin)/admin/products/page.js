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
  ExternalLink,
  Images,
  Package,
  Pencil,
  Plus,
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

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    const pid = product.id || product._id;
    if (!liveApi) {
      setProducts((prev) => prev.filter((p) => (p.id || p._id) !== pid));
      toast.success("Product deleted");
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.deleteProduct(pid, token);
      setProducts((prev) => prev.filter((p) => (p.id || p._id) !== pid));
      toast.success("Product deleted & storefront cache refreshed");
    } catch (err) {
      toast.error(err.message || "Could not delete product.");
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
      if (statusFilter !== "all" && (p.status || "Active") !== statusFilter) return false;
      if (categoryFilter !== "all" && p.categorySlug !== categoryFilter) return false;
      if (stockFilter !== "all" && (p.stockStatus || "In Stock") !== stockFilter) return false;
      if (q) {
        const hay = [p.name, p.sku, p.categoryName, p.subcategory, p.badge]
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
        cmp = (Number(a.wholesalePrice) || 0) - (Number(b.wholesalePrice) || 0);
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

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#0D1A3D]" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Total Products</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Across {categories.length} categories</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Active Live</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.active}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Visible on storefront</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Low / Out of Stock</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.lowOrOut}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Need restocking</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-slate-400" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Drafts & Archived</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Archive className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.drafts}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Hidden from buyers</p>
        </div>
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
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="h-9 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              aria-label="Filter by stock status"
              className="h-9 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
            >
              <option value="all">All stock levels</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Coming Soon">Coming Soon</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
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
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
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
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filtered.map((p) => {
                    const editHref = `/admin/products/${p.slug || p.id}`;
                    const photoCount = Array.isArray(p.images) ? p.images.length : 0;
                    const dotClass = STOCK_DOT[p.stockStatus] || STOCK_DOT["In Stock"];

                    return (
                      <tr
                        key={p.id || p.slug}
                        className="group bg-white transition-colors duration-150 hover:bg-[#F7FAFE]"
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
                                  <span className="rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[10px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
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
                          {formatNaira(p.wholesalePrice)}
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
                            {!isStaff && (
                              <button
                                type="button"
                                onClick={() => handleDelete(p)}
                                aria-label={`Delete ${p.name}`}
                                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            )}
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
                          {formatNaira(p.wholesalePrice)}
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
    </div>
  );
}
