"use client";

import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Clock3, Package, X } from "lucide-react";
import { formatNaira } from "@/lib/format";

function formatShortDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function UnpaidReservationsModal({
  open,
  onOpenChange,
  reservations,
  productFilter = null,
  onClearProductFilter,
}) {
  const byProduct = Array.isArray(reservations?.byProduct) ? reservations.byProduct : [];
  const visibleGroups = productFilter
    ? byProduct.filter((g) => {
        if (productFilter.sku && g.sku && g.sku.toUpperCase() === productFilter.sku.toUpperCase()) {
          return true;
        }
        if (productFilter.id && g.productId && g.productId === productFilter.id) {
          return true;
        }
        return (
          productFilter.name &&
          g.name &&
          g.name.toLowerCase() === productFilter.name.toLowerCase()
        );
      })
    : byProduct;

  const totalUnitsShown = visibleGroups.reduce((sum, g) => sum + (Number(g.reservedUnits) || 0), 0);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[86vh] w-[min(95vw,680px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_24px_60px_-20px_rgba(13,26,61,0.35)] focus:outline-none">
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EBF3] bg-[#F8FAFC] px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200">
                <Clock3 className="size-5" strokeWidth={1.9} />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                  Awaiting Payment — Releasable Stock
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  {productFilter?.name ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>
                        Unpaid orders holding <strong>{productFilter.name}</strong> ({totalUnitsShown}{" "}
                        {totalUnitsShown === 1 ? "unit" : "units"}).
                      </span>
                      {onClearProductFilter && (
                        <button
                          type="button"
                          onClick={onClearProductFilter}
                          className="cursor-pointer font-semibold text-[#0D1A3D] underline underline-offset-2"
                        >
                          Show all
                        </button>
                      )}
                    </span>
                  ) : (
                    "Units deducted for unpaid orders. Open any order to follow up or cancel to release stock back."
                  )}
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange?.(false)}
              aria-label="Close"
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#E8EEF5] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 sm:p-5">
            {visibleGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
                  <Package className="size-5" strokeWidth={1.6} />
                </span>
                <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                  No unpaid stock reserved
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  All active orders for this view are already paid.
                </p>
              </div>
            ) : (
              visibleGroups.map((group) => (
                <div
                  key={group.key}
                  className="overflow-hidden rounded-xl border border-[#DCE3EE] bg-white"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#EDF1F7] bg-[#F4F7FC] px-4 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                        {group.name}
                      </p>
                      {group.sku && (
                        <span className="font-mono text-[10px] text-[#5B6C84]">
                          {group.sku}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 ring-1 ring-inset ring-sky-200 tabular-nums">
                      {group.reservedUnits} {group.reservedUnits === 1 ? "unit" : "units"} unpaid
                    </span>
                  </div>
                  <ul className="divide-y divide-[#EDF1F7]">
                    {group.orders.map((ord) => (
                      <li
                        key={`${group.key}-${ord.orderRef}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#0D1A3D]">{ord.orderRef}</span>
                            <span className="text-[#64748B]">·</span>
                            <span className="truncate font-medium text-[#334155]">
                              {ord.customerName}
                            </span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                                ord.paymentStatus === "Part Payment"
                                  ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                                  : "bg-amber-50 text-amber-800 ring-amber-200"
                              }`}
                            >
                              {ord.paymentStatus}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                            {ord.qty} {ord.qty === 1 ? "unit" : "units"} · Due{" "}
                            <strong className="text-[#0D1A3D]">{formatNaira(ord.amountDue)}</strong>
                            {ord.createdAt ? ` · ${formatShortDate(ord.createdAt)}` : ""}
                          </p>
                        </div>
                        <Link
                          href={`/admin/orders/${encodeURIComponent(ord.orderRef)}`}
                          onClick={() => onOpenChange?.(false)}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                        >
                          <span>Open order</span>
                          <ArrowRight className="size-3" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
