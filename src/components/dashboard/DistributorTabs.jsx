"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Minus,
  Package,
  Plus,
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
import { getBundleSize, getUnitMeta, getUnitPriceForRole } from "@/services";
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
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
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
  const [qtyMap, setQtyMap] = useState({});

  const categories = useMemo(() => {
    const set = new Set(["All"]);
    catalog.forEach((p) => {
      const cat = p.categoryName || p.category;
      if (cat && typeof cat === "string") set.add(cat);
    });
    return Array.from(set);
  }, [catalog]);

  const filtered = useMemo(() => {
    return catalog.filter((p) => {
      const cat = p.categoryName || p.category || "";
      if (category !== "All" && cat !== category) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${p.name || ""} ${p.sku || ""} ${cat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catalog, category, query]);

  const selection = useMemo(() => {
    let lines = 0;
    let totalUnits = 0;
    let totalPieces = 0;
    let estimatedTotal = 0;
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
        const unit = getUnitPriceForRole({ ...p, quantity: qty }, role);
        estimatedTotal += unit * qty;
      }
    }
    return { lines, totalUnits, totalPieces, estimatedTotal };
  }, [catalog, qtyMap, role]);

  function handleSubmit(goCheckout = false) {
    if (selection.lines === 0) {
      toast.info("Select at least one product quantity first.");
      return;
    }
    const items = [];
    for (const p of catalog) {
      const id = p.id || p._id;
      const qty = Number(qtyMap[id] || 0);
      if (qty > 0) {
        items.push({ product: p, quantity: qty });
      }
    }
    onAddBulkToCart(items, goCheckout);
    setQtyMap({});
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
            Quick order sheet
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Enter quantities across multiple products in one table and add everything to your cart at once.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input
            type="search"
            enterKeyHint="search"
            autoCapitalize="none"
            autoCorrect="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search product name or SKU…"
            className="h-11 rounded-xl border-[#e3eaf4] bg-white pl-9 pr-9 text-base shadow-2xs sm:h-10 sm:text-xs [&::-webkit-search-cancel-button]:hidden"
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <p className="tabular-nums">
          Showing <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span> of{" "}
          {catalog.length} products
        </p>
        {selection.lines > 0 && (
          <button
            type="button"
            onClick={() => setQtyMap({})}
            className="cursor-pointer font-semibold text-[#8E6514] underline-offset-4 hover:text-[#0D1A3D] hover:underline"
          >
            Clear {selection.lines} selected
          </button>
        )}
      </div>

      {categories.length > 1 && (
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 sm:flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:py-1.5 ${
                category === cat
                  ? "bg-[#0D1A3D] text-white"
                  : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc] hover:text-[#0D1A3D]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 ring-1 ring-gray-200/70">
              <ShoppingCart className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
              No matching products
            </h3>
            <p className="mt-1 text-[13px] text-gray-500">
              Try clearing your search or selecting another category.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Quick-Order Cards */}
            <div className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((p) => {
                const id = p.id || p._id;
                const qty = Number(qtyMap[id] || 0);
                const effectiveQty = qty > 0 ? qty : 1;
                const unitPrice = getUnitPriceForRole(
                  { ...p, quantity: effectiveQty },
                  role
                );
                const retailPrice = Number(p.retailPrice || unitPrice);
                const hasDiscount = unitPrice < retailPrice;
                const pcsPerPack = getBundleSize(p);
                const img = p.images?.[0];
                const meta = getUnitMeta(p);
                const packLabel =
                  meta.type === "piece"
                    ? "Single piece"
                    : meta.type === "bale"
                      ? meta.baleSizeLabel
                        ? `Bale (${meta.baleSizeLabel})`
                        : "Whole bale"
                      : `${pcsPerPack} pcs / bundle`;

                return (
                  <div
                    key={`m-${id}`}
                    className={`space-y-3 p-4 transition-colors ${
                      qty > 0 ? "bg-[#F4F7FC]" : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {img ? (
                        <span className="relative block h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                          <Image
                            src={img}
                            alt={p.name}
                            fill
                            sizes="48px"
                            className="object-cover object-[50%_18%]"
                          />
                        </span>
                      ) : (
                        <span className="flex h-14 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                          <Package className="size-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {packLabel}
                          {p.sku ? ` · ${p.sku}` : ""}
                        </p>
                        <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                          <span className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                            {formatNaira(unitPrice)}
                          </span>
                          {hasDiscount && (
                            <span className="text-[11px] text-gray-400 line-through">
                              {formatNaira(retailPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-white p-0.5">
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
                          className="flex size-9 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors active:scale-95 hover:bg-[#F4F6FA] disabled:opacity-30"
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
                            const next = Math.max(
                              0,
                              Math.min(99, Number(e.target.value) || 0)
                            );
                            setQtyMap((prev) => ({ ...prev, [id]: next }));
                          }}
                          className="w-11 bg-transparent text-center text-sm font-bold text-[#0D1A3D] tabular-nums focus:outline-none"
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
                          className="flex size-9 cursor-pointer items-center justify-center rounded-full text-[#0D1A3D] transition-colors active:scale-95 hover:bg-[#F4F6FA]"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <p className="font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                        {qty > 0 ? formatNaira(unitPrice * qty) : "-"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                  <th className="py-3.5 pl-6 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Product
                  </th>
                  <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Pack size
                  </th>
                  <th className="px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Your unit price
                  </th>
                  <th className="px-3.5 py-3.5 text-center text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Qty
                  </th>
                  <th className="py-3.5 pl-3.5 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F7]">
                {filtered.map((p) => {
                  const id = p.id || p._id;
                  const qty = Number(qtyMap[id] || 0);
                  const effectiveQty = qty > 0 ? qty : 1;
                  const unitPrice = getUnitPriceForRole(
                    { ...p, quantity: effectiveQty },
                    role
                  );
                  const retailPrice = Number(p.retailPrice || unitPrice);
                  const hasDiscount = unitPrice < retailPrice;
                  const pcsPerPack = getBundleSize(p);
                  const img = p.images?.[0];

                  return (
                    <tr
                      key={id}
                      className={`transition-colors ${
                        qty > 0 ? "bg-[#F4F7FC]" : "bg-white hover:bg-[#F8FAFE]"
                      }`}
                    >
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3.5">
                          {img ? (
                            <span className="relative h-12 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                              <Image
                                src={img}
                                alt={p.name}
                                fill
                                sizes="44px"
                                className="object-cover object-[50%_18%]"
                              />
                            </span>
                          ) : (
                            <span className="flex h-12 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F4F6FA] text-[#8B98AB] ring-1 ring-[#E3EAF4]">
                              <Package className="size-4" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                              {p.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                              {p.sku || p.categoryName || ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#5B6C84]">
                        {(() => {
                          const meta = getUnitMeta(p);
                          if (meta.type === "piece") return "Single piece";
                          if (meta.type === "bale") {
                            return meta.baleSizeLabel ? `Bale (${meta.baleSizeLabel})` : "Whole bale";
                          }
                          return `${pcsPerPack} pcs / bundle`;
                        })()}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <span className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                          {formatNaira(unitPrice)}
                        </span>
                        {hasDiscount && (
                          <span className="ml-1.5 text-[11px] text-gray-400 line-through">
                            {formatNaira(retailPrice)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="mx-auto flex w-fit items-center gap-1 rounded-full border border-[#DCE3EE] bg-white p-0.5">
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
                              const next = Math.max(
                                0,
                                Math.min(99, Number(e.target.value) || 0)
                              );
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
                      </td>
                      <td className="whitespace-nowrap py-3.5 pl-4 pr-6 text-right font-display text-[14px] font-semibold text-[#0D1A3D]">
                        {qty > 0 ? formatNaira(unitPrice * qty) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}

        {/* Action Footer */}
        <div className="flex flex-col gap-3 border-t border-[#E7ECF4] bg-[#0D1A3D] px-4 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-xs tabular-nums">
            <span className="font-semibold text-[#EAD08B]">
              {selection.lines} {selection.lines === 1 ? "product" : "products"}
            </span>{" "}
            · {selection.totalUnits} {selection.totalUnits === 1 ? "unit" : "units"}
            {selection.totalPieces > 0 ? ` (${selection.totalPieces} pcs)` : ""} · Estimated{" "}
            <strong className="font-display text-sm text-white">
              {formatNaira(selection.estimatedTotal)}
            </strong>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              disabled={selection.lines === 0}
              onClick={() => handleSubmit(false)}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-transparent px-4 text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45 sm:h-9"
            >
              Add to cart
            </button>
            <button
              type="button"
              disabled={selection.lines === 0}
              onClick={() => handleSubmit(true)}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EAD08B] px-5 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 sm:h-9"
            >
              <span>Add &amp; checkout</span>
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
}) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
          Distributor application
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Track your distributor approval status and submitted business details.
        </p>
      </div>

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

export function DistributorBusinessProfileTab({ user, isApproved }) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const liveApi = isApiConfigured();
  const existing = user?.businessProfile || {};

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
            Upload your business logo and storefront details for the Humaiddan Stores distributor directory.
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
    </div>
  );
}
