"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Bell,
  Bike,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Heart,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Package,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import { useCartStore } from "@/store/useCartStore";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { formatNaira } from "@/lib/format";
import { downloadOrderReceiptPdf } from "@/lib/receipt-pdf";
import { CUSTOMER_ROLES, NIGERIAN_STATES, STORE_INFO } from "@/lib/constants";
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const DELIVERY_SHORT = {
  pickup: "Shop pickup",
  dispatch: "Lagos dispatch",
  park: "Park · Tue & Fri",
};

function getMemberCode(user) {
  const raw = String(user?._id || user?.id || user?.email || "");
  if (!raw) return "HMD-MEMBER";
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return `HMD-${cleaned || "MEMBER"}`;
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function splitName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function EmptyBlock({ icon: Icon, title, description, actionLabel, actionHref }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 ring-1 ring-gray-200/70">
        <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-[15px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-gray-500">
        {description}
      </p>
      {actionLabel && actionHref && (
        <Button
          asChild
          size="sm"
          shape="rounded"
          className="mt-5 bg-[#0D1A3D] px-5 text-white hover:bg-[#162857]"
        >
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
    </div>
  );
}

function isPaymentConfirmed(order) {
  const payment = String(order?.paymentStatus || "").toLowerCase();
  return ["paid", "confirmed", "verified"].includes(payment);
}

function getOrderStageIndex(order) {
  const status = String(order?.status || "").toLowerCase();
  if (status === "cancelled") return -1;
  if (status === "delivered") return 3;
  if (status === "dispatched") return 2;
  if (status === "confirmed" || status === "processing" || isPaymentConfirmed(order)) {
    return 1;
  }
  return 0;
}

const ORDER_STAGES = ["Placed", "Confirmed", "Dispatched", "Delivered"];

function OrderDetailsModal({
  order,
  open,
  onClose,
  onDownloadReceipt,
  onViewReceipt,
  onReorder,
  downloadingPdfId,
  openingReceiptId,
}) {
  if (!order) return null;

  const ref = order.orderRef || order._id || order.id;
  const items = Array.isArray(order.items) ? order.items : [];
  const confirmed = isPaymentConfirmed(order);
  const stageIdx = getOrderStageIndex(order);
  const isCancelled = stageIdx === -1;

  const destination = order.shippingAddress?.preferredPark
    ? `Park: ${order.shippingAddress.preferredPark}, ${order.shippingAddress.city}, ${order.shippingAddress.state}`
    : [
        order.shippingAddress?.street,
        order.shippingAddress?.city,
        order.shippingAddress?.state,
      ]
        .filter(Boolean)
        .join(", ");

  const deliveryFeeLabel =
    order.deliveryMethod === "pickup"
      ? "Free pickup"
      : order.deliveryMethod === "park"
        ? "Agreed with park driver"
        : "Set by delivery app";

  const whatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
    `Hello ${STORE_INFO.name}, I need help with my order ${ref} (${formatNaira(order.total || 0)}).`
  )}`;

  const totalPcs = items.reduce(
    (sum, item) =>
      sum + Number(item.totalPieces || (item.quantity || 1) * (item.bundleSize || 10)),
    0
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#071129]/60 backdrop-blur-[3px]" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(94vw,680px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-[#DCE2EE] bg-white shadow-[0_32px_90px_-20px_rgba(7,17,41,0.5)] focus:outline-none">
          {/* Navy Header */}
          <div className="relative shrink-0 bg-[#0D1A3D] px-6 py-5 text-white sm:px-7 sm:py-6">
            <div className="flex items-start justify-between gap-4 pr-10">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#EAD08B]">
                  Order Details
                </p>
                <DialogPrimitive.Title className="mt-1 font-mono text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                  {ref}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs text-white/70 tabular-nums">
                  Placed {formatDate(order.createdAt || order.date)} ·{" "}
                  {DELIVERY_SHORT[order.deliveryMethod] || order.deliveryMethod || "Standard"} ·{" "}
                  {items.length} {items.length === 1 ? "product" : "products"}
                  {totalPcs > 0 ? ` (${totalPcs} pcs)` : ""}
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close
                aria-label="Close order details"
                className="absolute right-5 top-5 inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={order.paymentStatus || "Awaiting Verification"} />
              <StatusBadge status={order.status || "Pending"} />
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 sm:px-7 sm:py-6">
            {/* Progress Tracker */}
            {isCancelled ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                This order was cancelled. Reach out to support if you have any questions.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e3eaf4] bg-[#f8fafd] px-4 py-4 sm:px-5">
                <ol className="grid grid-cols-4 gap-2">
                  {ORDER_STAGES.map((label, idx) => {
                    const done = idx <= stageIdx;
                    const isCurrent = idx === stageIdx;
                    return (
                      <li key={label} className="relative flex flex-col items-center text-center">
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[-50%] top-3.5 h-[2px] w-full ${
                              idx <= stageIdx ? "bg-[#0D1A3D]" : "bg-[#DCE2EE]"
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 flex size-7 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                            done
                              ? isCurrent
                                ? "bg-[#0D1A3D] text-[#EAD08B] ring-4 ring-[#0D1A3D]/10"
                                : "bg-[#0D1A3D] text-white"
                              : "border border-[#CFD8E6] bg-white text-gray-400"
                          }`}
                        >
                          {done ? <Check className="size-3.5" strokeWidth={2.5} /> : idx + 1}
                        </span>
                        <span
                          className={`mt-2 text-[10.5px] font-semibold sm:text-[11px] ${
                            done ? "text-[#0D1A3D]" : "text-gray-400"
                          }`}
                        >
                          {label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {/* Receipt Unlock Notice for Unconfirmed Orders */}
            {!confirmed && !isCancelled && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/85 px-4 py-3 text-xs leading-relaxed text-amber-950">
                <Clock className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p>
                  Your official PDF receipt will unlock here automatically once your payment transfer is confirmed.
                </p>
              </div>
            )}

            {/* Order Items */}
            <div>
              <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
                Items Ordered
              </h3>
              <ul className="divide-y divide-[#eef2f8] overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white">
                {items.map((item, idx) => {
                  const pcs =
                    item.totalPieces || (item.quantity || 1) * (item.bundleSize || 10);
                  return (
                    <li
                      key={`${item.productId || item.sku || idx}`}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        {item.image ? (
                          <div className="relative aspect-[4/5] w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-[#e3eaf4]">
                            <Image
                              src={item.image}
                              alt={item.name || "Product"}
                              fill
                              sizes="44px"
                              className="object-cover object-[50%_18%]"
                            />
                          </div>
                        ) : (
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#f4f7fc] text-[#4a607a] ring-1 ring-[#e3eaf4]">
                            <Package className="size-4.5" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5d7087] tabular-nums">
                            Qty {item.quantity || 1} · {pcs} pcs
                            {item.sku ? ` · ${item.sku}` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-sans text-[13.5px] font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(
                          item.lineTotal ?? (item.unitPrice || 0) * (item.quantity || 1)
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Price Summary */}
            <div className="rounded-2xl border border-[#e3eaf4] bg-[#FAFBFD] px-5 py-4 text-sm tabular-nums">
              <div className="flex items-center justify-between text-xs text-[#5d7087]">
                <span>Subtotal</span>
                <span>{formatNaira(order.subtotal ?? order.total ?? 0)}</span>
              </div>
              {Number(order.discount || 0) > 0 && (
                <div className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                  <span>Discount{order.promoCode ? ` (${order.promoCode})` : ""}</span>
                  <span>-{formatNaira(order.discount)}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between text-xs text-[#5d7087]">
                <span>Delivery</span>
                <span>{deliveryFeeLabel}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#e3eaf4] pt-3 font-semibold text-[#0D1A3D]">
                <span>Total</span>
                <span className="font-display text-lg font-bold tracking-[-0.02em]">
                  {formatNaira(order.total || 0)}
                </span>
              </div>
            </div>

            {/* Delivery & Payment Cards */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e3eaf4] bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
                  Delivery Details
                </p>
                <p className="mt-2 text-xs font-semibold text-[#0D1A3D]">
                  {DELIVERY_SHORT[order.deliveryMethod] || order.deliveryMethod || "Standard"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5d7087]">
                  {destination || (order.deliveryMethod === "pickup" ? STORE_INFO.address : "-")}
                </p>
                {order.customer?.phone && (
                  <p className="mt-1.5 text-[11.5px] text-[#5d7087] tabular-nums">
                    {order.customer.phone}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-[#e3eaf4] bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
                  Payment Details
                </p>
                <p className="mt-2 text-xs font-semibold text-[#0D1A3D]">
                  {order.paymentMethod || "Bank Transfer"}
                </p>
                {order.transferReference && (
                  <p className="mt-1 text-xs text-[#5d7087]">
                    Ref: <span className="font-medium text-[#0D1A3D]">{order.transferReference}</span>
                  </p>
                )}
                {order.receipt?.publicId && (
                  <button
                    type="button"
                    disabled={openingReceiptId === ref}
                    onClick={() => onViewReceipt(order)}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-4 transition-colors hover:text-[#9A7A2E] disabled:opacity-50"
                  >
                    <ExternalLink className="size-3.5" />
                    <span>
                      {openingReceiptId === ref ? "Opening proof…" : "View uploaded proof"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Separated Clean Footer */}
          <div className="flex shrink-0 flex-col-reverse items-stretch justify-between gap-3 border-t border-[#e3eaf4] bg-[#f8fafd] px-6 py-4 sm:flex-row sm:items-center sm:px-7">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#EBFBF1] px-4 text-xs font-semibold text-[#126B36] transition-colors hover:bg-[#DCFCE7] sm:justify-start"
            >
              <WhatsAppIcon className="size-3.5" />
              <span>Order Support</span>
            </a>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outlineWhite"
                size="sm"
                shape="pill"
                onClick={() => {
                  onReorder(order);
                  onClose();
                }}
                className="min-h-10 px-4 text-xs font-semibold normal-case tracking-normal"
              >
                <RotateCcw className="size-3.5" />
                <span>Reorder Items</span>
              </Button>

              {confirmed && (
                <Button
                  type="button"
                  size="sm"
                  shape="pill"
                  disabled={downloadingPdfId === `${ref}:receipt`}
                  onClick={() => onDownloadReceipt(order, "receipt")}
                  className="min-h-10 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                >
                  <Download className="size-3.5" />
                  <span>
                    {downloadingPdfId === `${ref}:receipt`
                      ? "Generating…"
                      : "Download Receipt"}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function OrdersTable({
  orders,
  onViewOrder,
  pageSize = 8,
}) {
  const [page, setPage] = useState(1);
  const total = orders.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = useMemo(
    () => orders.slice((safePage - 1) * pageSize, safePage * pageSize),
    [orders, safePage, pageSize]
  );

  return (
    <div>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
              <th className="whitespace-nowrap py-3.5 pl-5 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Order
              </th>
              <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Date
              </th>
              <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Delivery
              </th>
              <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Payment
              </th>
              <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Status
              </th>
              <th className="whitespace-nowrap px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Total
              </th>
              <th className="whitespace-nowrap py-3.5 pl-3 pr-5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef2f8]">
            {visibleOrders.map((order) => {
              const ref = order.orderRef || order._id || order.id;
              const items = Array.isArray(order.items) ? order.items : [];
              const firstImg = items.find((i) => i.image)?.image;
              const itemCount = items.length;
              const totalPcs = items.reduce(
                (sum, item) =>
                  sum +
                  Number(
                    item.totalPieces ||
                      (item.quantity || 1) * (item.bundleSize || 10)
                  ),
                0
              );

              return (
                <tr
                  key={ref}
                  onClick={() => onViewOrder(order)}
                  className="group cursor-pointer transition-colors duration-150 hover:bg-[#f4f7fc]/85"
                >
                  <td className="py-3.5 pl-5 pr-3.5 align-middle">
                    <div className="flex items-center gap-3">
                      {firstImg ? (
                        <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-[#e3eaf4]">
                          <Image
                            src={firstImg}
                            alt={items[0]?.name || "Order"}
                            fill
                            sizes="36px"
                            className="object-cover object-[50%_18%]"
                          />
                        </div>
                      ) : (
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[#0D1A3D] ring-1 ring-[#e3eaf4]">
                          <Package className="size-4" strokeWidth={1.7} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                          {ref}
                        </p>
                        <p className="truncate text-xs text-[#5d7087]">
                          {itemCount} {itemCount === 1 ? "product" : "products"}
                          {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#334155]">
                    {formatDate(order.createdAt || order.date)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#334155]">
                    {DELIVERY_SHORT[order.deliveryMethod] ||
                      order.deliveryMethod ||
                      "-"}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                    <StatusBadge
                      status={order.paymentStatus || "Awaiting Verification"}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                    <StatusBadge status={order.status || "Pending"} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 text-right align-middle font-sans text-[13.5px] font-semibold text-[#0D1A3D]">
                    {formatNaira(order.total || 0)}
                  </td>
                  <td className="whitespace-nowrap py-3.5 pl-3 pr-5 text-right align-middle">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewOrder(order);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white group-hover:border-[#0D1A3D]/40"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card Deck */}
      <ul className="space-y-3 p-3 md:hidden">
        {visibleOrders.map((order) => {
          const ref = order.orderRef || order._id || order.id;
          const items = Array.isArray(order.items) ? order.items : [];
          const firstImg = items.find((i) => i.image)?.image;
          const itemCount = items.length;

          return (
            <li
              key={ref}
              className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(17,43,87,0.08)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {firstImg ? (
                    <div className="relative size-10 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-[#e3eaf4]">
                      <Image
                        src={firstImg}
                        alt={items[0]?.name || "Order"}
                        fill
                        sizes="40px"
                        className="object-cover object-[50%_18%]"
                      />
                    </div>
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[#0D1A3D]">
                      <Package className="size-4" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-mono text-[13px] font-semibold text-[#0D1A3D]">
                      {ref}
                    </p>
                    <p className="text-xs text-[#5d7087] tabular-nums">
                      {formatDate(order.createdAt || order.date)} · {itemCount}{" "}
                      {itemCount === 1 ? "product" : "products"}
                    </p>
                  </div>
                </div>
                <span className="font-sans text-sm font-bold text-[#0D1A3D] tabular-nums">
                  {formatNaira(order.total || 0)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge
                    status={order.paymentStatus || "Awaiting Verification"}
                  />
                  <StatusBadge status={order.status || "Pending"} />
                </div>
                <button
                  type="button"
                  onClick={() => onViewOrder(order)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>View</span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Pagination Footer */}
      {total > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eaf4] bg-[#f8fafd]/90 px-5 py-3 text-xs">
          <p className="text-[#526379] tabular-nums">
            Showing{" "}
            <strong className="font-semibold text-[#0D1A3D]">
              {(safePage - 1) * pageSize + 1}–
              {Math.min(total, safePage * pageSize)}
            </strong>{" "}
            of <strong className="font-semibold text-[#0D1A3D]">{total}</strong>{" "}
            orders
          </p>
          <div className="flex items-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums transition-colors ${
                  n === safePage
                    ? "bg-[#0D1A3D] text-white"
                    : "text-[#526379] hover:bg-[#EEF1F7] hover:text-[#0D1A3D]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProductGridCard({ product, onAddToCart, onRemove, removeLabel = "Remove" }) {
  const image = product.images?.[0] || "/images/cat-kids-wear.jpg";
  const bundleSize = Number(product.bundleSize) || 10;
  const bundlePrice = product.wholesalePrice || product.retailPrice || 0;
  const perPiece = bundleSize > 0 ? Math.round(bundlePrice / bundleSize) : 0;
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isLowStock = product.stockStatus === "Low Stock";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_2px_12px_-6px_rgba(13,26,61,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cfd9e8] hover:shadow-[0_14px_30px_-14px_rgba(13,26,61,0.16)]">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#f4f7fc]">
        <Link href={`/products/${product.slug}`} className="block size-full">
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 280px"
            className="object-cover object-[50%_18%] transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </Link>

        {perPiece > 0 && (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[10.5px] font-semibold text-[#0D1A3D] shadow-xs backdrop-blur-xs tabular-nums">
            {formatNaira(perPiece)}/pc
          </span>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(product)}
            aria-label={removeLabel}
            title={removeLabel}
            className="absolute right-3 top-3 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/92 text-gray-500 shadow-xs backdrop-blur-xs transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10.5px] font-medium text-gray-500">
            {product.categoryName || "Wholesale"} · {bundleSize} pcs
          </p>
          <span
            className={`inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold ${
              isOutOfStock
                ? "text-rose-600"
                : isLowStock
                  ? "text-amber-700"
                  : "text-emerald-700"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                isOutOfStock
                  ? "bg-rose-500"
                  : isLowStock
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
            />
            {isOutOfStock ? "Sold out" : isLowStock ? "Low" : "In stock"}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1.5 line-clamp-2 min-h-[2.45rem] font-display text-[13.5px] font-semibold leading-snug text-[#0D1A3D] transition-colors hover:text-[#9A7A2E]"
        >
          {product.name}
        </Link>

        <p className="mt-2 font-sans text-[15px] font-bold tracking-[-0.015em] text-[#0D1A3D] tabular-nums">
          {formatNaira(bundlePrice)}
        </p>

        <div className="mt-auto pt-3.5">
          <Button
            type="button"
            size="sm"
            shape="pill"
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className="h-9 w-full bg-[#0D1A3D] text-xs font-semibold normal-case tracking-normal text-white transition-colors hover:bg-[#162857] disabled:bg-gray-200 disabled:text-gray-500"
          >
            <ShoppingBag className="size-3.5" aria-hidden="true" />
            <span>{isOutOfStock ? "Out of stock" : "Add to cart"}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function BuyerDashboardPage() {
  const router = useRouter();
  const liveApi = isApiConfigured();

  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const updateProfile = useSessionStore((state) => state.updateProfile);
  const setAccountPassword = useSessionStore((state) => state.setPassword);
  const logout = useSessionStore((state) => state.logout);
  const localAddresses = useSessionStore((state) => state.addresses);
  const addLocalAddress = useSessionStore((state) => state.addAddress);
  const removeLocalAddress = useSessionStore((state) => state.removeAddress);

  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const recentSlugs = useRecentlyViewedStore((state) => state.productSlugs);
  const clearRecentlyViewed = useRecentlyViewedStore((state) => state.clearRecentlyViewed);

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [wishlistSubTab, setWishlistSubTab] = useState("saved");
  const [profileSubTab, setProfileSubTab] = useState("details");
  const [orders, setOrders] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(liveApi);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [ordersError, setOrdersError] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");
  const [openingReceiptId, setOpeningReceiptId] = useState("");
  const [downloadingPdfId, setDownloadingPdfId] = useState("");

  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    businessName: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [passwordForm, setPasswordForm] = useState({ password: "", confirm: "" });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: "Shop Address",
    recipient: "",
    phone: "",
    street: "",
    city: "",
    state: "Lagos",
    isDefault: false,
  });

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribedDone, setSubscribedDone] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({
    dispatchUpdates: true,
    restockDrops: true,
    offersPromos: false,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("humaiddan-notif-prefs");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setNotifPrefs((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // Ignore corrupt localStorage entries.
    }
  }, []);

  function toggleNotifPref(key) {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem("humaiddan-notif-prefs", JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
    toast.success("Notification preference saved");
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user) return;
    const { firstName, lastName } = splitName(user.name || "");
    setProfileForm({
      firstName,
      lastName,
      phone: user.phone || "",
      businessName: user.businessName || "",
    });
    setNewsletterEmail((prev) => prev || user.email || "");
    setAddressForm((prev) => ({
      ...prev,
      recipient: prev.recipient || user.name || "",
      phone: prev.phone || user.phone || "",
    }));
  }, [user]);

  useEffect(() => {
    if (!mounted) return;
    if (role === "guest") {
      router.replace("/login?next=/dashboard");
    }
  }, [mounted, role, router]);

  useEffect(() => {
    if (!mounted || role === "guest") return;
    if (!liveApi) {
      setLoadingOrders(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) {
          if (active) router.replace("/login?next=/dashboard");
          return;
        }
        const [meRes, ordersRes, prodRes] = await Promise.all([
          commerceApi.getMe(token).catch(() => null),
          commerceApi.getMyOrders(token),
          adminApi.getProducts().catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        if (meRes?.user) setUser(meRes.user);
        const list = ordersRes?.data || [];
        setOrders(list);
        setCatalog(prodRes?.data || []);
      } catch (err) {
        if (active) setOrdersError(err.message || "Could not load your orders.");
      } finally {
        if (active) setLoadingOrders(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mounted, role, liveApi, getValidAccessToken, router, setUser]);

  const savedAddresses = useMemo(() => {
    if (liveApi && Array.isArray(user?.addresses)) return user.addresses;
    return localAddresses || [];
  }, [liveApi, user, localAddresses]);

  const defaultAddress = useMemo(
    () => savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null,
    [savedAddresses]
  );

  const wishlistProducts = useMemo(
    () => catalog.filter((p) => wishlistIds.includes(p.id) || wishlistIds.includes(p._id)),
    [catalog, wishlistIds]
  );

  const recentProducts = useMemo(() => {
    if (!recentSlugs.length || !catalog.length) return [];
    const bySlug = new Map(catalog.map((p) => [p.slug, p]));
    return recentSlugs.map((slug) => bySlug.get(slug)).filter(Boolean);
  }, [recentSlugs, catalog]);

  const cartBundleCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [cartItems]
  );

  const inProgressCount = useMemo(
    () =>
      orders.filter((o) =>
        ["Pending", "Confirmed", "Processing", "Dispatched"].includes(o.status)
      ).length,
    [orders]
  );

  const deliveredCount = useMemo(
    () => orders.filter((o) => o.status === "Delivered").length,
    [orders]
  );

  const awaitingPaymentOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === "Awaiting Verification"),
    [orders]
  );

  const confirmedPaymentsCount = useMemo(
    () => orders.filter(isPaymentConfirmed).length,
    [orders]
  );

  const activityFeed = useMemo(() => {
    return orders.slice(0, 8).map((order) => {
      const ref = order.orderRef || order._id || order.id;
      const status = String(order.status || "").toLowerCase();
      const paid = isPaymentConfirmed(order);

      if (status === "delivered") {
        return {
          id: `${ref}-delivered`,
          order,
          title: `Order ${ref} delivered`,
          detail: "Items received. Tap to view full order summary or reorder.",
          tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
          badge: "Delivered",
          icon: Check,
          date: order.updatedAt || order.createdAt || order.date,
        };
      }
      if (status === "dispatched") {
        return {
          id: `${ref}-dispatched`,
          order,
          title: `Order ${ref} dispatched`,
          detail: "Your parcel is on the way from our Abulegba warehouse.",
          tone: "bg-sky-50 text-sky-700 ring-sky-200/70",
          badge: "In Transit",
          icon: Truck,
          date: order.updatedAt || order.createdAt || order.date,
        };
      }
      if (paid) {
        return {
          id: `${ref}-paid`,
          order,
          title: `Payment confirmed for ${ref}`,
          detail: "Your official PDF receipt is ready to download.",
          tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
          badge: "Receipt Ready",
          icon: Receipt,
          date: order.updatedAt || order.createdAt || order.date,
        };
      }
      if (status === "cancelled") {
        return {
          id: `${ref}-cancelled`,
          order,
          title: `Order ${ref} cancelled`,
          detail: "Reach out on WhatsApp if you need help with this order.",
          tone: "bg-rose-50 text-rose-700 ring-rose-200/70",
          badge: "Cancelled",
          icon: X,
          date: order.updatedAt || order.createdAt || order.date,
        };
      }
      return {
        id: `${ref}-pending`,
        order,
        title: `Transfer verification pending for ${ref}`,
        detail: "Our team is checking your transfer proof and will confirm shortly.",
        tone: "bg-amber-50 text-amber-800 ring-amber-200/70",
        badge: "Action Soon",
        icon: Clock,
        date: order.createdAt || order.date,
      };
    });
  }, [orders]);

  const dispatchStatus = useMemo(() => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      weekday: "short",
      hour: "numeric",
      hour12: false,
    }).formatToParts(now);
    const wkMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const wkText = parts.find((p) => p.type === "weekday")?.value || "Mon";
    const hourVal = Number(parts.find((p) => p.type === "hour")?.value || 9);
    const lagosDay = wkMap[wkText] ?? 1;
    const isWarehouseOpen = lagosDay >= 1 && lagosDay <= 5 && hourVal >= 9 && hourVal < 18;

    let daysAhead = 0;
    for (let i = 0; i <= 7; i++) {
      const d = (lagosDay + i) % 7;
      if (d === 2 || d === 5) {
        if (i === 0 && hourVal >= 15) continue;
        daysAhead = i;
        break;
      }
    }
    const nextDate = new Date(now.getTime() + daysAhead * 86400000);
    const nextLabel = nextDate.toLocaleDateString("en-GB", {
      timeZone: "Africa/Lagos",
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const countdown =
      daysAhead === 0 ? "Today" : daysAhead === 1 ? "Tomorrow" : `In ${daysAhead} days`;

    return { lagosDay, isWarehouseOpen, nextLabel, countdown };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === "paid" && o.paymentStatus !== "Paid") return false;
      if (
        orderFilter === "pending" &&
        o.status !== "Pending" &&
        o.paymentStatus !== "Awaiting Verification"
      )
        return false;
      if (orderFilter === "delivered" && o.status !== "Delivered") return false;
      if (orderFilter === "cancelled" && o.status !== "Cancelled") return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        const ref = String(o.orderRef || o.id || "").toLowerCase();
        const itemsText = Array.isArray(o.items)
          ? o.items.map((i) => String(i.name || "")).join(" ").toLowerCase()
          : "";
        const destText = [
          o.shippingAddress?.city,
          o.shippingAddress?.state,
          o.shippingAddress?.preferredPark,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!ref.includes(q) && !itemsText.includes(q) && !destText.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  const memberCode = getMemberCode(user);
  const roleLabel =
    role === "admin"
      ? "Admin"
      : CUSTOMER_ROLES.find((r) => r.id === role)?.label || "Standard Buyer";
  const firstName = splitName(user?.name || "there").firstName || "there";

  if (!mounted || role === "guest") {
    return (
      <div className="min-h-[60vh] bg-[#F6F7FA] px-4 py-20 text-center text-sm text-gray-500">
        Loading your dashboard…
      </div>
    );
  }

  async function handleDownloadPdf(order) {
    if (!isPaymentConfirmed(order)) {
      toast.error("Your PDF receipt will be available once payment is confirmed.");
      return;
    }
    const orderId = order.orderRef || order._id || order.id;
    const busyKey = `${orderId}:receipt`;
    setDownloadingPdfId(busyKey);
    try {
      await downloadOrderReceiptPdf(order);
      toast.success(`Downloaded receipt for ${orderId}`);
    } catch (err) {
      toast.error(err.message || "Could not generate PDF receipt.");
    } finally {
      setDownloadingPdfId("");
    }
  }

  async function handleViewReceipt(order) {
    const orderId = order.orderRef || order._id || order.id;
    setOpeningReceiptId(orderId);
    try {
      const token = await getValidAccessToken();
      const res = await commerceApi.getMyOrderReceiptUrl(orderId, token);
      if (res?.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Could not generate receipt link.");
      }
    } catch (err) {
      toast.error(err.message || "Could not open receipt.");
    } finally {
      setOpeningReceiptId("");
    }
  }

  function handleAddProductToCart(product) {
    addItem(
      {
        productId: product.id || product._id,
        slug: product.slug,
        name: product.name,
        sku: product.sku || "",
        image: product.images?.[0] || "/images/cat-kids-wear.jpg",
        retailPrice: product.retailPrice || product.wholesalePrice || 0,
        wholesalePrice: product.wholesalePrice || product.retailPrice || 0,
        moq: product.moq || 1,
        bundleSize: product.bundleSize || 10,
        tiers: product.tiers || [],
        quantity: 1,
      },
      { openDrawer: false }
    );
    toast.success(`Added ${product.name} to cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    });
  }

  function handleReorder(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length === 0) {
      toast.error("No items found in this order.");
      return;
    }
    let added = 0;
    for (const item of items) {
      addItem(
        {
          productId: item.productId || item.sku,
          slug: item.slug || "",
          name: item.name,
          sku: item.sku || "",
          image: item.image || "/images/cat-kids-wear.jpg",
          size: item.size || "",
          color: item.color || "",
          retailPrice: item.unitPrice || 0,
          wholesalePrice: item.unitPrice || 0,
          bundleSize: item.bundleSize || 10,
          quantity: item.quantity || 1,
        },
        { openDrawer: false }
      );
      added += 1;
    }
    toast.success(`Added ${added} ${added === 1 ? "item" : "items"} back to your cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    });
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setProfileError("");
    const fullName = `${profileForm.firstName} ${profileForm.lastName}`.trim();
    const payload = {
      name: fullName,
      phone: profileForm.phone.trim(),
      businessName: profileForm.businessName.trim(),
    };
    if (payload.name.length < 2) {
      setProfileError("Please enter your first and last name.");
      return;
    }

    if (!liveApi) {
      updateProfile(payload);
      toast.success("Personal info saved");
      return;
    }

    setSavingProfile(true);
    try {
      const token = await getValidAccessToken();
      const res = await commerceApi.updateMyProfile(payload, token);
      if (res?.user) setUser(res.user);
      toast.success("Personal info saved");
    } catch (err) {
      setProfileError(err.message || "Could not update profile.");
      toast.error(err.message || "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function persistAddresses(nextList, successMsg) {
    if (!liveApi) {
      toast.success(successMsg);
      return true;
    }
    setSavingAddress(true);
    try {
      const token = await getValidAccessToken();
      const cleanList = nextList.map((a) => ({
        label: a.label || "Address",
        recipient: a.recipient,
        phone: a.phone,
        street: a.street,
        city: a.city,
        state: a.state,
        isDefault: Boolean(a.isDefault),
      }));
      const res = await commerceApi.updateMyAddresses(cleanList, token);
      if (res?.user) setUser(res.user);
      toast.success(successMsg);
      return true;
    } catch (err) {
      toast.error(err.message || "Could not save address.");
      return false;
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleAddAddress(event) {
    event.preventDefault();
    if (!addressForm.recipient.trim() || !addressForm.street.trim() || !addressForm.city.trim()) {
      toast.error("Fill in recipient, street address, and city.");
      return;
    }
    if (addressForm.phone.replace(/\D/g, "").length < 7) {
      toast.error("Enter a valid phone number.");
      return;
    }

    if (!liveApi) {
      addLocalAddress({ ...addressForm });
      setShowAddressForm(false);
      setAddressForm((prev) => ({ ...prev, street: "", city: "", isDefault: false }));
      toast.success("Address added");
      return;
    }

    const baseList = addressForm.isDefault
      ? savedAddresses.map((a) => ({ ...a, isDefault: false }))
      : [...savedAddresses];
    const ok = await persistAddresses([...baseList, { ...addressForm }], "Address saved");
    if (ok) {
      setShowAddressForm(false);
      setAddressForm((prev) => ({
        ...prev,
        label: "Shop Address",
        street: "",
        city: "",
        isDefault: false,
      }));
    }
  }

  async function handleSetDefaultAddress(index) {
    const next = savedAddresses.map((a, idx) => ({ ...a, isDefault: idx === index }));
    await persistAddresses(next, "Default delivery address updated");
  }

  async function handleDeleteAddress(addr, index) {
    if (!liveApi) {
      removeLocalAddress(addr.id || addr._id);
      toast.success("Address removed");
      return;
    }
    const next = savedAddresses.filter((_, idx) => idx !== index);
    await persistAddresses(next, "Address removed");
  }

  async function handleSubscribeNewsletter(event) {
    event.preventDefault();
    const email = newsletterEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }
    if (!liveApi) {
      setSubscribedDone(true);
      toast.success("Subscribed to restock alerts");
      return;
    }
    setSubscribing(true);
    try {
      await commerceApi.subscribeNewsletter(email, "dashboard");
      setSubscribedDone(true);
      toast.success("You're subscribed to restock alerts!");
    } catch (err) {
      toast.error(err.message || "Could not subscribe right now.");
    } finally {
      setSubscribing(false);
    }
  }

  async function handleSavePassword(event) {
    event.preventDefault();
    setPasswordError("");

    if (passwordForm.password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (passwordForm.password !== passwordForm.confirm) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (!liveApi) {
      toast.success("Password updated (preview mode)");
      setPasswordForm({ password: "", confirm: "" });
      return;
    }

    setSavingPassword(true);
    try {
      await setAccountPassword(passwordForm.password);
      setPasswordForm({ password: "", confirm: "" });
      toast.success("Password saved! You can sign in with email or Google.");
    } catch (err) {
      setPasswordError(err.message || "Could not update your password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleLogoutAll() {
    if (liveApi) {
      try {
        const token = await getValidAccessToken();
        if (token) await commerceApi.logoutAllSessions(token);
      } catch {
        // Proceed with local sign-out regardless.
      }
    }
    await logout();
    toast.success("Signed out from all devices");
    router.replace("/login");
  }

  async function handleSignOut() {
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  const dataRequestMailto = `mailto:${STORE_INFO.email}?subject=${encodeURIComponent(
    `Data Copy Request - ${memberCode}`
  )}&body=${encodeURIComponent(
    `Hello Humaiddan Stores,\n\nI would like to request a copy of the personal data held for my account.\nMember ID: ${memberCode}\nEmail: ${user?.email || ""}\n\nThank you.`
  )}`;

  const deleteRequestMailto = `mailto:${STORE_INFO.email}?subject=${encodeURIComponent(
    `Account Deletion Request - ${memberCode}`
  )}&body=${encodeURIComponent(
    `Hello Humaiddan Stores,\n\nI would like to request deletion of my account.\nMember ID: ${memberCode}\nEmail: ${user?.email || ""}\n\nThank you.`
  )}`;

  const navGroups = [
    {
      heading: "Workspace",
      items: [
        { id: "dashboard", label: "Overview", icon: LayoutDashboard },
        { id: "orders", label: "Orders", icon: Package, count: orders.length },
        { id: "receipts", label: "Receipts", icon: Receipt, count: orders.filter(isPaymentConfirmed).length },
        { id: "wishlist", label: "Wishlist", icon: Heart, count: wishlistIds.length },
      ],
    },
    {
      heading: "Account",
      items: [
        { id: "addresses", label: "Addresses", icon: MapPin, count: savedAddresses.length },
        { id: "profile", label: "Profile & Security", icon: User },
        { id: "alerts", label: "Notifications", icon: Bell, count: awaitingPaymentOrders.length || undefined },
        { id: "dispatch", label: "Dispatch Schedule", icon: CalendarClock },
        { id: "privacy", label: "Privacy & Data", icon: ShieldCheck },
      ],
    },
  ];

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F5F6F8] py-6 md:py-9">
      {/* Full-Width Streamlined Workspace */}
      <div className="mx-auto grid w-full max-w-[1520px] items-start gap-6 px-4 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
        {/* LEFT BRAND SIDEBAR CARD */}
        <aside className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:sticky lg:top-24">
          {/* Deep Midnight Identity Header */}
          <div className="bg-[#0D1A3D] px-5 py-5 text-white">
            <div className="flex items-center gap-3">
              {user?.avatarUrl ? (
                <div className="relative size-11 shrink-0 overflow-hidden rounded-full ring-2 ring-white/20">
                  <Image
                    src={user.avatarUrl}
                    alt={user.name || "Account avatar"}
                    fill
                    unoptimized
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/12 font-display text-sm font-semibold tracking-wide text-white ring-1 ring-white/20">
                  {getInitials(user?.name)}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-[14.5px] font-semibold tracking-[-0.01em] text-white">
                  {user?.name || `Hi, ${firstName}`}
                </p>
                <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#EAD08B]">
                  {roleLabel}
                </p>
              </div>
            </div>
            <p className="mt-3 inline-flex rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.07em] text-white/75">
              MEMBER {memberCode}
            </p>
          </div>

          {/* Navigation Groups - Soft Harmonized Active State (No Harsh Black) */}
          <nav aria-label="Account navigation" className="p-2.5">
            {navGroups.map((group, gIdx) => (
              <div
                key={group.heading}
                className={gIdx > 0 ? "mt-2.5 border-t border-gray-100 pt-2.5" : ""}
              >
                <p className="hidden px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400 lg:block">
                  {group.heading}
                </p>
                <ul className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col lg:gap-0.5">
                  {group.items.map(({ id, label, icon: Icon, count }) => {
                    const isActive = activeTab === id;
                    return (
                      <li key={id} className="shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveTab(id)}
                          className={`relative flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors ${
                            isActive
                              ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                              : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-2 left-0 top-2 hidden w-[3px] rounded-r-full bg-[#C9A24B] lg:block"
                            />
                          )}
                          <span className="flex items-center gap-2.5 whitespace-nowrap">
                            <Icon
                              className={`size-4 shrink-0 ${
                                isActive ? "text-[#0D1A3D]" : "text-gray-400"
                              }`}
                              strokeWidth={isActive ? 2 : 1.7}
                              aria-hidden="true"
                            />
                            <span>{label}</span>
                          </span>
                          {count > 0 && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                isActive
                                  ? "bg-[#0D1A3D]/10 text-[#0D1A3D]"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {role === "admin" && (
              <div className="mt-2.5 border-t border-gray-100 pt-2">
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#0D1A3D] transition-colors hover:bg-[#EEF1F7]"
                >
                  <ShieldCheck className="size-4 shrink-0 text-[#9A7A2E]" strokeWidth={1.75} />
                  <span>Admin Panel</span>
                </Link>
              </div>
            )}
          </nav>

          {/* Footer Actions */}
          <div className="hidden space-y-1 border-t border-gray-100 p-2.5 lg:block">
            <Link
              href="/shop"
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-[#0D1A3D]"
            >
              <span>Explore Collections</span>
              <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
            >
              <LogOut className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        {/* RIGHT EXPANSIVE FULL-WIDTH WORKSPACE */}
        <main className="min-w-0">
          {/* ---------------------------- OVERVIEW ---------------------------- */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Refined Editorial Page Header - Retains Both Buttons */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-[1.7rem] font-semibold leading-tight tracking-[-0.03em] text-[#0D1A3D] sm:text-[2rem]">
                      Welcome back, {firstName}
                    </h1>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-[#E5E7EB]">
                      {roleLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-gray-500">
                    Track orders, download confirmed PDF receipts, and manage your account.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    asChild
                    variant="outlineWhite"
                    size="sm"
                    shape="rounded"
                  >
                    <Link href="/cart">
                      <ShoppingBag className="size-4" />
                      <span>Cart{cartBundleCount > 0 ? ` (${cartBundleCount})` : ""}</span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    shape="rounded"
                    className="bg-[#0D1A3D] text-white hover:bg-[#162857]"
                  >
                    <Link href="/shop">
                      <span>Explore Collections</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Warning Action Banner - Ready for Checkout */}
              {cartBundleCount > 0 && (
                <div
                  role="status"
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] px-5 py-4 pl-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:flex-row sm:items-center"
                >
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3.5 left-0 top-3.5 w-[3px] rounded-r-full bg-[#C9A24B]"
                  />
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
                      <ShoppingBag className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                        {cartBundleCount} {cartBundleCount === 1 ? "item" : "items"} ready for checkout
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5D42]">
                        Complete your order now while stock is available.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/checkout"
                    className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(13,26,61,0.12)] transition-colors hover:bg-[#162857]"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {cartBundleCount === 0 && awaitingPaymentOrders.length > 0 && (
                <div
                  role="status"
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] px-5 py-4 pl-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:flex-row sm:items-center"
                >
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3.5 left-0 top-3.5 w-[3px] rounded-r-full bg-[#C9A24B]"
                  />
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
                      <Clock className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                        {awaitingPaymentOrders.length}{" "}
                        {awaitingPaymentOrders.length === 1 ? "order is" : "orders are"}{" "}
                        awaiting transfer verification
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5D42]">
                        We&apos;ll confirm your payment shortly and unlock your downloadable PDF receipt.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter("pending");
                      setActiveTab("orders");
                    }}
                    className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DFCFA8] bg-white px-4 text-xs font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                  >
                    <span>View pending orders</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Clean Subtle-Tinted KPI Strip - Streamlined Editorial Type */}
              <div className="grid grid-cols-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                {[
                  {
                    label: "Orders",
                    value: loadingOrders ? "-" : orders.length,
                    sub: `${inProgressCount} in progress`,
                    icon: Package,
                    iconBox: "bg-[#EEF1F7] text-[#0D1A3D]",
                    onClick: () => setActiveTab("orders"),
                  },
                  {
                    label: "Delivered",
                    value: loadingOrders ? "-" : deliveredCount,
                    sub: "Items received",
                    icon: Truck,
                    iconBox: "bg-emerald-50 text-emerald-700",
                    onClick: () => {
                      setOrderFilter("delivered");
                      setActiveTab("orders");
                    },
                  },
                  {
                    label: "Confirmed Payments",
                    value: loadingOrders ? "-" : confirmedPaymentsCount,
                    sub: confirmedPaymentsCount === 1 ? "Receipt ready" : "Receipts ready",
                    icon: ShieldCheck,
                    iconBox: "bg-amber-50 text-amber-700",
                    onClick: () => setActiveTab("receipts"),
                  },
                  {
                    label: "Saved Wishlist",
                    value: wishlistIds.length,
                    sub: `${savedAddresses.length} saved ${savedAddresses.length === 1 ? "address" : "addresses"}`,
                    icon: Heart,
                    iconBox: "bg-rose-50 text-rose-600",
                    onClick: () => setActiveTab("wishlist"),
                  },
                ].map(({ label, value, sub, icon: Icon, iconBox, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className="group flex cursor-pointer flex-col justify-between p-5 text-left transition-colors hover:bg-gray-50/70 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium tracking-[0.02em] text-gray-500">
                        {label}
                      </span>
                      <span className={`flex size-8 items-center justify-center rounded-lg ${iconBox}`}>
                        <Icon className="size-4" strokeWidth={1.7} />
                      </span>
                    </div>
                    <p className="mt-3 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
                      {value}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">{sub}</p>
                  </button>
                ))}
              </div>

              {/* Full-Width Recent Orders Table - Zero Clipping on Desktop */}
              <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
                  <div>
                    <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                      Recent Orders
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-gray-500">
                      Click any order to view full details, track progress, or download your receipt once confirmed.
                    </p>
                  </div>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("orders")}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
                    >
                      <span>View all</span>
                      <ArrowRight className="size-3.5" />
                    </button>
                  )}
                </div>

                {ordersError && (
                  <div className="p-5">
                    <FormAlert variant="error" message={ordersError} />
                  </div>
                )}

                {loadingOrders ? (
                  <p className="px-5 py-12 text-center text-sm text-gray-500">
                    Loading your orders…
                  </p>
                ) : orders.length === 0 ? (
                  <EmptyBlock
                    icon={Package}
                    title="No orders yet"
                    description="Once you place an order, track transfer verification, dispatch updates, and download PDF receipts right here."
                    actionLabel="Browse Products"
                    actionHref="/shop"
                  />
                ) : (
                  <OrdersTable
                    orders={orders.slice(0, 5)}
                    onViewOrder={(order) => setSelectedOrder(order)}
                  />
                )}
              </section>

              {/* Balanced Bottom Row: Your Account (8 cols) + Distributor Tier (4 cols) */}
              <div className="grid items-stretch gap-5 lg:grid-cols-12">
                <section className="flex flex-col justify-between gap-5 rounded-2xl border border-[#E6E3DC] bg-[#F9F8F5] p-5 shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:p-6 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                        Your Account
                      </h2>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Contact details and primary delivery address
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("profile")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DCDAD3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                    >
                      <User className="size-3.5" aria-hidden="true" />
                      <span>Edit profile</span>
                    </button>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {/* Contact Sub-Card */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#ECEAE4] bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                          Contact
                        </span>
                        <span className="font-mono text-[10px] font-medium text-gray-400">
                          {memberCode}
                        </span>
                      </div>

                      <div className="mt-3.5 flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] font-display text-xs font-semibold text-[#0D1A3D]">
                          {getInitials(user?.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[14px] font-semibold text-[#0D1A3D]">
                            {user?.name || "-"}
                          </p>
                          <p className="truncate text-xs text-gray-600">
                            {user?.email || "-"}
                          </p>
                          {user?.phone && (
                            <p className="mt-0.5 text-[11.5px] text-gray-500 tabular-nums">
                              {user.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Primary Address Sub-Card */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#ECEAE4] bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-gray-400">
                            Primary Address
                          </span>
                          {defaultAddress && (
                            <span className="rounded-full bg-[#F5F6F8] px-2 py-0.5 text-[9.5px] font-semibold text-[#0D1A3D] ring-1 ring-[#E2E6EE]">
                              Default
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("addresses")}
                          className="cursor-pointer text-[11.5px] font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
                        >
                          {defaultAddress ? "Change" : "Add"}
                        </button>
                      </div>

                      {defaultAddress ? (
                        <div className="mt-3.5 text-xs leading-relaxed text-gray-700">
                          <p className="font-semibold text-[#0D1A3D]">
                            {defaultAddress.label || defaultAddress.recipient || "Primary Address"}
                          </p>
                          <p className="mt-0.5 text-gray-600">{defaultAddress.street}</p>
                          <p className="text-gray-500">
                            {[defaultAddress.city, defaultAddress.state]
                              .filter(Boolean)
                              .join(", ")}
                            {defaultAddress.phone ? ` · ${defaultAddress.phone}` : ""}
                          </p>
                        </div>
                      ) : (
                        <div className="mt-3.5 flex items-start justify-between gap-3">
                          <p className="text-xs leading-relaxed text-gray-500">
                            No primary delivery address saved yet.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddressForm(true);
                              setActiveTab("addresses");
                            }}
                            className="shrink-0 cursor-pointer rounded-full border border-[#DCDAD3] bg-white px-3 py-1 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                          >
                            + Add
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E3DC] pt-3.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveTab("dispatch")}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-gray-500 transition-colors hover:text-[#0D1A3D]"
                    >
                      <CalendarClock className="size-3.5 text-gray-400" aria-hidden="true" />
                      <span>Park delivery: Tue &amp; Fri only</span>
                    </button>
                    <a
                      href={STORE_INFO.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#EBFBF1] px-3 py-1 text-[11.5px] font-semibold text-[#126B36] transition-colors hover:bg-[#DCFCE7]"
                    >
                      <WhatsAppIcon className="size-3.5" />
                      <span>Support</span>
                    </a>
                  </div>
                </section>

                <section className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0D1A3D] p-5 text-white shadow-[0_14px_34px_-16px_rgba(13,26,61,0.5)] sm:p-6 lg:col-span-4">
                  {/* Subtle Gold Architectural Dot Pattern & Soft Glow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.09]"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 1px 1px, #EAD08B 1px, transparent 0)",
                      backgroundSize: "18px 18px",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-[#C9A24B]/20 blur-2xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-16 -right-16 size-48 rounded-full border border-[#EAD08B]/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-8 -right-8 size-32 rounded-full border border-[#EAD08B]/12"
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A24B]/18 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#EAD08B] ring-1 ring-[#EAD08B]/25">
                        {["wholesale", "premium_wholesale"].includes(role)
                          ? "Wholesale Partner"
                          : role === "wholesale_applicant"
                            ? "Upgrade Pending"
                            : "Distributor Tier"}
                      </span>
                      <span className="flex size-8 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B] ring-1 ring-white/15">
                        <Building2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-[17px] font-semibold leading-snug tracking-[-0.015em] text-white">
                      {["wholesale", "premium_wholesale"].includes(role)
                        ? "Your distributor desk is ready"
                        : role === "wholesale_applicant"
                          ? "Review in progress"
                          : "Unlock distributor pricing"}
                    </h3>

                    <ul className="mt-3.5 space-y-2 border-t border-white/12 pt-3.5 text-xs text-white/80">
                      {(["wholesale", "premium_wholesale"].includes(role)
                        ? [
                            "Distributor rates active catalog-wide",
                            "Quick bulk reorder sheet & CSV export",
                            "Partner invoices & promo codes",
                          ]
                        : role === "wholesale_applicant"
                          ? [
                              "Upgrade request safely received",
                              "Typical review: 1 to 2 business days",
                              "Updates sent via email & WhatsApp",
                            ]
                          : [
                              "Extra discounts below wholesale",
                              "Priority access to new stock drops",
                              "Dedicated Tue & Fri park dispatch",
                            ]
                      ).map((perk) => (
                        <li key={perk} className="flex items-center gap-2">
                          <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[#EAD08B]/20 text-[#EAD08B]">
                            <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                          </span>
                          <span className="leading-snug">{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={
                      ["wholesale", "premium_wholesale", "wholesale_applicant"].includes(role)
                        ? "/wholesale/dashboard"
                        : "/distributor/apply"
                    }
                    className="relative z-10 mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#EAD08B] px-4 text-xs font-semibold text-[#0D1A3D] shadow-sm transition-colors hover:bg-white"
                  >
                    <span>
                      {["wholesale", "premium_wholesale", "wholesale_applicant"].includes(role)
                        ? "Open Dashboard"
                        : "Upgrade to Distributor"}
                    </span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </section>
              </div>
            </div>
          )}

          {/* ----------------------------- ORDERS ----------------------------- */}
          {activeTab === "orders" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Orders
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Track deliveries, inspect purchased items, and download PDF receipts once confirmed.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, product, or city…"
                    className="h-10 rounded-xl border-[#e3eaf4] bg-white pl-9 text-xs shadow-2xs"
                  />
                </div>
              </div>

              {/* Filter Pills with Counts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "All", count: orders.length },
                    {
                      id: "pending",
                      label: "Pending",
                      count: orders.filter(
                        (o) =>
                          o.status === "Pending" ||
                          o.paymentStatus === "Awaiting Verification"
                      ).length,
                    },
                    { id: "paid", label: "Paid", count: confirmedPaymentsCount },
                    { id: "delivered", label: "Delivered", count: deliveredCount },
                    {
                      id: "cancelled",
                      label: "Cancelled",
                      count: orders.filter((o) => o.status === "Cancelled").length,
                    },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setOrderFilter(pill.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        orderFilter === pill.id
                          ? "bg-[#0D1A3D] text-white"
                          : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc] hover:text-[#0D1A3D]"
                      }`}
                    >
                      <span>{pill.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                          orderFilter === pill.id
                            ? "bg-white/20 text-white"
                            : "bg-[#f4f7fc] text-[#4a607a]"
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  ))}
                </div>

                {(orderFilter !== "all" || orderSearch.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter("all");
                      setOrderSearch("");
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#526379] underline underline-offset-4 hover:text-[#0D1A3D]"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              {ordersError && <FormAlert variant="error" message={ordersError} />}

              <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                {loadingOrders ? (
                  <p className="py-12 text-center text-sm text-[#5d7087]">
                    Loading your orders…
                  </p>
                ) : filteredOrders.length === 0 ? (
                  <EmptyBlock
                    icon={Package}
                    title={orders.length === 0 ? "No orders yet" : "No matching orders"}
                    description={
                      orders.length === 0
                        ? "Place your first order to see it here."
                        : "Try clearing your search or choosing another status filter."
                    }
                    actionLabel={orders.length === 0 ? "Browse Products" : undefined}
                    actionHref={orders.length === 0 ? "/shop" : undefined}
                  />
                ) : (
                  <OrdersTable
                    orders={filteredOrders}
                    onViewOrder={(order) => setSelectedOrder(order)}
                  />
                )}
              </div>
            </div>
          )}

          {/* --------------------------- RECEIPTS ----------------------------- */}
          {activeTab === "receipts" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                  Receipts
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Download official PDF receipts once your payment transfer has been confirmed.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                {loadingOrders ? (
                  <p className="py-12 text-center text-sm text-[#5d7087]">
                    Loading receipts…
                  </p>
                ) : orders.length === 0 ? (
                  <EmptyBlock
                    icon={FileText}
                    title="No receipts yet"
                    description="Your PDF receipts appear here automatically once your orders are confirmed."
                    actionLabel="Browse Products"
                    actionHref="/shop"
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
                          <th className="py-3.5 pl-5 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Reference</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Date</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Payment Status</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Proof</th>
                          <th className="px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Amount</th>
                          <th className="py-3.5 pl-3.5 pr-5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef2f8]">
                        {orders.map((order) => {
                          const ref = order.orderRef || order._id || order.id;
                          const confirmed = isPaymentConfirmed(order);
                          return (
                            <tr key={ref} className="transition-colors hover:bg-[#f4f7fc]/85">
                              <td className="py-3.5 pl-5 pr-3.5 font-mono text-[13px] font-semibold text-[#0D1A3D]">
                                {ref}
                              </td>
                              <td className="px-4 py-3.5 text-xs text-gray-600 tabular-nums">
                                {formatDate(order.createdAt)}
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusBadge
                                  status={order.paymentStatus || "Awaiting Verification"}
                                />
                              </td>
                              <td className="px-4 py-3.5 text-xs">
                                {order.receipt?.publicId ? (
                                  <button
                                    type="button"
                                    disabled={openingReceiptId === ref}
                                    onClick={() => handleViewReceipt(order)}
                                    className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-4 hover:text-[#9A7A2E]"
                                  >
                                    <ExternalLink className="size-3.5" />
                                    <span>
                                      {openingReceiptId === ref ? "Opening…" : "View proof"}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-right font-sans text-[13.5px] font-semibold text-gray-900 tabular-nums">
                                {formatNaira(order.total || 0)}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                {confirmed ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    shape="pill"
                                    disabled={downloadingPdfId === `${ref}:receipt`}
                                    onClick={() => handleDownloadPdf(order)}
                                    className="h-8 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                                  >
                                    <Download className="size-3.5" />
                                    <span>
                                      {downloadingPdfId === `${ref}:receipt`
                                        ? "Generating…"
                                        : "Download PDF"}
                                    </span>
                                  </Button>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-[11px] font-medium text-gray-500">
                                    <Clock className="size-3" aria-hidden="true" />
                                    <span>After confirmation</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------- WISHLIST ---------------------------- */}
          {activeTab === "wishlist" && (
            <div className="space-y-6">
              {/* Header + Right Contextual Action */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    {wishlistSubTab === "saved" ? "Wishlist" : "Recently Viewed"}
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    {wishlistSubTab === "saved"
                      ? "Products you saved for your next restock."
                      : "Pick up right where you left off across products you browsed."}
                  </p>
                </div>

                {wishlistSubTab === "saved" ? (
                  <Button asChild variant="outlineWhite" size="sm" shape="pill" className="px-4 text-xs font-semibold normal-case tracking-normal">
                    <Link href="/wishlist">
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span>Open Full Page</span>
                    </Link>
                  </Button>
                ) : (
                  recentProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentlyViewed();
                        toast.info("Cleared recently viewed history");
                      }}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/80 px-4 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      <span>Clear History</span>
                    </button>
                  )
                )}
              </div>

              {/* Clean Segmented Sub-Tab Bar */}
              <div
                role="tablist"
                aria-label="Saved and recently viewed products"
                className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#e3eaf4] bg-white p-1.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={wishlistSubTab === "saved"}
                  onClick={() => setWishlistSubTab("saved")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all ${
                    wishlistSubTab === "saved"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Heart className="size-3.5" aria-hidden="true" />
                  <span>Saved Wishlist</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      wishlistSubTab === "saved"
                        ? "bg-white/15 text-[#EAD08B]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {wishlistProducts.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={wishlistSubTab === "recent"}
                  onClick={() => setWishlistSubTab("recent")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all ${
                    wishlistSubTab === "recent"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <History className="size-3.5" aria-hidden="true" />
                  <span>Recently Viewed</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      wishlistSubTab === "recent"
                        ? "bg-white/15 text-[#EAD08B]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {recentProducts.length}
                  </span>
                </button>
              </div>

              {/* Tab Content */}
              {wishlistSubTab === "saved" ? (
                wishlistProducts.length === 0 ? (
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <EmptyBlock
                      icon={Heart}
                      title="Your wishlist is empty"
                      description="Tap the heart icon on any product to save it here for quick restocking."
                      actionLabel="Browse Products"
                      actionHref="/shop"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {wishlistProducts.map((product) => (
                      <ProductGridCard
                        key={product.id || product.slug}
                        product={product}
                        onAddToCart={handleAddProductToCart}
                        onRemove={() => {
                          toggleWishlist(product.id || product._id);
                          toast.info(`Removed ${product.name} from wishlist`);
                        }}
                        removeLabel={`Remove ${product.name} from wishlist`}
                      />
                    ))}
                  </div>
                )
              ) : recentProducts.length === 0 ? (
                <div className="rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                  <EmptyBlock
                    icon={History}
                    title="No recently viewed items"
                    description="Products you explore will appear here so you can jump straight back to them."
                    actionLabel="Browse Products"
                    actionHref="/shop"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {recentProducts.map((product) => (
                    <ProductGridCard
                      key={product.id || product.slug}
                      product={product}
                      onAddToCart={handleAddProductToCart}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------------------- ADDRESSES --------------------------- */}
          {activeTab === "addresses" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                    Addresses
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Your default delivery address automatically pre-fills checkout.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  shape="rounded"
                  onClick={() => setShowAddressForm((prev) => !prev)}
                >
                  <Plus className="size-4" />
                  <span>{showAddressForm ? "Close form" : "Add Address"}</span>
                </Button>
              </div>

              {showAddressForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="space-y-4 rounded-xl border border-gray-200 bg-white p-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <FormField id="addr-label" label="Address label">
                      <Input
                        id="addr-label"
                        value={addressForm.label}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, label: e.target.value }))
                        }
                        placeholder="e.g. Boutique, Warehouse, Home"
                      />
                    </FormField>
                    <FormField id="addr-recipient" label="Recipient name" required>
                      <Input
                        id="addr-recipient"
                        value={addressForm.recipient}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, recipient: e.target.value }))
                        }
                        placeholder="Full name"
                      />
                    </FormField>
                    <FormField id="addr-phone" label="Phone number" required>
                      <PhoneInput
                        id="addr-phone"
                        value={addressForm.phone}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="e.g. +234 802 123 4567"
                      />
                    </FormField>
                    <FormField id="addr-state" label="State" required>
                      <Select
                        id="addr-state"
                        value={addressForm.state}
                        onValueChange={(val) =>
                          setAddressForm((prev) => ({ ...prev, state: val }))
                        }
                        options={NIGERIAN_STATES}
                      />
                    </FormField>
                    <FormField id="addr-city" label="City / Area" required>
                      <Input
                        id="addr-city"
                        value={addressForm.city}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, city: e.target.value }))
                        }
                        placeholder="e.g. Ikeja, Abuja, Ibadan"
                      />
                    </FormField>
                    <FormField id="addr-street" label="Street address & landmark" required>
                      <Input
                        id="addr-street"
                        value={addressForm.street}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, street: e.target.value }))
                        }
                        placeholder="House number, street, landmark"
                      />
                    </FormField>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(e) =>
                        setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))
                      }
                      className="size-4 rounded border-gray-300 text-primary-600"
                    />
                    <span>Set as default checkout address</span>
                  </label>

                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      shape="pill"
                      disabled={savingAddress}
                      className="h-9 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                    >
                      {savingAddress ? "Saving…" : "Save Address"}
                    </Button>
                    <Button
                      type="button"
                      variant="outlineWhite"
                      size="sm"
                      shape="pill"
                      onClick={() => setShowAddressForm(false)}
                      className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {savedAddresses.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white">
                  <EmptyBlock
                    icon={MapPin}
                    title="No saved addresses yet"
                    description="Add your shop, warehouse, or home address to check out faster."
                  />
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {savedAddresses.map((addr, index) => (
                    <div
                      key={addr._id || addr.id || `${addr.street}-${index}`}
                      className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-gray-900">
                            {addr.label || "Address"}
                          </span>
                          {addr.isDefault && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-2.5 text-sm font-medium text-gray-900">
                          {addr.recipient}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
                          {addr.street}, {addr.city}, {addr.state}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 tabular-nums">
                          {addr.phone}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                        {!addr.isDefault && liveApi ? (
                          <button
                            type="button"
                            disabled={savingAddress}
                            onClick={() => handleSetDefaultAddress(index)}
                            className="cursor-pointer text-xs font-semibold text-primary-600 hover:underline underline-offset-4"
                          >
                            Set as default
                          </button>
                        ) : (
                          <span className="text-[11px] text-gray-400">
                            {addr.isDefault ? "Used at checkout" : ""}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={savingAddress}
                          onClick={() => handleDeleteAddress(addr, index)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-gray-400 transition-colors hover:text-rose-600"
                        >
                          <Trash2 className="size-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ----------------------- PROFILE & SECURITY ----------------------- */}
          {activeTab === "profile" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                  {profileSubTab === "details" ? "Profile Details" : "Password & Security"}
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  {profileSubTab === "details"
                    ? "Keep your contact and business information up to date for faster checkout."
                    : "Set or update your password and manage active sign-in sessions."}
                </p>
              </div>

              {/* Clean Segmented Sub-Tab Bar */}
              <div
                role="tablist"
                aria-label="Profile and security sections"
                className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#e3eaf4] bg-white p-1.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileSubTab === "details"}
                  onClick={() => setProfileSubTab("details")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all ${
                    profileSubTab === "details"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <User className="size-3.5" aria-hidden="true" />
                  <span>Personal Details</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={profileSubTab === "security"}
                  onClick={() => setProfileSubTab("security")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all ${
                    profileSubTab === "security"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <KeyRound className="size-3.5" aria-hidden="true" />
                  <span>Password &amp; Security</span>
                </button>
              </div>

              {profileSubTab === "details" ? (
                <div className="grid items-start gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-6 rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)] sm:p-7 lg:col-span-8"
                  >
                    <div className="border-b border-gray-100 pb-4">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Personal Information
                      </h2>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Used to pre-fill checkout and label your receipts.
                      </p>
                    </div>

                    {profileError && (
                      <FormAlert
                        variant="error"
                        message={profileError}
                        onClose={() => setProfileError("")}
                      />
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField id="pf-first" label="First Name" required>
                        <Input
                          id="pf-first"
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, firstName: e.target.value }))
                          }
                          required
                        />
                      </FormField>
                      <FormField id="pf-last" label="Last Name">
                        <Input
                          id="pf-last"
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, lastName: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="pf-phone" label="Phone Number">
                        <PhoneInput
                          id="pf-phone"
                          value={profileForm.phone}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          placeholder="e.g. +234 906 465 7602"
                        />
                      </FormField>
                      <FormField id="pf-biz" label="Business Name" hint="Optional">
                        <Input
                          id="pf-biz"
                          leftIcon={Building2}
                          value={profileForm.businessName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({
                              ...prev,
                              businessName: e.target.value,
                            }))
                          }
                          placeholder="e.g. Zainab Style Hub"
                        />
                      </FormField>
                    </div>

                    <div className="flex items-center justify-end border-t border-gray-100 pt-5">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingProfile ? "Saving…" : "Save Changes"}
                      </button>
                    </div>
                  </form>

                  <aside className="space-y-4 lg:col-span-4">
                    <section className="rounded-2xl border border-[#DCE4DF] bg-[#F4F7F5] p-5">
                      <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                        Account Identity
                      </h2>
                      <dl className="mt-4 divide-y divide-[#DCE4DF] text-xs">
                        <div className="pb-3">
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#4A6356]">
                            Member ID
                          </dt>
                          <dd className="mt-1 font-mono text-[13px] font-semibold text-[#0D1A3D]">
                            {memberCode}
                          </dd>
                        </div>
                        <div className="py-3">
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#4A6356]">
                            Registered Email
                          </dt>
                          <dd className="mt-1 break-all text-[12.5px] font-medium text-gray-800">
                            {user?.email || "-"}
                          </dd>
                        </div>
                        <div className="pt-3">
                          <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#4A6356]">
                            Account Tier
                          </dt>
                          <dd className="mt-1 text-[12.5px] font-semibold text-[#0D1A3D]">
                            {roleLabel}
                          </dd>
                        </div>
                      </dl>
                    </section>

                    <button
                      type="button"
                      onClick={() => setProfileSubTab("security")}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#e3eaf4] bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-colors hover:border-[#0D1A3D]/30 hover:bg-[#FAFBFD]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                          <KeyRound className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-[#0D1A3D]">
                            Password &amp; Security
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Update password or manage sessions
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
                    </button>
                  </aside>
                </div>
              ) : (
                <div className="grid items-start gap-6 lg:grid-cols-12">
                  {/* Inline Set / Update Password Form */}
                  <form
                    onSubmit={handleSavePassword}
                    className="space-y-5 rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)] sm:p-7 lg:col-span-7"
                  >
                    <div className="border-b border-gray-100 pb-4">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Set or Update Password
                      </h2>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Use at least 8 characters. Once set, you can sign in with email or Google.
                      </p>
                    </div>

                    {passwordError && (
                      <FormAlert
                        variant="error"
                        message={passwordError}
                        onClose={() => setPasswordError("")}
                      />
                    )}

                    <div className="space-y-4">
                      <FormField
                        id="dash-new-pass"
                        label="New Password"
                        hint="Minimum 8 characters"
                        required
                      >
                        <PasswordInput
                          id="dash-new-pass"
                          autoComplete="new-password"
                          minLength={8}
                          required
                          value={passwordForm.password}
                          onChange={(e) => {
                            setPasswordForm((prev) => ({ ...prev, password: e.target.value }));
                            if (passwordError) setPasswordError("");
                          }}
                          placeholder="Create a strong password"
                        />
                      </FormField>

                      <FormField
                        id="dash-confirm-pass"
                        label="Confirm Password"
                        required
                        error={
                          passwordForm.confirm && passwordForm.password !== passwordForm.confirm
                            ? "Passwords do not match."
                            : undefined
                        }
                      >
                        <PasswordInput
                          id="dash-confirm-pass"
                          autoComplete="new-password"
                          minLength={8}
                          required
                          value={passwordForm.confirm}
                          onChange={(e) => {
                            setPasswordForm((prev) => ({ ...prev, confirm: e.target.value }));
                            if (passwordError) setPasswordError("");
                          }}
                          error={Boolean(
                            passwordForm.confirm && passwordForm.password !== passwordForm.confirm
                          )}
                          placeholder="Re-enter your new password"
                        />
                      </FormField>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-gray-500 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-[#0D1A3D]"
                      >
                        Forgot your password?
                      </Link>
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <KeyRound className="size-3.5" aria-hidden="true" />
                        <span>{savingPassword ? "Saving…" : "Update Password"}</span>
                      </button>
                    </div>
                  </form>

                  {/* Sessions & Safety Cards */}
                  <div className="space-y-4 lg:col-span-5">
                    <section className="rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)]">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Active Sessions
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Signed in as <strong className="font-medium text-gray-800">{user?.email || "your account"}</strong>. Sign out if you used a shared device.
                      </p>

                      <div className="mt-5 flex flex-col gap-2.5">
                        <button
                          type="button"
                          onClick={handleLogoutAll}
                          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                        >
                          <ShieldCheck className="size-4" aria-hidden="true" />
                          <span>Sign out of all devices</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50/80 px-4 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100"
                        >
                          <LogOut className="size-4" aria-hidden="true" />
                          <span>Log out of this device</span>
                        </button>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-[#EFE0B5] bg-[#FFFDF5] p-5">
                      <div className="flex items-start gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#FCF0CA] text-[#9A7A2E]">
                          <ShieldCheck className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8F6D1F]">
                            Account Safety
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#5E5238]">
                            Humaiddan Stores will never ask for your password by phone, WhatsApp, or email.
                          </p>
                          <Link
                            href="/contact"
                            className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#DFC47B] bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#7A5B14] transition-colors hover:bg-[#FEF6DF]"
                          >
                            <span>Contact Support</span>
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* -------------------------- NOTIFICATIONS ------------------------- */}
          {activeTab === "alerts" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Notifications
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Real-time updates from your orders and your notification preferences.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dispatch")}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                >
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  <span>View Dispatch Schedule</span>
                </button>
              </div>

              <div className="grid items-start gap-6 lg:grid-cols-12">
                {/* Left: Live Account Activity Feed */}
                <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)] lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF1F7] text-[#0D1A3D]">
                        <Bell className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                          Recent Updates
                        </h2>
                        <p className="text-[11.5px] text-gray-500">
                          Order, payment, and receipt activity
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#4a607a] tabular-nums">
                      {activityFeed.length}
                    </span>
                  </div>

                  {activityFeed.length === 0 ? (
                    <EmptyBlock
                      icon={Bell}
                      title="You're all caught up"
                      description="Updates about your transfer confirmations, dispatches, and receipts will appear here."
                      actionLabel="Browse Products"
                      actionHref="/shop"
                    />
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {activityFeed.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(item.order)}
                              className="flex w-full cursor-pointer items-start gap-3.5 px-6 py-4 text-left transition-colors hover:bg-[#FAFBFD]"
                            >
                              <span
                                className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${item.tone}`}
                              >
                                <ItemIcon className="size-4" strokeWidth={1.85} aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-[13px] font-semibold text-[#0D1A3D]">
                                    {item.title}
                                  </p>
                                  <span className="text-[11px] text-gray-400 tabular-nums">
                                    {formatDate(item.date)}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
                                  {item.detail}
                                </p>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {/* Right: Notification Preferences */}
                <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)] lg:col-span-5">
                  <div className="border-b border-gray-100 px-6 py-4">
                    <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                      Alert Preferences
                    </h2>
                    <p className="mt-0.5 text-[11.5px] text-gray-500">
                      Choose which updates you&apos;d like to receive.
                    </p>
                  </div>

                  <ul className="divide-y divide-gray-100 px-6">
                    <li className="flex items-center justify-between gap-4 py-4">
                      <div>
                        <p className="text-[13px] font-semibold text-[#0D1A3D]">
                          Order &amp; payment confirmations
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-gray-500">
                          Essential receipts and transfer verification updates
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                        Always on
                      </span>
                    </li>

                    {[
                      {
                        key: "dispatchUpdates",
                        title: "Dispatch & waybill updates",
                        desc: "Rider contact and Tuesday/Friday park notices",
                      },
                      {
                        key: "restockDrops",
                        title: "New stock & arrivals",
                        desc: "Early notice when fresh wholesale stock lands",
                      },
                      {
                        key: "offersPromos",
                        title: "Seasonal offers & promos",
                        desc: "Occasional promo codes and clearance alerts",
                      },
                    ].map((pref) => {
                      const checked = Boolean(notifPrefs[pref.key]);
                      return (
                        <li
                          key={pref.key}
                          className="flex items-center justify-between gap-4 py-4"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#0D1A3D]">
                              {pref.title}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-gray-500">
                              {pref.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            aria-label={pref.title}
                            onClick={() => toggleNotifPref(pref.key)}
                            className={`relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                              checked ? "bg-[#0D1A3D]" : "bg-gray-200"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute top-0.5 size-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                checked ? "translate-x-4.5" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Compact Optional Email Signup */}
                  <div className="border-t border-gray-100 bg-[#FAFBFD] px-6 py-4">
                    <p className="text-[11.5px] font-semibold text-[#0D1A3D]">
                      Email delivery address
                    </p>
                    {subscribedDone ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>Alerts active for {newsletterEmail}</span>
                      </p>
                    ) : (
                      <form
                        onSubmit={handleSubscribeNewsletter}
                        className="mt-2.5 flex items-center gap-2"
                      >
                        <input
                          type="email"
                          required
                          value={newsletterEmail}
                          onChange={(e) => {
                            setNewsletterEmail(e.target.value);
                            setSubscribedDone(false);
                          }}
                          placeholder="you@example.com"
                          className="h-9 min-w-0 flex-1 rounded-full border border-[#DCE2EE] bg-white px-3.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#0D1A3D] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={subscribing}
                          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:opacity-60"
                        >
                          {subscribing ? "Saving…" : "Save"}
                        </button>
                      </form>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ----------------------- DISPATCH SCHEDULE ------------------------ */}
          {activeTab === "dispatch" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Weekly Dispatch Schedule
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Live warehouse status and weekly pickup, rider, and interstate park days from Abulegba, Lagos.
                  </p>
                </div>
                <Link
                  href="/shipping"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                >
                  <span>Shipping Estimator</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              {/* Live Next-Dispatch Hero Banner */}
              <div className="grid gap-4 rounded-2xl bg-[#0D1A3D] p-6 text-white shadow-[0_14px_38px_-18px_rgba(13,26,61,0.45)] sm:grid-cols-2 sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#C9A24B]/20 text-[#EAD08B] ring-1 ring-[#C9A24B]/35">
                    <CalendarClock className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#EAD08B]">
                      Next Interstate Park Dispatch
                    </p>
                    <p className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-white">
                      {dispatchStatus.nextLabel}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      {dispatchStatus.countdown} · Confirmed orders dispatched Tuesdays &amp; Fridays only
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-t border-white/10 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ${
                      dispatchStatus.isWarehouseOpen
                        ? "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30"
                        : "bg-white/10 text-white/75 ring-white/15"
                    }`}
                  >
                    <MapPin className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/65">
                        Abulegba Warehouse
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          dispatchStatus.isWarehouseOpen
                            ? "bg-emerald-400/15 text-emerald-300"
                            : "bg-white/10 text-white/70"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${
                            dispatchStatus.isWarehouseOpen ? "bg-emerald-400" : "bg-white/50"
                          }`}
                        />
                        {dispatchStatus.isWarehouseOpen ? "Open now" : "Closed"}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-base font-semibold text-white">
                      Monday – Friday, 9:00 AM – 6:00 PM WAT
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      Free in-store pickup · No 89, Ekoro Rd, Abulegba
                    </p>
                  </div>
                </div>
              </div>

              {/* 7-Day Visual Schedule Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  { day: 1, short: "Mon", label: "Pickup & Rider", hours: "9 AM–6 PM", type: "regular" },
                  { day: 2, short: "Tue", label: "Park Dispatch", hours: "All 36 states", type: "park" },
                  { day: 3, short: "Wed", label: "Pickup & Rider", hours: "9 AM–6 PM", type: "regular" },
                  { day: 4, short: "Thu", label: "Pickup & Rider", hours: "9 AM–6 PM", type: "regular" },
                  { day: 5, short: "Fri", label: "Park Dispatch", hours: "All 36 states", type: "park" },
                  { day: 6, short: "Sat", label: "Closed", hours: "Queued for Mon", type: "closed" },
                  { day: 0, short: "Sun", label: "Closed", hours: "Queued for Mon", type: "closed" },
                ].map((slot) => {
                  const isToday = dispatchStatus.lagosDay === slot.day;
                  const isPark = slot.type === "park";
                  const isClosed = slot.type === "closed";

                  return (
                    <div
                      key={slot.short}
                      className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                        isPark
                          ? "border-[#DFC47B] bg-[#FFFDF5] shadow-[0_6px_20px_-14px_rgba(154,122,46,0.35)]"
                          : isClosed
                            ? "border-gray-200/80 bg-gray-50/80 text-gray-500"
                            : "border-[#e3eaf4] bg-white"
                      } ${isToday ? "ring-2 ring-[#0D1A3D] ring-offset-2 ring-offset-[#F5F6F8]" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-display text-sm font-bold ${
                            isClosed ? "text-gray-400" : "text-[#0D1A3D]"
                          }`}
                        >
                          {slot.short}
                        </span>
                        {isToday ? (
                          <span className="rounded-full bg-[#0D1A3D] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] text-[#EAD08B]">
                            Today
                          </span>
                        ) : isPark ? (
                          <span className="rounded-full bg-[#FCF0CA] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.04em] text-[#8F6D1F]">
                            Park
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-4">
                        <p
                          className={`text-xs font-semibold leading-snug ${
                            isPark
                              ? "text-[#7A5B14]"
                              : isClosed
                                ? "text-gray-400"
                                : "text-[#0D1A3D]"
                          }`}
                        >
                          {slot.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-gray-500">
                          {slot.hours}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 3 Fulfillment Breakdown Cards */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-[#DCE4DF] bg-[#F4F7F5] p-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-emerald-700 ring-1 ring-emerald-200/70">
                    <MapPin className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                    Warehouse Pickup · Free
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    {STORE_INFO.address}. Open Mon–Fri, 9:00 AM–6:00 PM WAT.
                  </p>
                  <a
                    href={STORE_INFO.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#1D5438] hover:underline underline-offset-4"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>

                <div className="rounded-2xl border border-[#e3eaf4] bg-white p-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
                    <Bike className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                    Lagos Dispatch Rider
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Same or next business day across Lagos Mainland and Island. Fee set by delivery app and paid directly to rider.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#e3eaf4] bg-white p-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
                    <Globe className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                    Interstate &amp; International
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Park waybills leave Lagos Tuesdays &amp; Fridays only. Shipping outside Nigeria? Contact us for a custom quote.
                  </p>
                </div>
              </div>

              {/* Clean Logistics Support Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3eaf4] bg-white px-6 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#0D1A3D]">
                    Need to coordinate a motor park or custom export delivery?
                  </p>
                  <p className="text-xs text-gray-500">
                    Our Lagos dispatch desk confirms waybill fees before your parcel leaves.
                  </p>
                </div>
                <a
                  href={STORE_INFO.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#EBFBF1] px-5 text-xs font-semibold text-[#126B36] transition-colors hover:bg-[#DCFCE7]"
                >
                  <WhatsAppIcon className="size-4" />
                  <span>Chat with Logistics</span>
                </a>
              </div>
            </div>
          )}

          {/* ------------------------- PRIVACY & DATA ------------------------- */}
          {activeTab === "privacy" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                  Privacy &amp; Data
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your data rights, sessions, and explore all Humaiddan Stores policies.
                </p>
              </div>

              {/* NDPA Trust Hero Strip */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0D1A3D] p-6 text-white shadow-[0_14px_38px_-18px_rgba(13,26,61,0.45)] sm:flex-row sm:items-center sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#C9A24B]/20 text-[#EAD08B] ring-1 ring-[#C9A24B]/35">
                    <ShieldCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="max-w-xl">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#EAD08B]">
                      Data Protection &amp; Trust
                    </p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-white">
                      You stay in control of your information
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-white/75">
                      We handle your account and order records under the Nigeria Data Protection Act 2023 (NDPA). Privacy requests are free and answered within 30 days.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                    <Check className="size-3" aria-hidden="true" />
                    <span>NDPA 2023 Aligned</span>
                  </span>
                  <span className="font-mono text-[10.5px] text-white/60">
                    MEMBER {memberCode}
                  </span>
                </div>
              </div>

              {/* Account Data Controls (2x2 Grid) */}
              <div>
                <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
                  Your Data Controls
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Request Your Data
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Ask for a portable copy of the personal details and order history we hold for your account.
                      </p>
                    </div>
                    <a
                      href={dataRequestMailto}
                      className="mt-5 inline-flex h-9 w-fit items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                    >
                      <Mail className="size-3.5" aria-hidden="true" />
                      <span>Request a Copy</span>
                    </a>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/70">
                        <Trash2 className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Delete Your Account
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Request account closure and deletion of personal records not legally required for accounting.
                      </p>
                    </div>
                    <a
                      href={deleteRequestMailto}
                      className="mt-5 inline-flex h-9 w-fit items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/80 px-4 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100"
                    >
                      <Mail className="size-3.5" aria-hidden="true" />
                      <span>Request Deletion</span>
                    </a>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
                        <Bell className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Messages &amp; Alerts
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Order updates and marketing promos are separate. Adjust your alert preferences anytime.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("alerts")}
                      className="mt-5 inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                    >
                      <span>Notification Settings</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                        <KeyRound className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Active Sessions
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Sign out across every browser and device immediately if you signed in on a shared device.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogoutAll}
                      className="mt-5 inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      <span>Sign out of all devices</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Complete Policies & Store Guides Library (3x2 Grid) */}
              <div>
                <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
                  Policies &amp; Store Guides
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    {
                      href: "/policies/privacy",
                      title: "Privacy Policy",
                      desc: "How we collect, use, share, and protect personal data under NDPA 2023.",
                      icon: ShieldCheck,
                      tone: "bg-[#EEF1F7] text-[#0D1A3D]",
                    },
                    {
                      href: "/policies/terms",
                      title: "Terms of Service",
                      desc: "Rules covering accounts, pricing, bank transfers, and wholesale orders.",
                      icon: FileText,
                      tone: "bg-slate-100 text-slate-700",
                    },
                    {
                      href: "/policies/cookies",
                      title: "Cookie Policy",
                      desc: "Essential storage, Google Analytics, and advertising measurement choices.",
                      icon: Eye,
                      tone: "bg-amber-50 text-[#9A7A2E]",
                    },
                    {
                      href: "/shipping",
                      title: "Shipping & Delivery",
                      desc: "Free Abulegba pickup, Lagos riders, Tue & Fri park waybills, and exports.",
                      icon: Truck,
                      tone: "bg-sky-50 text-sky-700",
                    },
                    {
                      href: "/policies/returns",
                      title: "Returns & Claims",
                      desc: "Our final-sale standard and 48-hour damaged or shortage claims process.",
                      icon: RotateCcw,
                      tone: "bg-rose-50 text-rose-600",
                    },
                    {
                      href: "/contact",
                      title: "Contact & Support",
                      desc: "Reach our Lagos team by email, phone, or WhatsApp for policy questions.",
                      icon: Mail,
                      tone: "bg-emerald-50 text-emerald-700",
                    },
                  ].map(({ href, title, desc, icon: Icon, tone }) => (
                    <Link
                      key={href}
                      href={href}
                      className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-5 shadow-[0_1px_4px_rgba(13,26,61,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#0D1A3D]/30 hover:shadow-[0_12px_26px_-14px_rgba(13,26,61,0.14)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex size-9 items-center justify-center rounded-xl ${tone}`}>
                            <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                          </span>
                          <span className="flex size-7 items-center justify-center rounded-full bg-[#F5F6F8] text-gray-400 transition-colors group-hover:bg-[#0D1A3D] group-hover:text-white">
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                          </span>
                        </div>
                        <h3 className="mt-3.5 font-display text-sm font-semibold text-[#0D1A3D]">
                          {title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-gray-500">
                          {desc}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* NDPC Escalation Footer Note */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE4DF] bg-[#F4F7F5] px-5 py-4 text-xs text-gray-700">
                <p className="max-w-2xl leading-relaxed">
                  If you are not satisfied with how we handle a privacy request, you have the right to escalate a complaint to the{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    Nigeria Data Protection Commission (NDPC)
                  </strong>.
                </p>
                <a
                  href="https://ndpc.gov.ng"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D4DDD8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                >
                  <span>ndpc.gov.ng</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </main>
      </div>

      <OrderDetailsModal
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onDownloadReceipt={handleDownloadPdf}
        onViewReceipt={handleViewReceipt}
        onReorder={handleReorder}
        downloadingPdfId={downloadingPdfId}
        openingReceiptId={openingReceiptId}
      />
    </div>
  );
}
