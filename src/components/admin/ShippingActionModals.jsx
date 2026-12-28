"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Bike,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  MapPin,
  Package,
  Printer,
  StickyNote,
  Store,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  downloadOrderDeliveryPdf,
  generateOrderDeliveryPngBlob,
} from "@/lib/receipt-pdf";
import { Button } from "@/components/ui/button";

function getOrderId(order) {
  return String(order?.id || order?.orderRef || order?._id || "");
}

function formatItemQty(item) {
  const qty = Number(item?.quantity || item?.qty || 1);
  const unitType = String(item?.unitType || "bundle").toLowerCase();
  if (unitType === "bale") {
    const label = item?.baleSizeLabel ? ` (${item.baleSizeLabel})` : "";
    return `${qty} ${qty === 1 ? "bale" : "bales"}${label}`;
  }
  if (unitType === "piece") {
    return `${qty} ${qty === 1 ? "piece" : "pieces"}`;
  }
  const bundleSize = Number(item?.bundleSize || 10);
  const pieces = Number(item?.totalPieces) || qty * bundleSize;
  return `${qty} ${qty === 1 ? "bundle" : "bundles"} (${pieces} ${pieces === 1 ? "piece" : "pieces"})`;
}

function getDestinationLine(order) {
  const mKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const addr = order?.shippingAddress || {};
  if (mKey === "pickup") return "Shop pickup";
  const parts = [
    mKey === "park" && addr.preferredPark ? `Park: ${addr.preferredPark}` : "",
    addr.street,
    [addr.city, addr.state].filter(Boolean).join(", "),
  ].filter(Boolean);
  return parts.join(" · ") || "Destination pending";
}

/**
 * Interactive Packing Checklist Modal.
 * Staff must check off every item before clicking "Packed" (moves Confirmed -> Packing).
 */
export function PackOrderModal({
  open,
  onOpenChange,
  order,
  busy = false,
  readOnly = false,
  onConfirmPacked,
}) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const [checkedMap, setCheckedMap] = useState({});

  useEffect(() => {
    if (open) {
      setCheckedMap({});
    }
  }, [open, order]);

  if (!order) return null;

  const id = getOrderId(order);
  const checkedCount = items.reduce(
    (sum, _item, idx) => sum + (checkedMap[idx] ? 1 : 0),
    0
  );
  const allChecked = items.length === 0 || checkedCount === items.length;
  const pct = items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 100;

  function toggleIndex(idx) {
    if (readOnly) return;
    setCheckedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function handleCheckAll() {
    if (readOnly) return;
    if (allChecked) {
      setCheckedMap({});
    } else {
      const next = {};
      items.forEach((_item, idx) => {
        next[idx] = true;
      });
      setCheckedMap(next);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,540px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F7] px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-white">
                <Package className="size-4.5" />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-base font-bold text-[#0D1A3D]">
                  {readOnly ? `Items in #${id}` : `Pack Order #${id}`}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  {order?.customer?.name || "Customer"} · {getDestinationLine(order)}
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              disabled={busy}
              aria-label="Close packing modal"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Progress Strip */}
          {!readOnly && items.length > 0 && (
            <div className="border-b border-[#EEF2F7] bg-[#F8FAFC] px-5 py-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0D1A3D] tabular-nums">
                  {checkedCount} of {items.length} {items.length === 1 ? "item" : "items"} checked
                </span>
                <button
                  type="button"
                  onClick={handleCheckAll}
                  className="cursor-pointer font-semibold text-[#0D1A3D] underline decoration-[#CBD5E1] underline-offset-2 hover:decoration-[#0D1A3D]"
                >
                  {allChecked ? "Uncheck all" : "Check all"}
                </button>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    allChecked ? "bg-emerald-600" : "bg-[#0D1A3D]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {/* Items Checklist */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            {items.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#64748B]">
                No line items attached to this order.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {items.map((item, idx) => {
                  const checked = Boolean(checkedMap[idx]);
                  const img = item?.image || "";
                  return (
                    <li key={`${item?.productId || item?.sku || item?.name || "item"}-${idx}`}>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => toggleIndex(idx)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                          readOnly
                            ? "border-[#E6ECF4] bg-white"
                            : checked
                              ? "cursor-pointer border-emerald-200 bg-emerald-50/60"
                              : "cursor-pointer border-[#E2E8F0] bg-white hover:border-[#0D1A3D]/40 hover:bg-[#F8FAFC]"
                        }`}
                      >
                        {!readOnly && (
                          <span
                            className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              checked
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-[#CBD5E1] bg-white"
                            }`}
                          >
                            {checked && <Check className="size-3.5" strokeWidth={2.5} />}
                          </span>
                        )}

                        <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9] ring-1 ring-black/5">
                          {img ? (
                            <Image
                              src={img}
                              alt={item?.name || "Product"}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <Package className="size-4 text-[#94A3B8]" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-semibold ${
                              checked && !readOnly
                                ? "text-emerald-950"
                                : "text-[#0D1A3D]"
                            }`}
                          >
                            {item?.name || "Product item"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {[
                              item?.sku ? `SKU ${item.sku}` : "",
                              item?.size ? `Size ${item.size}` : "",
                              item?.color ? item.color : "",
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Standard variant"}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                            checked && !readOnly
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-[#EEF2F9] text-[#0D1A3D]"
                          }`}
                        >
                          {formatItemQty(item)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#EEF2F7] bg-white px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              disabled={busy}
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              {readOnly ? "Close" : "Cancel"}
            </Button>
            {!readOnly && (
              <Button
                type="button"
                size="sm"
                shape="pill"
                disabled={busy || !allChecked}
                onClick={() => void onConfirmPacked?.(order)}
                className="h-9 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857] disabled:opacity-45"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{busy ? "Saving..." : "Packed"}</span>
              </Button>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Confirmation modal for moving an order to Shipping or Delivered.
 */
export function ConfirmShippingStageModal({
  open,
  onOpenChange,
  order,
  targetStatus, // "Dispatched" | "Delivered"
  busy = false,
  onConfirm,
}) {
  if (!order || !targetStatus) return null;

  const id = getOrderId(order);
  const isShipping = targetStatus === "Dispatched";
  const mKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPark = mKey === "park";
  const isPickup = mKey === "pickup";
  const ActionIcon = !isShipping
    ? CheckCircle2
    : isPark
      ? Truck
      : isPickup
        ? Store
        : Bike;

  const badgeClass = !isShipping
    ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
    : isPark
      ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
      : isPickup
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
        : "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200";

  const btnClass = !isShipping
    ? "bg-emerald-600 hover:bg-emerald-700"
    : isPark
      ? "bg-amber-600 hover:bg-amber-700"
      : isPickup
        ? "bg-emerald-600 hover:bg-emerald-700"
        : "bg-sky-600 hover:bg-sky-700";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,430px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#DCE3EE] bg-white p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${badgeClass}`}>
              <ActionIcon className="size-5" />
            </span>
            <div>
              <DialogPrimitive.Title className="font-display text-base font-bold text-[#0D1A3D]">
                {isShipping
                  ? isPark
                    ? "Mark ready for park?"
                    : isPickup
                      ? "Mark ready for pickup?"
                      : "Send with dispatch rider?"
                  : isPickup
                    ? "Confirm order picked up?"
                    : "Confirm order delivered?"}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-[#64748B]">
                {isShipping
                  ? isPark
                    ? `Order #${id} will move to Take to Park for interstate waybill drop-off.`
                    : isPickup
                      ? `Order #${id} will move to Awaiting Pickup at Abule Egba shop.`
                      : `Order #${id} will move to Hand to Rider for Lagos delivery.`
                  : isPickup
                    ? `Confirm the customer has picked up order #${id} at the shop.`
                    : `Confirm the customer has received order #${id} in good condition.`}
              </DialogPrimitive.Description>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 rounded-xl border border-[#E6ECF4] bg-[#F8FAFC] p-3.5 text-xs">
            <p className="font-bold text-[#0D1A3D]">
              {order?.customer?.name || "Customer"}{" "}
              <span className="font-mono text-[11px] font-medium text-[#64748B]">
                (#{id})
              </span>
            </p>
            <p className="flex items-start gap-1.5 text-[#475569]">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#64748B]" />
              <span>{getDestinationLine(order)}</span>
            </p>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              disabled={busy}
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              shape="pill"
              disabled={busy}
              onClick={() => void onConfirm?.(order, targetStatus)}
              className={`h-9 px-5 text-xs font-semibold normal-case tracking-normal text-white ${btnClass}`}
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ActionIcon className="size-3.5" />
              )}
              <span>
                {busy
                  ? "Updating..."
                  : isShipping
                    ? isPark
                      ? "Yes, Ready for Park"
                      : isPickup
                        ? "Yes, Ready for Pickup"
                        : "Yes, Send with Rider"
                    : isPickup
                      ? "Yes, Mark Picked Up"
                      : "Yes, Confirm Delivered"}
              </span>
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Compact Notes Modal (bottom sheet on mobile, centered dialog on desktop)
 * opened by clicking the Notes icon on the Shipping Orders page.
 */
export function OrderNotesModal({
  open,
  onOpenChange,
  order,
  deliveryNote = "",
  internalNotes = [],
  formatDate,
}) {
  if (!order) return null;
  const id = getOrderId(order);
  const totalCount = (deliveryNote ? 1 : 0) + internalNotes.length;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(92vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F7] px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
                <StickyNote className="size-4" />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-sm font-bold text-[#0D1A3D]">
                  Order Notes {totalCount > 0 ? `(${totalCount})` : ""}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-[#64748B]">
                  {order?.customer?.name || "Customer"} ·{" "}
                  <span className="font-mono text-[11px]">#{id}</span>
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              aria-label="Close notes"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {deliveryNote && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Delivery / Pickup Note
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#0D1A3D]">
                  {deliveryNote}
                </p>
              </div>
            )}

            {internalNotes.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Internal Notes
                </p>
                {internalNotes.map((note, idx) => {
                  const dateLabel = formatDate ? formatDate(note?.createdAt) : "";
                  return (
                    <div
                      key={note?._id || `sn-${idx}`}
                      className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5"
                    >
                      <p className="text-xs leading-relaxed text-[#0D1A3D]">
                        {String(note?.text || "").trim()}
                      </p>
                      {(dateLabel || note?.authorName) && (
                        <p className="mt-1.5 text-[10.5px] font-medium text-amber-900/75">
                          {[note?.authorName || "Admin", dateLabel]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {totalCount === 0 && (
              <p className="py-6 text-center text-xs text-[#64748B]">
                No notes recorded for this order.
              </p>
            )}
          </div>

          <div className="flex justify-end border-t border-[#EEF2F7] px-5 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              onClick={() => onOpenChange(false)}
              className="h-8 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              Close
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Exact-match Shipping Label Preview Modal.
 * Renders page 1 of the compact Delivery Slip PDF as a crisp PNG with
 * a Download PDF action below it.
 */
export function LabelPreviewModal({ open, onOpenChange, order }) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!open || !order) {
      setPreviewUrl("");
      setError("");
      setLoading(false);
      return undefined;
    }

    let active = true;
    let createdUrl = "";
    setLoading(true);
    setError("");

    generateOrderDeliveryPngBlob(order)
      .then(({ blob }) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setPreviewUrl(createdUrl);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "Could not render label preview.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, order, reloadTick]);

  if (!order) return null;
  const id = getOrderId(order);

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadOrderDeliveryPdf(order);
      toast.success(`Downloaded shipping label for #${id}`);
    } catch (err) {
      toast.error(err?.message || "Could not download shipping label PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,540px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F7] px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2F9] text-[#0D1A3D]">
                <Printer className="size-4" />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-sm font-bold text-[#0D1A3D]">
                  Shipping Label
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-[#64748B]">
                  {order?.customer?.name || "Customer"} ·{" "}
                  <span className="font-mono text-[11px]">#{id}</span>
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              aria-label="Close label preview"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Preview Stage */}
          <div className="flex min-h-[240px] flex-1 items-center justify-center overflow-y-auto bg-[#F1F5F9] p-4 sm:p-6">
            {loading && (
              <div className="flex flex-col items-center gap-2 py-10 text-xs text-[#64748B]">
                <Loader2 className="size-5 animate-spin text-[#0D1A3D]" />
                <span>Preparing label preview...</span>
              </div>
            )}

            {!loading && error && (
              <div className="flex flex-col items-center gap-2.5 py-8 text-center">
                <p className="max-w-xs text-xs text-rose-700">{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  shape="pill"
                  onClick={() => setReloadTick((t) => t + 1)}
                  className="h-8 px-4 text-xs font-semibold normal-case tracking-normal"
                >
                  Retry Preview
                </Button>
              </div>
            )}

            {!loading && !error && previewUrl && (
              <img
                src={previewUrl}
                alt={`Shipping label preview for order ${id}`}
                className="max-h-[58dvh] w-full max-w-[440px] rounded-xl border border-[#DCE3EE] bg-white object-contain shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)]"
              />
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[#EEF2F7] bg-white px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              Close
            </Button>
            <Button
              type="button"
              size="sm"
              shape="pill"
              disabled={downloading}
              onClick={() => void handleDownload()}
              className="h-9 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#16285A]"
            >
              {downloading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              <span>{downloading ? "Downloading..." : "Download PDF"}</span>
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
