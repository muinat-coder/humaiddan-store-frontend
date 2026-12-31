"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Package } from "lucide-react";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { getUnitMeta } from "@/services";

export function AdminInventoryAlerts({
  items = [],
  lowStockCount = null,
  loading = false,
  footerHref = "/admin/inventory",
  footerLabel = "Manage inventory",
  isStaff = false,
}) {
  const list = Array.isArray(items) ? items.slice(0, 6) : [];
  const totalCount =
    lowStockCount !== null && lowStockCount !== undefined
      ? Number(lowStockCount) || 0
      : list.length;

  const outCount = list.filter((i) => Math.max(0, Number(i.onHand) || 0) === 0).length;
  const lowCount = Math.max(0, list.length - outCount);
  const subtitle =
    loading && list.length === 0
      ? "Checking stock levels…"
      : totalCount > 0
        ? [
            outCount > 0 ? `${outCount} out of stock` : null,
            lowCount > 0 ? `${lowCount} running low` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Products running low or out of stock"
        : "Active stock watch";

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
      {/* Shared Header */}
      <div
        data-staff-card-header
        className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] px-4 py-3.5 sm:px-5 sm:py-4"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D] sm:text-[16px]">
              Inventory Alerts
            </h2>
            {!(loading && list.length === 0) && totalCount > 0 && (
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#FEF8EA] px-1.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1] tabular-nums">
                {totalCount}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#64748B]">{subtitle}</p>
        </div>
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
            !loading && totalCount === 0
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
              : "bg-[#FEF8EA] text-[#9A7218] ring-[#E9D5A1]"
          }`}
          aria-hidden="true"
        >
          {!loading && totalCount === 0 ? (
            <CheckCircle2 className="size-4" strokeWidth={1.9} />
          ) : (
            <AlertTriangle className="size-4" strokeWidth={1.9} />
          )}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col">
        {loading && list.length === 0 ? (
          <div
            data-staff-alerts-grid
            className="grid grid-cols-1 gap-2 p-3.5 sm:grid-cols-2 sm:gap-2.5 sm:p-4 xl:grid-cols-1 xl:gap-2 xl:p-3.5"
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EDF1F7] p-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="size-10 shrink-0 animate-pulse rounded-xl bg-[#E9EEF5]" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#E9EEF5]" />
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#F1F5F9]" />
                  </div>
                </div>
                <div className="h-5 w-16 shrink-0 animate-pulse rounded-full bg-[#F1F5F9]" />
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
              <CheckCircle2 className="size-5" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <p className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
              Stock levels look healthy
            </p>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-[#64748B]">
              Every active product is comfortably above its alert threshold.
            </p>
          </div>
        ) : (
          <ul
            data-staff-alerts-grid
            className="grid grid-cols-1 gap-2 p-3.5 sm:grid-cols-2 sm:gap-2.5 sm:p-4 xl:grid-cols-1 xl:gap-2 xl:p-3.5"
          >
            {list.map((item) => {
              const title = item.productName || item.name || "Product";
              const qty = Math.max(0, Number(item.onHand) || 0);
              const threshold = Math.max(
                1,
                Number(item.lowStockThreshold || item.reorderLevel) || 5
              );
              const isOut = qty === 0;
              const unitMeta = getUnitMeta(item);
              const unitWord = qty === 1 ? unitMeta.labelLower : unitMeta.pluralLower;
              const targetHref = `/admin/products/${encodeURIComponent(item.slug || item.id)}`;

              return (
                <li key={item.id} className="min-w-0">
                  <Link
                    href={targetHref}
                    title={`${title}${isStaff ? "" : ` · Alert at ${threshold}`}`}
                    className={`group flex h-full min-w-0 touch-manipulation items-center justify-between gap-2.5 rounded-xl border p-2.5 transition-[color,background-color,border-color,box-shadow,transform] active:scale-[0.99] hover:shadow-[0_4px_14px_-10px_rgba(13,26,61,0.2)] ${
                      isOut
                        ? "border-rose-200/70 bg-rose-50/25 hover:border-rose-300 hover:bg-[#FFF5F6]"
                        : "border-[#E5ECF5] bg-[#FAFBFD] hover:border-[#CBD7E8] hover:bg-white"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E3EAF4] bg-[#F4F6FA]">
                        <span className="flex size-full items-center justify-center overflow-hidden rounded-[11px]">
                          {item.image ? (
                            <img
                              src={getCloudinaryUrl(item.image, "thumb")}
                              alt={title}
                              width={40}
                              height={40}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover"
                            />
                          ) : (
                            <Package className="size-4 text-[#94A3B8]" aria-hidden="true" />
                          )}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`absolute -right-0.5 -top-0.5 size-2.5 rounded-full ring-2 ring-white ${
                            isOut ? "bg-rose-500" : "bg-amber-500"
                          }`}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold leading-snug text-[#0D1A3D] transition-colors group-hover:text-[#1D4ED8]">
                          {title}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[10.5px] text-[#64748B] tabular-nums">
                          {item.sku ? item.sku : ""}
                          {item.sku && !isStaff ? " · " : ""}
                          {!isStaff ? `≤${threshold}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                          isOut
                            ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70"
                            : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/70"
                        }`}
                      >
                        {isOut && <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />}
                        <span>{isOut ? "Out of stock" : `${qty} ${unitWord} left`}</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Quiet Footer Action */}
      <Link
        href={footerHref}
        className="flex touch-manipulation select-none items-center justify-between border-t border-[#EEF2F7] bg-[#FAFBFD] px-4 py-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F3F6FA] sm:px-5 sm:py-3.5"
      >
        <span>
          {totalCount > 6 ? `View all ${totalCount} alerts in inventory` : footerLabel}
        </span>
        <ArrowRight className="size-3.5 text-[#64748B]" aria-hidden="true" />
      </Link>
    </section>
  );
}
