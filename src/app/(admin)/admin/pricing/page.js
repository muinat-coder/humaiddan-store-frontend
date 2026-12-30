"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { matchesSmartSearch } from "@/lib/smart-search";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Crown,
  Handshake,
  Layers,
  Package,
  Pencil,
  Percent,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import {
  DEFAULT_DISTRIBUTOR_MOQ,
  DEFAULT_PREMIUM_DISTRIBUTOR_MOQ,
  DEFAULT_STANDARD_MOQ,
  getDefaultMoqForUnit,
  getDistributorMinQty,
  getEffectivePremiumWholesalePrice,
  getEffectiveWholesalePrice,
  getPremiumDistributorMinQty,
  getStandardMinQty,
  getUnitMeta,
} from "@/services";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(rawDigits) {
  const digits = stripDigits(rawDigits);
  if (!digits) return "";
  return Number(digits).toLocaleString("en-NG");
}

function getPricingSnapshot(product) {
  const base = Number(product?.retailPrice) || 0;
  const customDist = getEffectiveWholesalePrice(product);
  const rawPrem = Number(product?.premiumWholesalePrice);
  const hasCustomPrem = Number.isFinite(rawPrem) && rawPrem > 0;
  const effectiveDist = customDist ?? base;
  const effectivePrem = getEffectivePremiumWholesalePrice(product) ?? base;
  const distSource = customDist !== null ? "custom" : "base";
  const premSource = hasCustomPrem ? "custom" : customDist !== null ? "distributor" : "base";
  const stdMoq = getStandardMinQty(product);
  const distMoq = getDistributorMinQty(product);
  const premMoq = getPremiumDistributorMinQty(product);
  const distGap = base > effectiveDist && base > 0 ? Math.round(((base - effectiveDist) / base) * 100) : 0;
  const premGap = base > effectivePrem && base > 0 ? Math.round(((base - effectivePrem) / base) * 100) : 0;
  const unitMeta = getUnitMeta(product);
  const pcs = unitMeta.bundleSize;

  return {
    base,
    customDist,
    hasCustomDist: customDist !== null,
    hasCustomPrem,
    effectiveDist,
    effectivePrem,
    distSource,
    premSource,
    stdMoq,
    distMoq,
    premMoq,
    distGap,
    premGap,
    pcs,
    unitMeta,
  };
}

function NairaField({ id, value, onChange, placeholder = "0", required = false, error = false, tone = "default" }) {
  const ringClass = error
    ? "border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-600 focus:ring-rose-500/15"
    : tone === "gold"
      ? "border-[#E3D6B3] bg-white text-[#0D1A3D] focus:border-[#C9A24B] focus:ring-[#C9A24B]/20"
      : "border-[#DCE3EE] bg-[#F8FAFC] text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:ring-[#0D1A3D]/10";

  return (
    <div className="relative mt-1.5">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${
          error ? "text-rose-600" : "text-[#5B6C84]"
        }`}
      >
        ₦
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        required={required}
        aria-invalid={error ? "true" : undefined}
        value={formatWithCommas(value)}
        onChange={(e) => onChange(stripDigits(e.target.value))}
        placeholder={placeholder}
        className={`h-11 w-full rounded-xl border pl-8 pr-3.5 text-base sm:text-sm font-semibold tabular-nums placeholder:font-normal placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${ringClass}`}
      />
    </div>
  );
}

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
  const [tierFilter, setTierFilter] = useState("all"); // "all" | "custom" | "fallback"
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");

  // Edit Pricing Sheet / Modal
  const [editing, setEditing] = useState(null);
  const [editBase, setEditBase] = useState("");
  const [editDistributor, setEditDistributor] = useState("");
  const [editPremium, setEditPremium] = useState("");
  const [editMoq, setEditMoq] = useState(String(DEFAULT_STANDARD_MOQ));
  const [editDistMoq, setEditDistMoq] = useState(String(DEFAULT_DISTRIBUTOR_MOQ));
  const [editPremMoq, setEditPremMoq] = useState(String(DEFAULT_PREMIUM_DISTRIBUTOR_MOQ));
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
    if (total === 0) {
      return { total: 0, avgBase: 0, customDistCount: 0, customPremCount: 0, avgGap: 0 };
    }
    let sumBase = 0;
    let customDistCount = 0;
    let customPremCount = 0;
    let sumGap = 0;
    let gapCount = 0;
    for (const p of products) {
      const snap = getPricingSnapshot(p);
      sumBase += snap.base;
      if (snap.hasCustomDist) customDistCount += 1;
      if (snap.hasCustomPrem) customPremCount += 1;
      if (snap.hasCustomDist && snap.distGap > 0) {
        sumGap += snap.distGap;
        gapCount += 1;
      }
    }
    return {
      total,
      avgBase: Math.round(sumBase / total),
      customDistCount,
      customPremCount,
      avgGap: gapCount > 0 ? Math.round(sumGap / gapCount) : 0,
    };
  }, [products]);

  function openEditModal(product) {
    const snap = getPricingSnapshot(product);
    setEditing(product);
    setEditBase(String(snap.base));
    setEditDistributor(snap.hasCustomDist ? String(snap.customDist) : "");
    setEditPremium(snap.hasCustomPrem ? String(Math.round(Number(product.premiumWholesalePrice))) : "");
    setEditMoq(String(snap.stdMoq));
    setEditDistMoq(String(snap.distMoq));
    setEditPremMoq(String(snap.premMoq));
  }

  const editPreview = useMemo(() => {
    const base = Number(stripDigits(editBase)) || 0;
    const rawDist = Number(stripDigits(editDistributor)) || 0;
    const rawPrem = Number(stripDigits(editPremium)) || 0;
    const hasDist = rawDist > 0;
    const hasPrem = rawPrem > 0;
    const effectiveDist = hasDist ? rawDist : base;
    const effectivePrem = hasPrem ? rawPrem : effectiveDist;

    const errors = {};
    if (hasDist && base > 0 && rawDist >= base) {
      errors.distributor = "Must be lower than base price.";
    }
    if (hasPrem && base > 0 && rawPrem >= base) {
      errors.premium = "Must be lower than base price.";
    } else if (hasPrem && hasDist && rawPrem > rawDist) {
      errors.premium = "Cannot be higher than distributor price.";
    }

    return {
      base,
      rawDist,
      rawPrem,
      hasDist,
      hasPrem,
      effectiveDist,
      effectivePrem,
      errors,
      hasErrors: Boolean(errors.distributor || errors.premium),
    };
  }, [editBase, editDistributor, editPremium]);

  async function handleSavePrices(e) {
    e.preventDefault();
    if (!editing || editPreview.hasErrors) return;
    const key = editing._id || editing.id;
    const distDigits = stripDigits(editDistributor);
    const premDigits = stripDigits(editPremium);

    const patch = {
      retailPrice: Math.max(0, Number(stripDigits(editBase)) || 0),
      wholesalePrice: distDigits && Number(distDigits) > 0 ? Number(distDigits) : null,
      premiumWholesalePrice: premDigits && Number(premDigits) > 0 ? Number(premDigits) : null,
      moq: Math.max(1, Math.floor(Number(editMoq) || DEFAULT_STANDARD_MOQ)),
      distributorMoq: Math.max(
        1,
        Math.floor(Number(editDistMoq) || getDefaultMoqForUnit(editing.unitType, "distributor"))
      ),
      premiumDistributorMoq: Math.max(
        1,
        Math.floor(Number(editPremMoq) || getDefaultMoqForUnit(editing.unitType, "premium"))
      ),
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
      const snap = getPricingSnapshot(p);
      if (categoryFilter !== "all" && p.categoryName !== categoryFilter) return false;
      if (tierFilter === "custom" && !(snap.hasCustomDist || snap.hasCustomPrem)) return false;
      if (tierFilter === "fallback" && (snap.hasCustomDist || snap.hasCustomPrem)) return false;
      if (q) {
        const hay = `${p.name || ""} ${p.sku || ""} ${p.categoryName || ""}`.toLowerCase();
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      const sa = getPricingSnapshot(a);
      const sb = getPricingSnapshot(b);
      let cmp = 0;
      if (sortKey === "base") cmp = sa.base - sb.base;
      else if (sortKey === "distributor") cmp = sa.effectiveDist - sb.effectiveDist;
      else if (sortKey === "premium") cmp = sa.effectivePrem - sb.effectivePrem;
      else if (sortKey === "moq") cmp = sa.stdMoq - sb.stdMoq;
      else if (sortKey === "gap") cmp = sa.distGap - sb.distGap;
      else cmp = String(a.name || "").localeCompare(String(b.name || ""));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [products, categoryFilter, tierFilter, query, sortKey, sortDir]);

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

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Pricing & Tiers"
        description={
          isStaff
          ? "View Base, Distributor, and Premium Distributor rates across every product."
            : "Set optional Distributor and Premium Distributor prices with automatic fallback to the tier above."
        }
        actions={
          isStaff ? (
            <span className="inline-flex h-9 items-center rounded-full border border-[#DCE3EE] bg-[#F6F8FB] px-3.5 text-xs font-semibold text-[#475569]">
              View only
            </span>
          ) : null
        }
      />

      {/* 4 Unified KPI Cards (Active SKUs & Custom Trade filter table) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          aria-pressed={tierFilter === "all"}
          onClick={() => setTierFilter("all")}
          className="cursor-pointer rounded-2xl text-left transition-transform active:scale-[0.99]"
        >
          <KpiCard
            label="Active SKUs"
            value={metrics.total}
            hint={`Across ${categories.length} categories`}
            icon={Layers}
            tone="navy"
            loading={loading}
            className={
              tierFilter === "all"
                ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
                : "hover:border-[#0D1A3D]/40"
            }
          />
        </button>
        <KpiCard
          label="Avg Base Price"
          value={formatNaira(metrics.avgBase)}
          hint="Standard buyer rate"
          icon={Tag}
          tone="sky"
          loading={loading}
        />
        <button
          type="button"
          aria-pressed={tierFilter === "custom"}
          onClick={() => setTierFilter(tierFilter === "custom" ? "all" : "custom")}
          className="cursor-pointer rounded-2xl text-left transition-transform active:scale-[0.99]"
        >
          <KpiCard
            label="Custom Trade"
            value={metrics.customDistCount}
            hint={`${metrics.customPremCount} with custom premium`}
            icon={Crown}
            tone="gold"
            loading={loading}
            className={
              tierFilter === "custom"
                ? "border-amber-500 ring-2 ring-amber-500/20"
                : "hover:border-amber-400"
            }
          />
        </button>
        <KpiCard
          label="Avg Discount"
          value={metrics.avgGap > 0 ? `${metrics.avgGap}%` : "0%"}
          hint="Custom distributor vs base"
          icon={Percent}
          tone="emerald"
          loading={loading}
        />
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter pricing and tiers"
        tabAriaLabel="Pricing tier"
        loading={loading}
        activeTab={tierFilter}
        onTabChange={setTierFilter}
        tabs={[
          { id: "all", label: "All products", count: products.length, dot: null },
          {
            id: "custom",
            label: "Custom trade price",
            count: metrics.customDistCount,
            dot: "bg-[#C9A24B]",
          },
          {
            id: "fallback",
            label: "Uses base price",
            count: Math.max(0, products.length - metrics.customDistCount),
            dot: "bg-slate-400",
          },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search product or SKU"
        searchAriaLabel="Search pricing"
        controls={
          <Select
            value={categoryFilter}
            onValueChange={setCategoryFilter}
            aria-label="Filter by category"
            size="sm"
            popoverWidth="auto"
            leftIcon={Layers}
            active={categoryFilter !== "all"}
            className="w-full sm:w-auto sm:min-w-[164px]"
            options={[
              { value: "all", label: "All categories" },
              ...categories.filter(Boolean).map((cat) => ({ value: cat, label: cat })),
            ]}
          />
        }
        summary={
          loading ? (
            "Loading pricing…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "product" : "products"}
            </>
          )
        }
        chips={[
          tierFilter !== "all" && {
            key: "tier",
            label: tierFilter === "custom" ? "Custom trade price" : "Uses base price",
            clear: () => setTierFilter("all"),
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
        ]}
        onClearAll={() => {
          setTierFilter("all");
          setCategoryFilter("all");
          setQuery("");
        }}
      />

      {/* Pricing Table (Desktop) + Touch Cards (Mobile) */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-5 sm:p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Tag className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching products
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your search or filter.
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
                        <span>Base</span>
                        <SortIndicator column="base" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort("distributor")}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-emerald-800 hover:text-emerald-950"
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
                        <span>Premium</span>
                        <SortIndicator column="premium" />
                      </button>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleSort("moq")}
                        className="mx-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                      >
                        <span>Min Qty (S / D / P)</span>
                        <SortIndicator column="moq" />
                      </button>
                    </th>
                    {!isStaff && (
                      <th
                        scope="col"
                        className="whitespace-nowrap py-3.5 pl-3 pr-3.5 xl:pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
                      >
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((p) => {
                    const snap = getPricingSnapshot(p);
                    return (
                      <tr
                        key={p._id || p.id || p.slug}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-3 xl:py-4 pl-3.5 xl:pl-6 pr-3 align-middle">
                          <div className="flex items-center gap-3.5">
                            <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              {p.images?.[0] ? (
                                <Image
                                  src={getCloudinaryUrl(p.images[0], "thumb")}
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
                                {p.categoryName} ·{" "}
                                {snap.unitMeta.type === "bundle"
                                  ? `${snap.pcs} pcs/bundle`
                                  : snap.unitMeta.type === "bale"
                                    ? snap.unitMeta.baleSizeLabel
                                      ? `Bale (${snap.unitMeta.baleSizeLabel})`
                                      : "Bale"
                                    : "Piece"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 text-right align-middle">
                          {snap.base > 0 ? (
                            <>
                              <p className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                                {formatNaira(snap.base)}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                {snap.unitMeta.showPerPiece
                                  ? `${formatNaira(Math.round(snap.base / snap.pcs))}/pc`
                                  : `per ${snap.unitMeta.labelLower}`}
                              </p>
                            </>
                          ) : p.stockStatus === "Coming Soon" ? (
                            <span className="inline-flex items-center rounded-full bg-[#F2F5FC] px-2 py-0.5 text-[11px] font-semibold text-[#233A68]">
                              Coming Soon
                            </span>
                          ) : (
                            <span className="text-xs text-[#94A3B8]">—</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 text-right align-middle">
                          {snap.hasCustomDist ? (
                            <>
                              <p className="font-display text-[14.5px] font-bold text-emerald-700">
                                {formatNaira(snap.effectiveDist)}
                              </p>
                              <p className="text-[11px] text-emerald-700/80">
                                -{snap.distGap}% vs base
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-xs font-medium text-[#94A3B8]">Uses base</p>
                              <p className="text-[11px] text-[#94A3B8]">
                                {formatNaira(snap.base)}
                              </p>
                            </>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 text-right align-middle">
                          {snap.hasCustomPrem ? (
                            <>
                              <p className="font-display text-[14.5px] font-bold text-[#8E6514]">
                                {formatNaira(snap.effectivePrem)}
                              </p>
                              <p className="text-[11px] text-[#8E6514]/85">
                                -{snap.premGap}% vs base
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-xs font-medium text-[#94A3B8]">
                                {snap.premSource === "distributor" ? "Uses dist" : "Uses base"}
                              </p>
                              <p className="text-[11px] text-[#94A3B8]">
                                {formatNaira(snap.effectivePrem)}
                              </p>
                            </>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 xl:py-4 text-center align-middle text-xs font-semibold text-[#334155]">
                          {snap.stdMoq} <span className="text-[#CBD5E1]">/</span>{" "}
                          <span className="text-emerald-700">{snap.distMoq}</span>{" "}
                          <span className="text-[#CBD5E1]">/</span>{" "}
                          <span className="text-[#8E6514]">{snap.premMoq}</span>
                        </td>

                        {!isStaff && (
                          <td className="whitespace-nowrap py-3 xl:py-4 pl-3 pr-3.5 xl:pr-6 text-right align-middle">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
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

            {/* Mobile Touch-Friendly Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((p) => {
                const snap = getPricingSnapshot(p);
                return (
                  <li key={p._id || p.id || p.slug} className="space-y-3 bg-white p-4">
                    <div className="flex items-start gap-3">
                      <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                        {p.images?.[0] ? (
                          <Image
                            src={getCloudinaryUrl(p.images[0], "thumb")}
                            alt={p.name}
                            fill
                            sizes="40px"
                            className="object-cover object-[50%_18%]"
                          />
                        ) : (
                          <Package className="m-auto mt-3.5 size-4 text-[#94A3B8]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                          {p.categoryName} ·{" "}
                          {snap.unitMeta.type === "bundle"
                            ? `${snap.pcs} pieces/bundle`
                            : snap.unitMeta.type === "bale"
                              ? snap.unitMeta.baleSizeLabel
                                ? `Bale (${snap.unitMeta.baleSizeLabel})`
                                : "Bale"
                              : "Piece"}
                        </p>
                      </div>
                      {snap.hasCustomDist && snap.distGap > 0 && (
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          -{snap.distGap}%
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] p-3 text-xs tabular-nums">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                          Base
                        </p>
                        <p className="mt-0.5 truncate font-display text-[13px] font-bold text-[#0D1A3D]">
                          {formatNaira(snap.base)}
                        </p>
                        <p className="text-[10px] text-[#64748B]">Min {snap.stdMoq}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-emerald-700">
                          Dist
                        </p>
                        <p
                          className={`mt-0.5 truncate font-display text-[13px] font-bold ${
                            snap.hasCustomDist ? "text-emerald-700" : "text-[#94A3B8]"
                          }`}
                        >
                          {snap.hasCustomDist ? formatNaira(snap.effectiveDist) : "Base"}
                        </p>
                        <p className="text-[10px] text-[#64748B]">Min {snap.distMoq}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8E6514]">
                          Premium
                        </p>
                        <p
                          className={`mt-0.5 truncate font-display text-[13px] font-bold ${
                            snap.hasCustomPrem ? "text-[#8E6514]" : "text-[#94A3B8]"
                          }`}
                        >
                          {snap.hasCustomPrem
                            ? formatNaira(snap.effectivePrem)
                            : snap.premSource === "distributor"
                              ? "Dist"
                              : "Base"}
                        </p>
                        <p className="text-[10px] text-[#64748B]">Min {snap.premMoq}</p>
                      </div>
                    </div>

                    {!isStaff && (
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] active:bg-[#F4F7FC]"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit pricing &amp; minimums</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3 text-xs text-[#5B6C84] tabular-nums sm:px-6">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{products.length}</strong> products
              </span>
              <span className="text-[11px]">
                Fallback: Premium -&gt; Distributor -&gt; Base Price
              </span>
            </div>
          </>
        )}
      </div>

      {/* Edit Pricing Bottom Sheet (Mobile) / Centered Modal (Desktop) */}
      <DialogPrimitive.Root
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,520px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {editing && (
              <form onSubmit={handleSavePrices} className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 bg-[#0D1A3D] px-5 pb-4 pt-2.5 text-white sm:px-6 sm:py-5">
                  <span
                    aria-hidden="true"
                    className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
                  />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                        Update Pricing &amp; MOQ
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-white/70">
                        {editing.name} ·{" "}
                        {(() => {
                          const meta = getUnitMeta(editing);
                          if (meta.type === "piece") return "Sold per piece";
                          if (meta.type === "bale") {
                            return meta.baleSizeLabel ? `Bale (${meta.baleSizeLabel})` : "Whole bale";
                          }
                          return `${meta.bundleSize} pcs/bundle`;
                        })()}
                      </DialogPrimitive.Description>
                    </div>
                    <DialogPrimitive.Close
                      aria-label="Close modal"
                      className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white sm:size-8"
                    >
                      <X className="size-4" />
                    </DialogPrimitive.Close>
                  </div>
                </div>
                <div className="h-[2.5px] w-full shrink-0 bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B]" />

                <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
                  {/* Standard Base Price */}
                  <div>
                    <label htmlFor="pr-base" className="block text-xs font-semibold text-[#0D1A3D]">
                      {getUnitMeta(editing).type === "piece"
                        ? "Price per Piece"
                        : getUnitMeta(editing).type === "bale"
                          ? "Price per Bale"
                          : "Bundle Base Price"}
                    </label>
                    <NairaField
                      id="pr-base"
                      required
                      value={editBase}
                      onChange={setEditBase}
                      placeholder="18,000"
                    />
                  </div>

                  {/* Distributor (Optional) */}
                  <div className="rounded-xl border border-[#E3EAF4] bg-[#F8FAFC]/80 p-4">
                    <div className="flex items-center gap-2">
                      <Handshake className="size-3.5 text-emerald-700" aria-hidden="true" />
                      <label htmlFor="pr-dist" className="text-xs font-semibold text-[#0D1A3D]">
                        Distributor Price <span className="font-normal text-[#64748B]">(optional)</span>
                      </label>
                    </div>
                    <NairaField
                      id="pr-dist"
                      value={editDistributor}
                      onChange={setEditDistributor}
                      placeholder={
                        editPreview.base > 0
                          ? `Uses base: ${formatWithCommas(editPreview.base)}`
                          : "Leave blank for base price"
                      }
                      error={Boolean(editPreview.errors.distributor)}
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        editPreview.errors.distributor
                          ? "font-semibold text-rose-600"
                          : "text-[#64748B]"
                      }`}
                    >
                      {editPreview.errors.distributor ||
                        (editPreview.hasDist
                          ? `Saves ${Math.round(((editPreview.base - editPreview.effectiveDist) / Math.max(1, editPreview.base)) * 100)}% vs base`
                          : "Blank uses base price")}
                    </p>
                  </div>

                  {/* Premium Distributor (Optional) */}
                  <div className="rounded-xl border border-[#E7DEC4] bg-[#FCFBF7] p-4">
                    <div className="flex items-center gap-2">
                      <Crown className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                      <label htmlFor="pr-prem" className="text-xs font-semibold text-[#0D1A3D]">
                        Premium Distributor Price{" "}
                        <span className="font-normal text-[#64748B]">(optional)</span>
                      </label>
                    </div>
                    <NairaField
                      id="pr-prem"
                      value={editPremium}
                      onChange={setEditPremium}
                      tone="gold"
                      placeholder={
                        editPreview.effectiveDist > 0
                          ? `Uses ${editPreview.hasDist ? "dist" : "base"}: ${formatWithCommas(editPreview.effectiveDist)}`
                          : "Leave blank for fallback"
                      }
                      error={Boolean(editPreview.errors.premium)}
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        editPreview.errors.premium
                          ? "font-semibold text-rose-600"
                          : "text-[#64748B]"
                      }`}
                    >
                      {editPreview.errors.premium ||
                        (editPreview.hasPrem
                          ? `Saves ${Math.round(((editPreview.base - editPreview.effectivePrem) / Math.max(1, editPreview.base)) * 100)}% vs base`
                          : editPreview.hasDist
                            ? `Blank uses distributor price (${formatNaira(editPreview.effectiveDist)})`
                            : `Blank uses base price (${formatNaira(editPreview.base)})`)}
                    </p>
                  </div>

                  {editPreview.hasErrors && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                      <AlertCircle className="size-4 shrink-0 text-rose-600" aria-hidden="true" />
                      <span>
                        Price order: <strong>Base</strong> &gt; <strong>Distributor</strong> &ge;{" "}
                        <strong>Premium</strong>.
                      </span>
                    </div>
                  )}

                  {/* 3-Tier Minimum Quantities */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-[#EEF2F7] pt-4">
                    <div>
                      <label htmlFor="pr-moq" className="block text-[11px] font-semibold text-[#5B6C84]">
                        Min Std
                      </label>
                      <input
                        id="pr-moq"
                        type="number"
                        min="1"
                        required
                        value={editMoq}
                        onChange={(e) => setEditMoq(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pr-dist-moq" className="block text-[11px] font-semibold text-emerald-700">
                        Min Dist
                      </label>
                      <input
                        id="pr-dist-moq"
                        type="number"
                        min="1"
                        required
                        value={editDistMoq}
                        onChange={(e) => setEditDistMoq(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="pr-prem-moq" className="block text-[11px] font-semibold text-[#8E6514]">
                        Min Prem
                      </label>
                      <input
                        id="pr-prem-moq"
                        type="number"
                        min="1"
                        required
                        value={editPremMoq}
                        onChange={(e) => setEditPremMoq(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-5 pb-[max(0.95rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-6 sm:py-4">
                  <Button
                    type="button"
                    variant="outlineWhite"
                    shape="pill"
                    onClick={() => setEditing(null)}
                    className="h-11 px-5 text-xs font-semibold normal-case tracking-normal sm:h-9"
                  >
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={saving || editPreview.hasErrors}
                    className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-55 sm:h-9 sm:flex-none"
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
