"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  Layers,
  Package,
  Pencil,
  Percent,
  Search,
  Store,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminPricingPage() {
  const { products: mockProducts, updateProduct: updateMockProduct } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [products, setProducts] = useState(liveApi ? [] : mockProducts);
  const [loading, setLoading] = useState(liveApi);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");

  // Edit Pricing Modal
  const [editing, setEditing] = useState(null);
  const [editBase, setEditBase] = useState("");
  const [editDistributor, setEditDistributor] = useState("");
  const [editMoq, setEditMoq] = useState("1");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const res = token
          ? await adminApi.getProductsAdmin(token)
          : await adminApi.getProducts();
        if (active) setProducts(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load pricing.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const categories = useMemo(() => {
    const set = new Set();
    for (const p of products) {
      if (p.categoryName) set.add(p.categoryName);
    }
    return Array.from(set).sort();
  }, [products]);

  const metrics = useMemo(() => {
    const total = products.length;
    if (total === 0) return { total: 0, avgBase: 0, avgDist: 0, avgGap: 0 };
    let sumBase = 0;
    let sumDist = 0;
    let sumGap = 0;
    for (const p of products) {
      const b = Number(p.retailPrice) || 0;
      const d = Number(p.wholesalePrice) || 0;
      sumBase += b;
      sumDist += d;
      if (b > 0) sumGap += ((b - d) / b) * 100;
    }
    return {
      total,
      avgBase: Math.round(sumBase / total),
      avgDist: Math.round(sumDist / total),
      avgGap: Math.round(sumGap / total),
    };
  }, [products]);

  function openEditModal(product) {
    setEditing(product);
    setEditBase(String(product.retailPrice ?? 0));
    setEditDistributor(String(product.wholesalePrice ?? 0));
    setEditMoq(String(product.moq || 1));
  }

  async function handleSavePrices(e) {
    e.preventDefault();
    if (!editing) return;
    const key = editing._id || editing.id;
    const patch = {
      retailPrice: Math.max(0, Number(editBase) || 0),
      wholesalePrice: Math.max(0, Number(editDistributor) || 0),
      moq: Math.max(1, Math.floor(Number(editMoq) || 1)),
    };

    if (!liveApi) {
      updateMockProduct(key, patch);
      setProducts((prev) => prev.map((p) => ((p._id || p.id) === key ? { ...p, ...patch } : p)));
      toast.success("Pricing updated");
      setEditing(null);
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProduct(key, patch, token);
      setProducts((prev) => prev.map((p) => ((p._id || p.id) === key ? { ...p, ...patch } : p)));
      toast.success(`Updated pricing for ${editing.name}`);
      setEditing(null);
    } catch (err) {
      toast.error(err.message || "Could not update pricing.");
    } finally {
      setSaving(false);
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryName !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name || ""} ${p.sku || ""} ${p.categoryName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      const baseA = Number(a.retailPrice) || 0;
      const baseB = Number(b.retailPrice) || 0;
      const distA = Number(a.wholesalePrice) || 0;
      const distB = Number(b.wholesalePrice) || 0;
      if (sortKey === "base") cmp = baseA - baseB;
      else if (sortKey === "distributor") cmp = distA - distB;
      else if (sortKey === "premium") cmp = Math.round(distA * 0.92) - Math.round(distB * 0.92);
      else if (sortKey === "moq") cmp = (Number(a.moq) || 1) - (Number(b.moq) || 1);
      else if (sortKey === "gap") {
        const gA = baseA > 0 ? (baseA - distA) / baseA : 0;
        const gB = baseB > 0 ? (baseB - distB) / baseB : 0;
        cmp = gA - gB;
      } else {
        cmp = String(a.name || "").localeCompare(String(b.name || ""));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [products, categoryFilter, query, sortKey, sortDir]);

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

  const editPrem = Math.round((Number(editDistributor) || 0) * 0.92);
  const editGap =
    Number(editBase) > 0
      ? Math.round(((Number(editBase) - (Number(editDistributor) || 0)) / Number(editBase)) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Pricing & Tiers"
        description={
          isStaff
            ? "View-only comparison of Bundle Base, Distributor, and Distributor Premium (-8%) trade rates."
            : "Manage Bundle Base prices alongside Distributor and Distributor Premium (-8%) trade rates across every bundle."
        }
        actions={
          isStaff ? (
            <span className="inline-flex h-9 items-center rounded-full border border-[#DCE3EE] bg-[#F6F8FB] px-3.5 text-xs font-semibold text-[#475569]">
              View only
            </span>
          ) : null
        }
      />

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#0D1A3D]" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Bundle SKUs</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Layers className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Across {categories.length} categories</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-sky-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Avg Bundle Base</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.avgBase)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Standard buyer rate</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Avg Distributor</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Store className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {formatNaira(metrics.avgDist)}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Premium avg {formatNaira(Math.round(metrics.avgDist * 0.92))}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-accent-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Avg Discount Gap</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Percent className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.avgGap}%
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Distributor savings vs base</p>
        </div>
      </div>

      {/* Tier Legend + Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6FA] px-3 py-1 font-semibold text-[#0D1A3D]">
            <Tag className="size-3 text-[#64748B]" />
            <span>Bundle Base (Standard Buyer)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-800 ring-1 ring-inset ring-sky-200">
            <Store className="size-3" />
            <span>Distributor</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF8EA] px-3 py-1 font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
            <Award className="size-3" />
            <span>Distributor Premium (-8%)</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-9 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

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
        </div>
      </div>

      {/* Unified Pricing Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Tag className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching products
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your search or category filter.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm tabular-nums">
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
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("base")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Bundle Base</span>
                        <SortIndicator column="base" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("distributor")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-sky-800 hover:text-sky-950"
                      >
                        <span>Distributor</span>
                        <SortIndicator column="distributor" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("premium")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8E6514] hover:text-[#0D1A3D]"
                      >
                        <span>Distributor Premium</span>
                        <SortIndicator column="premium" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("moq")}
                        className="mx-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>MOQ</span>
                        <SortIndicator column="moq" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("gap")}
                        className="mx-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Margin Gap</span>
                        <SortIndicator column="gap" />
                      </button>
                    </th>
                    {!isStaff && (
                      <th
                        scope="col"
                        className="whitespace-nowrap py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                      >
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filtered.map((p) => {
                    const base = Number(p.retailPrice) || 0;
                    const dist = Number(p.wholesalePrice) || 0;
                    const prem = Math.round(dist * 0.92);
                    const gap = base > 0 ? Math.round(((base - dist) / base) * 100) : 0;
                    const pcs = Math.max(1, Number(p.bundleSize) || 10);

                    return (
                      <tr
                        key={p._id || p.id || p.slug}
                        className="group bg-white transition-colors hover:bg-[#F7FAFE]"
                      >
                        <td className="py-4 pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              {p.images?.[0] ? (
                                <Image
                                  src={p.images[0]}
                                  alt={p.name}
                                  fill
                                  sizes="40px"
                                  className="object-cover object-[50%_18%]"
                                />
                              ) : (
                                <Package className="m-auto mt-3.5 size-4 text-[#94A3B8]" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/products/${p.slug || p.id}`}
                                className="block truncate font-display text-[13.5px] font-semibold text-[#0D1A3D] hover:underline"
                              >
                                {p.name}
                              </Link>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                {p.categoryName} · {pcs} pcs/bundle
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle">
                          <p className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                            {formatNaira(base)}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {formatNaira(Math.round(base / pcs))}/pc
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle">
                          <p className="font-display text-[14.5px] font-bold text-sky-800">
                            {formatNaira(dist)}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {formatNaira(Math.round(dist / pcs))}/pc
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-right align-middle">
                          <p className="font-display text-[14.5px] font-bold text-[#8E6514]">
                            {formatNaira(prem)}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {formatNaira(Math.round(prem / pcs))}/pc
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-center align-middle text-xs font-semibold text-[#334155]">
                          {p.moq || 1} {Number(p.moq || 1) === 1 ? "bundle" : "bundles"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-center align-middle">
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            {gap}% off
                          </span>
                        </td>
                        {!isStaff && (
                          <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                            >
                              <Pencil className="size-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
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
              {filtered.map((p) => {
                const base = Number(p.retailPrice) || 0;
                const dist = Number(p.wholesalePrice) || 0;
                const prem = Math.round(dist * 0.92);
                const gap = base > 0 ? Math.round(((base - dist) / base) * 100) : 0;
                return (
                  <li key={p._id || p.id || p.slug} className="space-y-3 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {p.categoryName} · {p.bundleSize || 10} pcs/bundle
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {gap}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] p-3 text-xs tabular-nums">
                      <div>
                        <p className="text-[10.5px] text-[#64748B]">Base</p>
                        <p className="font-bold text-[#0D1A3D]">{formatNaira(base)}</p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-sky-800">Distributor</p>
                        <p className="font-bold text-sky-800">{formatNaira(dist)}</p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-[#8E6514]">Premium</p>
                        <p className="font-bold text-[#8E6514]">{formatNaira(prem)}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B]">MOQ: {p.moq || 1} bundles</span>
                      {!isStaff && (
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 font-semibold text-[#0D1A3D]"
                        >
                          <Pencil className="size-3" />
                          <span>Edit prices</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{products.length}</strong> products
              </span>
              <span>Distributor Premium is calculated automatically at 8% below Distributor rate</span>
            </div>
          </>
        )}
      </div>

      {/* Edit Pricing Modal */}
      <DialogPrimitive.Root
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,460px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl focus:outline-none">
            {editing && (
              <form onSubmit={handleSavePrices}>
                <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                  <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                    Update Pricing & MOQ
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-1 truncate text-xs text-white/70">
                    {editing.name} · {editing.bundleSize || 10} pcs/bundle
                  </DialogPrimitive.Description>
                  <DialogPrimitive.Close
                    aria-label="Close modal"
                    className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-4" />
                  </DialogPrimitive.Close>
                </div>

                <div className="space-y-4 p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="pr-base" className="block text-xs font-semibold text-[#0D1A3D]">
                        Bundle Base (₦)
                      </label>
                      <input
                        id="pr-base"
                        type="number"
                        min="0"
                        required
                        value={editBase}
                        onChange={(e) => setEditBase(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pr-dist" className="block text-xs font-semibold text-sky-800">
                        Distributor (₦)
                      </label>
                      <input
                        id="pr-dist"
                        type="number"
                        min="0"
                        required
                        value={editDistributor}
                        onChange={(e) => setEditDistributor(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 text-sm font-bold text-sky-900 tabular-nums focus:border-sky-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pr-moq" className="block text-xs font-semibold text-[#0D1A3D]">
                      Minimum Order Quantity (bundles)
                    </label>
                    <input
                      id="pr-moq"
                      type="number"
                      min="1"
                      required
                      value={editMoq}
                      onChange={(e) => setEditMoq(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E5EBF3] bg-[#F6F8FB] p-4 text-xs tabular-nums">
                    <div>
                      <p className="text-[#8E6514]">Distributor Premium (-8%)</p>
                      <p className="mt-0.5 font-display text-lg font-bold text-[#8E6514]">
                        {formatNaira(editPrem)}
                      </p>
                    </div>
                    <div>
                      <p className="text-emerald-700">Discount Gap vs Base</p>
                      <p className="mt-0.5 font-display text-lg font-bold text-emerald-700">
                        {editGap}% off
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                  <Button
                    type="button"
                    variant="outlineWhite"
                    size="sm"
                    shape="pill"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Pricing"}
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
