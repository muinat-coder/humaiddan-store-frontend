"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { matchesSmartSearch } from "@/lib/smart-search";
import {
  PasswordSecurityPanel,
  RoleTierCard,
} from "@/components/shared/ProfileSettingsPanels";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  Bell,
  Bike,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  History,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Package,
  Percent,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Tag,
  Trash2,
  Truck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import {
  UPLOAD_LIMITS_MB,
  isAbortError,
  uploadAvatarToCloudinary,
} from "@/lib/upload-client";
import { useCartStore } from "@/store/useCartStore";
import { useProductAlertsStore } from "@/store/useProductAlertsStore";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { formatNaira } from "@/lib/format";
import {
  downloadOrderInvoicePdf,
  downloadOrderReceiptPdf,
} from "@/lib/receipt-pdf";
import { getUnitMeta, resolveStockStatus } from "@/services";
import {
  DistributorApplicationTab,
  DistributorBusinessProfileTab,
  DistributorPricingTab,
  DistributorPromosTab,
  PremiumUpgradeCard,
  QuickOrderSheetTab,
  downloadOrdersCsv,
} from "@/components/dashboard/DistributorTabs";
import { LeaveReviewModal } from "@/components/dashboard/LeaveReviewModal";
import {
  CUSTOMER_ROLES,
  NIGERIAN_STATES,
  STORE_INFO,
  normalizeOrderStatus,
} from "@/lib/constants";
import {
  EmailVerificationBanner,
  UnverifiedBadge,
  VerifiedBadge,
} from "@/components/shared/EmailVerificationPanel";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";
import { UploadProgress } from "@/components/ui/upload-progress";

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

function EmptyBlock({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  actionIcon: ActionIcon,
}) {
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
          shape="pill"
          className="mt-5 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
        >
          <Link href={actionHref}>
            {ActionIcon && <ActionIcon className="size-3.5" aria-hidden="true" />}
            <span>{actionLabel}</span>
          </Link>
        </Button>
      )}
      {actionLabel && !actionHref && onAction && (
        <Button
          type="button"
          size="sm"
          shape="pill"
          onClick={onAction}
          className="mt-5 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
        >
          {ActionIcon && <ActionIcon className="size-3.5" aria-hidden="true" />}
          <span>{actionLabel}</span>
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
  if (
    status === "confirmed" ||
    status === "packing" ||
    status === "processing" ||
    isPaymentConfirmed(order)
  ) {
    return 1;
  }
  return 0;
}

const ORDER_STAGES = ["Placed", "Confirmed", "Shipping", "Delivered"];

const DASHBOARD_TABS = [
  "dashboard",
  "orders",
  "receipts",
  "wishlist",
  "quick-order",
  "pricing",
  "promos",
  "business-profile",
  "application",
  "addresses",
  "profile",
  "alerts",
  "privacy",
];

const STATUS_DOT = {
  success: "bg-emerald-500",
  progress: "bg-[#3B5BA9]",
  waiting: "bg-amber-500",
  error: "bg-rose-500",
  neutral: "bg-gray-300",
};

const STATUS_PILL = {
  success: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  progress: "bg-[#EEF3FC] text-[#22417E] ring-1 ring-inset ring-[#3B5BA9]/20",
  waiting: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30",
  error: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
  neutral: "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/15",
};

function getStatusTone(status) {
  const s = String(status || "").toLowerCase();
  if (["paid", "delivered", "confirmed", "verified"].includes(s)) return "success";
  if (["dispatched", "shipped", "packing", "processing"].includes(s)) return "progress";
  if (["order placed", "pending", "awaiting verification", "pending review", "refund pending"].includes(s)) return "waiting";
  if (["cancelled", "rejected", "refunded", "partially refunded"].includes(s)) return "error";
  return "neutral";
}

function OrderStatus({ status, variant = "dot", className = "" }) {
  const normalized = normalizeOrderStatus(status);
  const label = normalized || "-";
  const tone = getStatusTone(normalized);
  if (variant === "pill") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none ${STATUS_PILL[tone]} ${className}`}
      >
        <span
          aria-hidden="true"
          className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[tone]}`}
        />
        {label}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-gray-700 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[tone]}`}
      />
      {label}
    </span>
  );
}

function OrderProgress({ stageIdx }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {ORDER_STAGES.map((label, idx) => {
        const done = idx <= stageIdx;
        const isCurrent = idx === stageIdx;
        return (
          <li
            key={label}
            aria-current={isCurrent ? "step" : undefined}
            className="relative flex flex-col items-center text-center"
          >
            {idx > 0 && (
              <span
                aria-hidden="true"
                className={`absolute left-[-50%] top-3.5 h-px w-full ${
                  done ? "bg-[#0D1A3D]" : "bg-[#DCE2EE]"
                }`}
              />
            )}
            <span
              className={`relative z-10 flex size-7 items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-colors ${
                done
                  ? isCurrent
                    ? "bg-[#0D1A3D] text-[#EAD08B] ring-4 ring-[#0D1A3D]/10"
                    : "bg-[#0D1A3D] text-white"
                  : "border border-[#CFD8E6] bg-white text-gray-400"
              }`}
            >
              {done && !isCurrent ? (
                <Check className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
              ) : (
                idx + 1
              )}
            </span>
            <span
              className={`mt-2 whitespace-nowrap text-[11px] sm:text-xs ${
                isCurrent
                  ? "font-medium text-[#0D1A3D]"
                  : done
                    ? "text-gray-600"
                    : "text-gray-400"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderDetailsModal({
  order,
  open,
  onClose,
  onDownloadReceipt,
  onDownloadInvoice,
  canDownloadInvoice = false,
  onViewReceipt,
  onReorder,
  onReorderItem,
  onLeaveReview,
  reviewedKeys,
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

  const totalPcs = items.reduce((sum, item) => {
    const meta = getUnitMeta(item);
    if (meta.type === "bale") return sum;
    return sum + Number(item.totalPieces || (item.quantity || 1) * meta.bundleSize);
  }, 0);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#071129]/60 backdrop-blur-[3px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[93dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE2EE] bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-18px_60px_-16px_rgba(7,17,41,0.45)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,680px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-[0_32px_90px_-20px_rgba(7,17,41,0.5)]">
          {/* Navy Header */}
          <div className="relative shrink-0 bg-[#0D1A3D] px-6 py-5 text-white sm:px-7 sm:py-6">
            <div className="flex items-start justify-between gap-4 pr-10">
              <div className="min-w-0">
                <p className="text-xs font-medium text-white/60">Order details</p>
                <DialogPrimitive.Title className="mt-1.5 font-mono text-xl font-medium tracking-[-0.01em] text-white sm:text-2xl">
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
              {[order.paymentStatus || "Awaiting Verification", normalizeOrderStatus(order.status)].map(
                (value) => (
                  <span key={value} className="rounded-full bg-white/10 px-3 py-1">
                    <OrderStatus status={value} className="text-xs text-white/90" />
                  </span>
                )
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            {/* Progress Tracker */}
            {isCancelled ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                This order was cancelled. Reach out to support if you have any questions.
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e3eaf4] bg-[#f8fafd] px-1 py-5 sm:px-5">
                <OrderProgress stageIdx={stageIdx} />
              </div>
            )}

            {/* Receipt Unlock Notice for Unconfirmed Orders */}
            {!confirmed && !isCancelled && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/85 px-4 py-3 text-xs leading-relaxed text-amber-950">
                <Clock className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p>
                  <strong className="font-semibold">Your receipt</strong> will be available here (image or PDF) once your payment transfer is confirmed.
                </p>
              </div>
            )}

            {/* Order Items */}
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-medium text-[#4a607a]">
                  Items ordered ({items.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onReorder(order);
                    onClose();
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#D7E0EC] bg-[#F4F6FC] px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/35 hover:bg-[#EBF0FA]"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span>Reorder items</span>
                </button>
              </div>
              <ul className="divide-y divide-[#eef2f8] overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white">
                {items.map((item, idx) => {
                  const meta = getUnitMeta(item);
                  return (
                    <li
                      key={`${item.productId || item.sku || idx}`}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        {item.image ? (
                          <div className="relative aspect-[4/5] w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-[#e3eaf4]">
                            <Image
                              src={getCloudinaryUrl(item.image, "thumb")}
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
                            {meta.formatLineMeta(item.quantity || 1)}
                            {item.sku ? ` · ${item.sku}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="font-sans text-[13.5px] font-semibold text-[#0D1A3D] tabular-nums">
                          {formatNaira(
                            item.lineTotal ?? (item.unitPrice || 0) * (item.quantity || 1)
                          )}
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {onReorderItem && (
                            <button
                              type="button"
                              onClick={() => onReorderItem(item)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D7E0EC] bg-[#F4F6FC] px-2.5 py-1 text-[10.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#EBF0FA]"
                            >
                              <RotateCcw className="size-3" aria-hidden="true" />
                              <span>Buy again</span>
                            </button>
                          )}
                          {onLeaveReview && (() => {
                            const reviewKey = String(item.productId || item.id || item.slug || item.name);
                            const alreadyReviewed = reviewedKeys?.has?.(reviewKey);
                            const normalizedStatus = normalizeOrderStatus(order.status);
                            const isDelivered = normalizedStatus === "Delivered";
                            const isOrderPaidConfirmed =
                              normalizedStatus !== "Cancelled" &&
                              ["Paid", "Verified"].includes(
                                String(order.paymentStatus || "")
                              );
                            if (alreadyReviewed) {
                              return (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                                  <Check className="size-3" aria-hidden="true" />
                                  <span>Reviewed</span>
                                </span>
                              );
                            }
                            if (normalizedStatus === "Cancelled") return null;
                            if (!isOrderPaidConfirmed || !isDelivered) {
                              return (
                                <span className="text-[10.5px] font-medium text-[#94A3B8]">
                                  {isOrderPaidConfirmed
                                    ? "Review after delivery"
                                    : "Review after delivery"}
                                </span>
                              );
                            }
                            return (
                              <button
                                type="button"
                                onClick={() => onLeaveReview(item)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#C9A24B] hover:bg-[#FEF8EA] hover:text-[#8E6514]"
                              >
                                <Star className="size-3 text-[#C9A24B]" aria-hidden="true" />
                                <span>Leave a review</span>
                              </button>
                            );
                          })()}
                        </div>
                      </div>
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
                <span className="font-display text-lg font-semibold tracking-[-0.02em]">
                  {formatNaira(order.total || 0)}
                </span>
              </div>
              {Number(order.amountPaid || 0) > 0 && String(order.paymentStatus || "").toLowerCase() !== "paid" && (
                <div className="mt-2.5 space-y-1 border-t border-dashed border-[#d7e0ec] pt-2.5 text-xs">
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Paid so far</span>
                    <span className="font-semibold">{formatNaira(order.amountPaid)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#8E6514]">
                    <span className="font-semibold">Balance due</span>
                    <span className="font-bold">
                      {formatNaira(
                        order.balanceDue !== undefined && order.balanceDue !== null
                          ? order.balanceDue
                          : Math.max(0, Number(order.total || 0) - Number(order.amountPaid || 0))
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Delivery & Payment Cards */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e3eaf4] bg-white p-4">
                <p className="text-xs font-medium text-[#4a607a]">
                  Delivery details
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
                <p className="text-xs font-medium text-[#4a607a]">
                  Payment &amp; your receipt
                </p>
                <p className="mt-2 text-xs font-semibold text-[#0D1A3D]">
                  {order.paymentMethod || "Bank transfer"}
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
                    className="group/proof mt-3 inline-flex w-full cursor-pointer items-center gap-3 rounded-xl border border-[#DCE3EE] bg-[#FAFBFD] p-1.5 pr-3 text-left transition-colors hover:border-[#C9A24B] hover:bg-[#FEFBF3] disabled:opacity-50"
                  >
                    {order.receipt.resourceType !== "raw" &&
                    order.receipt.format !== "pdf" &&
                    order.receiptUrl ? (
                      <span className="relative block size-11 shrink-0 overflow-hidden rounded-lg border border-[#E5EBF3] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={order.receiptUrl}
                          alt={`Your receipt for ${ref}`}
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-150 group-hover/proof:scale-105"
                        />
                      </span>
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#E5EBF3] bg-white text-[#0D1A3D]">
                        <FileText className="size-4.5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                        {openingReceiptId === ref ? "Opening receipt…" : "Your receipt"}
                      </p>
                      <p className="text-[10.5px] text-[#64748B]">
                        {order.receipt.format === "pdf" ? "PDF · Tap to view" : "Image · Tap to view"}
                      </p>
                    </div>
                    <ExternalLink className="size-3.5 shrink-0 text-[#8C6A1D]" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Separated Clean Footer */}
          <div className="flex shrink-0 flex-col-reverse items-stretch justify-between gap-2.5 border-t border-[#e3eaf4] bg-[#f8fafd] px-6 py-4 sm:flex-row sm:items-center sm:px-7">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#F3FCF6] px-4 text-xs font-semibold text-[#166534] transition-colors hover:bg-[#DCFCE7] sm:justify-start"
            >
              <WhatsAppIcon className="size-3.5" />
              <span>Need help?</span>
            </a>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {canDownloadInvoice && (
                <Button
                  type="button"
                  variant="outlineWhite"
                  size="sm"
                  shape="pill"
                  disabled={downloadingPdfId === `${ref}:invoice`}
                  onClick={() => onDownloadInvoice?.(order)}
                  className="min-h-10 px-4 text-xs font-semibold normal-case tracking-normal"
                >
                  <FileText className="size-3.5" />
                  <span>
                    {downloadingPdfId === `${ref}:invoice`
                      ? "Generating…"
                      : "Invoice PDF"}
                  </span>
                </Button>
              )}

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
                      : "Download receipt"}
                  </span>
                </Button>
              )}

              <Button
                type="button"
                variant="outlineWhite"
                size="sm"
                shape="pill"
                onClick={onClose}
                className="min-h-10 px-5 text-xs font-semibold normal-case tracking-normal text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
              >
                <span>Close</span>
              </Button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function OrderThumb({ items = [] }) {
  return <OrderThumbStack items={items} size="lg" fixedWidth />;
}

const FULFILLMENT_STEPS = [
  { key: "Order Placed", label: "Order Placed", step: 1, color: "bg-amber-500", text: "text-[#8E6514]" },
  { key: "Confirmed", label: "Confirmed", step: 2, color: "bg-[#0D1A3D]", text: "text-[#0D1A3D]" },
  { key: "Packing", label: "Packing", step: 3, color: "bg-[#3B5BA9]", text: "text-[#22417E]" },
  { key: "Dispatched", label: "Shipping", step: 4, color: "bg-sky-500", text: "text-sky-700" },
  { key: "Delivered", label: "Delivered", step: 5, color: "bg-emerald-500", text: "text-emerald-700" },
];

function DeliveryCell({ order, compact = false }) {
  const method = order?.deliveryMethod;
  const city = order?.shippingAddress?.city || order?.shippingAddress?.state || "";

  let Icon = MapPin;
  let iconClass = "bg-emerald-50 text-emerald-700";
  let title = "Shop pickup";
  let subtitle = "Abule Egba";

  if (method === "park") {
    Icon = Truck;
    iconClass = "bg-[#FEF8EA] text-[#9A7218]";
    title = "Park delivery";
    subtitle = city || "Tue & Fri";
  } else if (method === "dispatch") {
    Icon = Bike;
    iconClass = "bg-sky-50 text-sky-700";
    title = "Lagos rider";
    subtitle = city || "Doorstep";
  } else if (method && method !== "pickup") {
    Icon = Package;
    iconClass = "bg-[#EEF2F7] text-[#5B6C84]";
    title = String(method);
    subtitle = city || "";
  }

  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex shrink-0 items-center justify-center rounded-lg ${
          compact ? "size-7" : "size-8"
        } ${iconClass}`}
      >
        <Icon className={compact ? "size-3.5" : "size-4"} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className={`font-medium text-[#0D1A3D] ${compact ? "text-xs" : "text-[13px]"}`}>
          {title}
        </p>
        {subtitle && (
          <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function FulfillmentCell({ status, compact = false }) {
  const normalized = normalizeOrderStatus(status);
  const isCancelled = normalized.toLowerCase() === "cancelled";

  if (isCancelled) {
    return (
      <div className={compact ? "min-w-[84px]" : "min-w-[104px]"}>
        <p className={`font-semibold text-rose-600 ${compact ? "text-[11px]" : "text-[12.5px]"}`}>
          Cancelled
        </p>
        <div className="mt-1.5 h-1 w-full rounded-full bg-rose-200/80" aria-hidden="true" />
      </div>
    );
  }

  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === normalized.toLowerCase()) ||
    FULFILLMENT_STEPS[0];

  return (
    <div className={compact ? "min-w-[88px]" : "min-w-[108px]"}>
      <div className="flex items-baseline justify-between gap-2">
        <span className={`font-semibold leading-none ${meta.text} ${compact ? "text-[11px]" : "text-[12.5px]"}`}>
          {meta.label || meta.key}
        </span>
        {!compact && (
          <span className="text-[10px] font-medium text-[#94A3B8] tabular-nums">
            {meta.step}/5
          </span>
        )}
      </div>
      <div
        className="mt-1.5 grid grid-cols-5 gap-1"
        role="progressbar"
        aria-valuenow={meta.step}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-label={`Fulfillment stage: ${meta.label || meta.key}`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-1 rounded-full transition-colors ${
              n <= meta.step ? meta.color : "bg-[#E2E8F0]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function OrdersTable({
  orders,
  onViewOrder,
  onReorder,
  pageSize = 8,
  sortable = true,
}) {
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");

  function handleSort(key) {
    if (!sortable) return;
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "ref" ? "asc" : "desc");
    }
  }

  const sortedOrders = useMemo(() => {
    if (!sortable) return orders;
    const copy = [...orders];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "ref") {
        const ra = String(a.orderRef || a._id || a.id || "");
        const rb = String(b.orderRef || b._id || b.id || "");
        cmp = ra.localeCompare(rb);
      } else if (sortKey === "total") {
        cmp = Number(a.total || 0) - Number(b.total || 0);
      } else if (sortKey === "status") {
        cmp = normalizeOrderStatus(a.status).localeCompare(
          normalizeOrderStatus(b.status)
        );
      } else {
        const da = new Date(a.createdAt || a.date || 0).getTime() || 0;
        const db = new Date(b.createdAt || b.date || 0).getTime() || 0;
        cmp = da - db;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [orders, sortable, sortKey, sortDir]);

  const total = sortedOrders.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = useMemo(
    () => sortedOrders.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sortedOrders, safePage, pageSize]
  );

  function SortIndicator({ column }) {
    if (!sortable) return null;
    if (sortKey !== column) {
      return (
        <ArrowUpDown
          className="size-3 shrink-0 text-[#9AA8BC] opacity-70 transition-opacity group-hover/th:opacity-100"
          aria-hidden="true"
        />
      );
    }
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  return (
    <div>
      {/* Desktop & Big-Screen Table (hidden on tablet/POS to avoid horizontal scroll) */}
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
              <th scope="col" className="whitespace-nowrap py-3.5 pl-6 pr-3">
                <button
                  type="button"
                  onClick={() => handleSort("ref")}
                  className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                >
                  <span>Order</span>
                  <SortIndicator column="ref" />
                </button>
              </th>
              <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                <button
                  type="button"
                  onClick={() => handleSort("date")}
                  className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                >
                  <span>Date</span>
                  <SortIndicator column="date" />
                </button>
              </th>
              <th
                scope="col"
                className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
              >
                Delivery
              </th>
              <th
                scope="col"
                className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]"
              >
                Payment
              </th>
              <th scope="col" className="whitespace-nowrap px-3.5 py-3.5">
                <button
                  type="button"
                  onClick={() => handleSort("status")}
                  className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                >
                  <span>Fulfillment</span>
                  <SortIndicator column="status" />
                </button>
              </th>
              <th scope="col" className="whitespace-nowrap px-3.5 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => handleSort("total")}
                  className="group/th ml-auto inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                >
                  <span>Total</span>
                  <SortIndicator column="total" />
                </button>
              </th>
              <th scope="col" className="py-3.5 pl-3 pr-6 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EEF5]">
            {visibleOrders.map((order) => {
              const ref = order.orderRef || order._id || order.id;
              const items = Array.isArray(order.items) ? order.items : [];
              const itemCount = items.length;
              const totalPcs = items.reduce((sum, item) => {
                const meta = getUnitMeta(item);
                if (meta.type === "bale") return sum;
                return sum + Number(item.totalPieces || (item.quantity || 1) * meta.bundleSize);
              }, 0);

              return (
                <tr
                  key={ref}
                  onClick={() => onViewOrder(order)}
                  className="group cursor-pointer odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                >
                  <td className="py-4 pl-6 pr-3 align-middle">
                    <div className="flex items-center gap-3.5">
                      <OrderThumb items={items} />
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                          {ref}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {itemCount} {itemCount === 1 ? "product" : "products"}
                          {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-4 align-middle text-[13px] text-[#475569]">
                    {formatDate(order.createdAt || order.date)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                    <DeliveryCell order={order} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                    <OrderStatus
                      variant="pill"
                      status={order.paymentStatus || "Awaiting Verification"}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                    <FulfillmentCell status={order.status} />
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-4 text-right align-middle font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                    {formatNaira(order.total || 0)}
                  </td>
                  <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {onReorder && items.length > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReorder(order);
                          }}
                          aria-label={`Reorder order ${ref}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D7E0EC] bg-[#F4F6FC] px-3 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors duration-150 hover:border-[#0D1A3D]/40 hover:bg-[#E7EEF9]"
                        >
                          <RotateCcw className="size-3" strokeWidth={2} aria-hidden="true" />
                          <span>Reorder</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewOrder(order);
                        }}
                        aria-label={`View order ${ref}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors duration-150 group-hover:border-[#0D1A3D] group-hover:bg-[#0D1A3D] group-hover:text-white hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                      >
                        <span>View</span>
                        <ChevronRight
                          className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile / Tablet / POS Cards */}
      <ul className="grid grid-cols-1 divide-y divide-[#EDF1F7] md:grid-cols-2 md:gap-3 md:divide-y-0 md:bg-[#F5F7FA] md:p-3 xl:hidden">
        {visibleOrders.map((order) => {
          const ref = order.orderRef || order._id || order.id;
          const items = Array.isArray(order.items) ? order.items : [];
          const itemCount = items.length;
          const totalPcs = items.reduce((sum, item) => {
            const meta = getUnitMeta(item);
            if (meta.type === "bale") return sum;
            return sum + Number(item.totalPieces || (item.quantity || 1) * meta.bundleSize);
          }, 0);

          return (
            <li key={ref} className="bg-white md:flex md:flex-col md:rounded-xl md:border md:border-[#E3EAF4] md:shadow-[0_1px_2px_rgba(13,26,61,0.03)]">
              <button
                type="button"
                onClick={() => onViewOrder(order)}
                aria-label={`View order ${ref}`}
                className="flex w-full cursor-pointer items-start gap-3.5 px-4 pt-4 pb-3 text-left transition-colors active:bg-[#F8FAFE]"
              >
                <OrderThumb items={items} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-mono text-[13px] font-semibold text-[#0D1A3D]">
                      {ref}
                    </p>
                    <p className="font-display text-[14.5px] font-semibold text-[#0D1A3D] tabular-nums">
                      {formatNaira(order.total || 0)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                    {formatDate(order.createdAt || order.date)} · {itemCount}{" "}
                    {itemCount === 1 ? "product" : "products"}
                    {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-2.5">
                    <DeliveryCell order={order} compact />
                    <OrderStatus
                      variant="pill"
                      status={order.paymentStatus || "Awaiting Verification"}
                      className="px-2.5 py-1 text-[10.5px]"
                    />
                  </div>
                  <div className="mt-2.5 max-w-[200px]">
                    <FulfillmentCell status={order.status} compact />
                  </div>
                </div>
              </button>
              <div className="flex items-center justify-end gap-2 px-4 pb-3.5 pl-[4.5rem]">
                {onReorder && items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    aria-label={`Reorder order ${ref}`}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#D7E0EC] bg-[#F4F6FC] px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors active:bg-[#E7EEF9]"
                  >
                    <RotateCcw className="size-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>Reorder</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onViewOrder(order)}
                  aria-label={`View details for order ${ref}`}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors active:bg-[#F1F5FA]"
                >
                  <span>View</span>
                  <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Pagination Footer */}
      {total > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7ECF4] bg-[#F7F9FC] px-5 py-3 text-xs">
          <p className="text-[#5B6C84] tabular-nums">
            Showing{" "}
            <strong className="font-semibold text-[#0D1A3D]">
              {(safePage - 1) * pageSize + 1}-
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
                    : "text-[#5B6C84] hover:bg-[#E7ECF4] hover:text-[#0D1A3D]"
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
  const image = product.images?.[0] || "/images/cat-kids-wear.webp";
  const unitMeta = getUnitMeta(product);
  const bundleSize = unitMeta.bundleSize;
  const bundlePrice = product.wholesalePrice || product.retailPrice || 0;
  const perPiece = unitMeta.showPerPiece && bundleSize > 0 ? Math.round(bundlePrice / bundleSize) : 0;
  const effectiveStatus = resolveStockStatus(product);
  const isOutOfStock = effectiveStatus === "Out of Stock";
  const isLowStock = effectiveStatus === "Low Stock";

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
            {product.categoryName || "Wholesale"}
            {unitMeta.type === "bundle"
              ? ` · ${bundleSize} pcs`
              : unitMeta.type === "bale"
                ? ` · ${unitMeta.baleSizeLabel || "Bale"}`
                : ""}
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

        <p className="mt-2 font-sans text-[15px] font-semibold tracking-[-0.015em] text-[#0D1A3D] tabular-nums">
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

export function BuyerDashboardView({ initialTab = "dashboard" }) {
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
  const productAlerts = useProductAlertsStore((state) => state.alerts);
  const removeAlertById = useProductAlertsStore((state) => state.removeAlertById);
  const recentSlugs = useRecentlyViewedStore((state) => state.productSlugs);
  const clearRecentlyViewed = useRecentlyViewedStore((state) => state.clearRecentlyViewed);

  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const safeInitialTab = DASHBOARD_TABS.includes(initialTab) ? initialTab : "dashboard";
  const [activeTab, setActiveTabState] = useState(safeInitialTab);
  function setActiveTab(nextTab) {
    const target = DASHBOARD_TABS.includes(nextTab) ? nextTab : "dashboard";
    setActiveTabState(target);
    const targetPath = target === "dashboard" ? "/dashboard" : `/dashboard/${target}`;
    router.push(targetPath);
  }
  const [wishlistSubTab, setWishlistSubTab] = useState("saved");
  const [profileSubTab, setProfileSubTab] = useState("details");
  const [orders, setOrders] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [partnerSummary, setPartnerSummary] = useState(null);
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
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewedKeys, setReviewedKeys] = useState(() => new Set());
  const [avatarProgress, setAvatarProgress] = useState(null);
  const [avatarUploadId, setAvatarUploadId] = useState("");
  const avatarAbortRef = useRef(null);
  const uploadingAvatar = avatarProgress !== null;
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
    setActiveTabState(safeInitialTab);
    setMobileMenuOpen(false);
  }, [safeInitialTab]);

  useEffect(() => {
    function onOrientationChange() {
      setMobileMenuOpen(false);
    }
    window.addEventListener("hmd:orientation-change", onOrientationChange);
    return () =>
      window.removeEventListener("hmd:orientation-change", onOrientationChange);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMounted(true);
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && DASHBOARD_TABS.includes(requested)) {
      const targetPath = requested === "dashboard" ? "/dashboard" : `/dashboard/${requested}`;
      router.replace(targetPath);
    }
  }, [router]);

  useEffect(() => {
    if (!user) return;
    const { firstName, lastName } = splitName(user.name || "");
    setProfileForm({
      firstName,
      lastName,
      phone: user.phone || "",
      businessName: user.businessName || "",
    });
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
      if (active) setOrdersError("");
      try {
        const token = await getValidAccessToken();
        if (!token) {
          if (active && useSessionStore.getState().role === "guest") {
            router.replace("/login?next=/dashboard");
          } else if (active) {
            setOrdersError(
              "Could not reach the server to verify your session. Check that the backend is running and reload the page."
            );
          }
          return;
        }
        const wantsPartnerSummary = [
          "wholesale",
          "premium_wholesale",
          "wholesale_applicant",
          "admin",
        ].includes(role);
        const [meRes, ordersRes, prodRes, summaryRes] = await Promise.all([
          commerceApi.getMe(token).catch(() => null),
          commerceApi.getMyOrders(token),
          adminApi.getProducts().catch(() => ({ data: [] })),
          wantsPartnerSummary
            ? commerceApi.getMyWholesaleSummary(token).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!active) return;
        setOrdersError("");
        if (meRes?.user) setUser(meRes.user);
        const list = ordersRes?.data || [];
        setOrders(list);
        setCatalog(prodRes?.data || []);
        if (summaryRes?.data) setPartnerSummary(summaryRes.data);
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
        ["Order Placed", "Pending", "Confirmed", "Packing", "Processing", "Dispatched"].includes(
          o.status
        )
      ).length,
    [orders]
  );

  const deliveredCount = useMemo(
    () => orders.filter((o) => o.status === "Delivered").length,
    [orders]
  );

  const awaitingPaymentOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== "Cancelled" && o.paymentStatus === "Awaiting Verification"
      ),
    [orders]
  );

  const confirmedPaymentsCount = useMemo(
    () => orders.filter(isPaymentConfirmed).length,
    [orders]
  );

  const availableProductAlerts = useMemo(
    () => (Array.isArray(productAlerts) ? productAlerts.filter((a) => a.isAvailable) : []),
    [productAlerts]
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
          detail: "Your parcel is on the way from Humaiddan Stores Shop.",
          tone: "bg-sky-50 text-sky-700 ring-sky-200/70",
          badge: "In transit",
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
          badge: "Receipt ready",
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
        badge: "Awaiting check",
        icon: Clock,
        date: order.createdAt || order.date,
      };
    });
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === "paid" && o.paymentStatus !== "Paid") return false;
      if (
        orderFilter === "pending" &&
        (o.status === "Cancelled" ||
          (normalizeOrderStatus(o.status) !== "Order Placed" &&
            o.paymentStatus !== "Awaiting Verification"))
      )
        return false;
      if (orderFilter === "delivered" && o.status !== "Delivered") return false;
      if (orderFilter === "cancelled" && o.status !== "Cancelled") return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim();
        const itemsText = Array.isArray(o.items)
          ? o.items.map((i) => String(i.name || "")).join(" ")
          : "";
        if (
          !matchesSmartSearch(
            [
              o.orderRef || o.id,
              itemsText,
              o.shippingAddress?.city,
              o.shippingAddress?.state,
              o.shippingAddress?.preferredPark,
            ],
            q
          )
        ) {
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
  const { firstName } = splitName(user?.name || "");

  if (!mounted || role === "guest") {
    return (
      <div className="min-h-[70dvh] bg-[#F5F6F8]">
        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
          <div className="hidden space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 lg:block">
            <div className="h-16 animate-pulse rounded-xl bg-[#0D1A3D]/12" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 animate-pulse rounded-xl bg-[#EEF2F7]" />
            ))}
          </div>
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E3EAF4]" />
              <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[#EDF2F7]" />
            </div>
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-[#E3EAF4] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-20 animate-pulse rounded bg-[#EDF2F7]" />
                    <div className="size-8 animate-pulse rounded-xl bg-[#E9EEF5]" />
                  </div>
                  <div className="mt-4 h-7 w-16 animate-pulse rounded-lg bg-[#E3EAF4]" />
                  <div className="mt-2.5 h-3 w-24 animate-pulse rounded bg-[#F1F5F9]" />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FA]" />
              ))}
            </div>
          </div>
        </div>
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

  async function handleDownloadInvoice(order) {
    const orderId = order.orderRef || order._id || order.id;
    const busyKey = `${orderId}:invoice`;
    setDownloadingPdfId(busyKey);
    try {
      await downloadOrderInvoicePdf(order);
      toast.success(`Downloaded invoice for ${orderId}`);
    } catch (err) {
      toast.error(err.message || "Could not generate PDF invoice.");
    } finally {
      setDownloadingPdfId("");
    }
  }

  function handleBulkAddToCart(entries, goCheckout = false) {
    if (!entries?.length) return;
    entries.forEach(({ product, quantity }) => {
      addItem(
        {
          productId: product.id || product._id,
          slug: product.slug || "",
          name: product.name,
          sku: product.sku || "",
          image: product.images?.[0] || "/images/cat-kids-wear.webp",
          retailPrice: product.retailPrice || product.wholesalePrice || 0,
          wholesalePrice: product.wholesalePrice || product.retailPrice || 0,
          moq: product.moq || 1,
          unitType: getUnitMeta(product).type,
          baleSizeLabel: getUnitMeta(product).baleSizeLabel,
          bundleSize: getUnitMeta(product).bundleSize,
          tiers: product.tiers || [],
          quantity,
        },
        { openDrawer: false }
      );
    });
    toast.success(`Added ${entries.length} product(s) to cart`);
    router.push(goCheckout ? "/checkout" : "/cart");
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
        image: product.images?.[0] || "/images/cat-kids-wear.webp",
        retailPrice: product.retailPrice || product.wholesalePrice || 0,
        wholesalePrice: product.wholesalePrice || product.retailPrice || 0,
        moq: product.moq || 1,
        unitType: getUnitMeta(product).type,
        baleSizeLabel: getUnitMeta(product).baleSizeLabel,
        bundleSize: getUnitMeta(product).bundleSize,
        tiers: product.tiers || [],
        quantity: 1,
      },
      { openDrawer: false }
    );
    toast.success(`Added ${product.name} to cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    });
  }

  function resolveCatalogProduct(item) {
    if (!item || !Array.isArray(catalog) || catalog.length === 0) return null;
    const pid = String(item.productId || item.id || item._id || "").trim();
    const slug = String(item.slug || "").trim();
    const sku = String(item.sku || "").trim().toLowerCase();
    return (
      catalog.find((p) => {
        if (pid && (String(p.id || "") === pid || String(p._id || "") === pid || String(p.externalId || "") === pid)) {
          return true;
        }
        if (slug && String(p.slug || "") === slug) return true;
        if (sku && String(p.sku || "").toLowerCase() === sku) return true;
        return false;
      }) || null
    );
  }

  function addCatalogOrOrderItemToCart(item, desiredQty) {
    const liveProd = resolveCatalogProduct(item);
    if (liveProd) {
      const stockStatus = resolveStockStatus(liveProd);
      if (
        liveProd.status === "Archived" ||
        stockStatus === "Coming Soon" ||
        stockStatus === "Out of Stock"
      ) {
        return { ok: false, reason: stockStatus === "Coming Soon" ? "Coming Soon" : "Out of stock" };
      }
      const maxStock =
        typeof liveProd.totalStock === "number" && liveProd.totalStock > 0
          ? liveProd.totalStock
          : null;
      const qty = maxStock ? Math.min(desiredQty, maxStock) : desiredQty;
      const capped = Boolean(maxStock && desiredQty > maxStock);
      const meta = getUnitMeta(liveProd);
      addItem(
        {
          productId: liveProd.id || liveProd._id,
          slug: liveProd.slug || item.slug || "",
          name: liveProd.name || item.name,
          sku: liveProd.sku || item.sku || "",
          image: liveProd.images?.[0] || item.image || "/images/cat-kids-wear.webp",
          size: item.size || "",
          color: item.color || "",
          retailPrice: Number(liveProd.retailPrice) || Number(item.unitPrice) || 0,
          wholesalePrice:
            Number(liveProd.wholesalePrice) ||
            Number(liveProd.retailPrice) ||
            Number(item.unitPrice) ||
            0,
          premiumWholesalePrice: Number(liveProd.premiumWholesalePrice) || undefined,
          unitType: meta.type,
          baleSizeLabel: meta.baleSizeLabel,
          bundleSize: meta.bundleSize,
          tiers: liveProd.tiers || [],
          quantity: qty,
        },
        { openDrawer: false }
      );
      return { ok: true, qty, capped };
    }

    // Fallback when catalog isn't loaded yet
    addItem(
      {
        productId: item.productId || item.sku,
        slug: item.slug || "",
        name: item.name,
        sku: item.sku || "",
        image: item.image || "/images/cat-kids-wear.webp",
        size: item.size || "",
        color: item.color || "",
        retailPrice: item.unitPrice || 0,
        wholesalePrice: item.unitPrice || 0,
        unitType: getUnitMeta(item).type,
        baleSizeLabel: getUnitMeta(item).baleSizeLabel,
        bundleSize: getUnitMeta(item).bundleSize,
        quantity: desiredQty,
      },
      { openDrawer: false }
    );
    return { ok: true, qty: desiredQty, capped: false };
  }

  function handleReorderItem(item) {
    const desiredQty = Math.max(1, Number(item?.quantity) || 1);
    const result = addCatalogOrOrderItemToCart(item, desiredQty);
    if (!result.ok) {
      toast.error(`${item.name} is currently ${result.reason.toLowerCase()} and cannot be reordered.`);
      return;
    }
    toast.success(
      result.capped
        ? `Added ${result.qty} × ${item.name} (max currently in stock)`
        : `Added ${item.name} back to your cart`,
      { action: { label: "View cart", onClick: () => router.push("/cart") } }
    );
  }

  function handleReorder(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length === 0) {
      toast.error("No items found in this order.");
      return;
    }
    let added = 0;
    const skipped = [];
    for (const item of items) {
      const res = addCatalogOrOrderItemToCart(item, Math.max(1, Number(item.quantity) || 1));
      if (res.ok) added += 1;
      else skipped.push(`${item.name} (${res.reason})`);
    }
    if (added === 0) {
      toast.error("None of the items from this order are currently available to reorder.");
      return;
    }
    toast.success(
      skipped.length > 0
        ? `Added ${added} item(s). Skipped unavailable: ${skipped.slice(0, 2).join(", ")}.`
        : `Added ${added} ${added === 1 ? "item" : "items"} back to your cart at live pricing`,
      { action: { label: "View cart", onClick: () => router.push("/cart") } }
    );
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

  async function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > UPLOAD_LIMITS_MB.avatar * 1024 * 1024) {
      toast.error(`Profile image must be ${UPLOAD_LIMITS_MB.avatar} MB or smaller.`);
      return;
    }

    if (!liveApi) {
      const previewUrl = URL.createObjectURL(file);
      setUser({ ...(user || {}), avatarUrl: previewUrl });
      toast.success("Profile photo updated (preview mode).");
      return;
    }

    if (avatarAbortRef.current) {
      avatarAbortRef.current.abort();
      avatarAbortRef.current = null;
    }
    const previousUploadId = avatarUploadId;
    const controller = new AbortController();
    avatarAbortRef.current = controller;
    setAvatarProgress(0);

    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again to upload your profile photo.");
      const uploaded = await uploadAvatarToCloudinary(file, token, {
        signal: controller.signal,
        onProgress: (pct) => {
          if (avatarAbortRef.current === controller) {
            setAvatarProgress(pct);
          }
        },
      });
      if (avatarAbortRef.current !== controller) return;
      if (!uploaded?.secureUrl) throw new Error("Could not upload profile photo.");

      const res = await commerceApi.updateMyProfile({ avatarUrl: uploaded.secureUrl }, token);
      if (res?.user) {
        setUser(res.user);
      } else {
        setUser({ ...(user || {}), avatarUrl: uploaded.secureUrl });
      }
      setAvatarUploadId(uploaded.id || "");
      toast.success("Profile photo updated");

      if (previousUploadId && previousUploadId !== uploaded.id) {
        commerceApi.deleteMyUpload(previousUploadId, token).catch(() => {});
      }
    } catch (err) {
      if (avatarAbortRef.current !== controller) return;
      if (isAbortError(err)) {
        toast.info("Profile photo upload cancelled.");
      } else {
        toast.error(err?.message || "Could not upload profile photo.");
      }
    } finally {
      if (avatarAbortRef.current === controller) {
        avatarAbortRef.current = null;
        setAvatarProgress(null);
      }
    }
  }

  function handleCancelAvatarUpload() {
    if (avatarAbortRef.current) {
      avatarAbortRef.current.abort();
      avatarAbortRef.current = null;
    }
    setAvatarProgress(null);
  }

  async function handleRemoveAvatar() {
    handleCancelAvatarUpload();
    const prevId = avatarUploadId;
    setAvatarUploadId("");

    if (!liveApi) {
      setUser({ ...(user || {}), avatarUrl: "" });
      toast.success("Profile photo removed");
      return;
    }

    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.updateMyProfile({ avatarUrl: "" }, token);
      if (res?.user) setUser(res.user);
      else setUser({ ...(user || {}), avatarUrl: "" });
      if (prevId) {
        commerceApi.deleteMyUpload(prevId, token).catch(() => {});
      }
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(err?.message || "Could not remove profile photo.");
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

  async function handleSavePassword(event) {
    event.preventDefault();
    setPasswordError("");

    if (passwordForm.password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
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
      toast.success("Password saved. You can now sign in with email or Google.");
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

  const isDistributor = ["wholesale", "premium_wholesale"].includes(role);
  const isDistributorApplicant = role === "wholesale_applicant";
  const canDownloadInvoice = isDistributor;
  const hasDistributorSection = isDistributor || isDistributorApplicant;
  const activePromos = partnerSummary?.activePromos || [];
  const applicationRecord = partnerSummary?.application || null;
  const upgradeRequestRecord = partnerSummary?.premiumUpgradeRequest || null;

  const distributorNavItems = [
    ...(canDownloadInvoice
      ? [
          { id: "quick-order", label: "Quick order sheet", icon: ShoppingCart },
          { id: "pricing", label: "Distribution pricing", icon: Percent },
          {
            id: "promos",
            label: "Promos & offers",
            icon: Tag,
            count: activePromos.length || undefined,
          },
        ]
      : []),
    ...(hasDistributorSection
      ? [
          {
            id: "business-profile",
            label: "Business profile",
            icon: Building2,
          },
        ]
      : []),
    // Show standalone Application status ONLY for applicants who aren't approved yet;
    // approved distributors see it as a tab inside Business profile.
    ...(!isDistributor && (isDistributorApplicant || applicationRecord)
      ? [
          {
            id: "application",
            label: "Application status",
            icon: BadgeCheck,
            count:
              applicationRecord?.status === "Pending" || isDistributorApplicant
                ? 1
                : undefined,
          },
        ]
      : []),
  ];

  const navGroups = [
    {
      heading: "Workspace",
      items: [
        { id: "dashboard", label: "Overview", icon: LayoutDashboard },
        {
          id: "orders",
          label: "Orders",
          icon: Package,
          count: loadingOrders ? undefined : orders.length,
        },
        {
          id: "receipts",
          label: canDownloadInvoice ? "Invoices & receipts" : "Receipts",
          icon: Receipt,
          count: loadingOrders ? undefined : orders.filter(isPaymentConfirmed).length,
        },
        { id: "wishlist", label: "Wishlist", icon: Heart, count: wishlistIds.length },
      ],
    },
    ...(hasDistributorSection && distributorNavItems.length > 0
      ? [
          {
            heading: "Distributor",
            items: distributorNavItems,
          },
        ]
      : []),
    {
      heading: "Account",
      items: [
        { id: "addresses", label: "Addresses", icon: MapPin, count: savedAddresses.length },
        { id: "profile", label: "Profile & security", icon: User },
        {
          id: "alerts",
          label: "Notifications",
          icon: Bell,
          count: loadingOrders ? undefined : awaitingPaymentOrders.length || undefined,
        },
        { id: "privacy", label: "Privacy & data", icon: ShieldCheck },
      ],
    },
  ];

  const activeNavMeta =
    navGroups.flatMap((g) => g.items).find((item) => item.id === activeTab) ||
    navGroups[0].items[0];
  const ActiveNavIcon = activeNavMeta?.icon || LayoutDashboard;

  return (
    <div data-buyer-dashboard className="min-h-[calc(100dvh-140px)] overflow-x-clip bg-[#F5F6F8] pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-4 sm:pt-6 md:pt-9 lg:pb-9">
      {/* Full-Width Streamlined Workspace */}
      <div className="mx-auto grid w-full max-w-[1520px] items-start gap-4 px-4 sm:gap-6 sm:px-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:px-8">
        {/* MOBILE / TABLET MENU BAR (< lg) - Admin-quality trigger */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
              <ActiveNavIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold leading-tight text-[#0D1A3D]">
                {activeNavMeta?.label || "Overview"}
              </p>
              <p className="truncate text-[11px] font-medium text-[#64748B]">
                {roleLabel} · {memberCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open account menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#EEF2FA] active:scale-[0.97]"
          >
            <Menu className="size-4" strokeWidth={2} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>

        {/* MOBILE / TABLET SLIDE-OVER SIDE MENU DRAWER (< lg) - Harmonized with AdminShell */}
        <div
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${
            mobileMenuOpen ? "visible" : "pointer-events-none invisible"
          }`}
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            className={`absolute inset-0 bg-[#0D1A3D]/60 backdrop-blur-[3px] transition-opacity duration-300 ${
              mobileMenuOpen ? "opacity-100" : "opacity-0"
            }`}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Account navigation menu"
            className={`relative z-10 flex h-[100dvh] w-[min(86vw,328px)] flex-col overflow-hidden rounded-r-3xl bg-white shadow-[0_24px_70px_-12px_rgba(13,26,61,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {/* Drawer Header */}
            <div className="shrink-0 bg-white px-5 pb-3.5 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-[#0D1A3D]">My Account</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                    {roleLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close account menu"
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-inset ring-[#E3EAF4] transition-colors active:scale-95 hover:bg-[#E8EEF6]"
                >
                  <X className="size-4" strokeWidth={2.1} />
                </button>
              </div>
            </div>
            <div className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B]" />

            {/* Drawer Scroll Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain bg-[#FAFBFD] px-3.5 py-4">
              {/* Midnight Navy Identity Card */}
              <div className="mb-5 rounded-2xl bg-[#0D1A3D] p-3.5 text-white shadow-[0_8px_24px_-12px_rgba(13,26,61,0.5)]">
                <div className="flex items-center gap-3">
                  {user?.avatarUrl ? (
                    <div className="relative size-10 shrink-0 overflow-hidden rounded-full ring-1 ring-[#C9A24B]/45">
                      <Image
                        src={getCloudinaryUrl(user.avatarUrl, "thumb")}
                        alt={user.name || "Account avatar"}
                        fill
                        unoptimized
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/12 font-display text-xs font-bold text-[#EAD08B] ring-1 ring-[#C9A24B]/45">
                      {getInitials(user?.name)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                      {user?.name || "Hi, there"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-white/65">
                      {user?.email || memberCode}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
                  <span className="text-[#EAD08B] font-semibold">{roleLabel}</span>
                  <span className="font-mono text-white/75">{memberCode}</span>
                </div>
              </div>

              {/* Grouped Touch-Friendly Navigation */}
              <nav aria-label="Mobile account navigation" className="space-y-5">
                {navGroups.map((group) => (
                  <div key={`m-${group.heading}`}>
                    <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#8494AB]">
                      {group.heading}
                    </p>
                    <ul className="space-y-1">
                      {group.items.map(({ id, label, icon: Icon, count }) => {
                        const isActive = activeTab === id;
                        return (
                          <li key={`m-${id}`}>
                            <button
                              type="button"
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => {
                                setMobileMenuOpen(false);
                                setActiveTab(id);
                              }}
                              className={`relative flex min-h-[46px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors active:scale-[0.99] ${
                                isActive
                                  ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_4px_rgba(13,26,61,0.08)] ring-1 ring-inset ring-[#E1E8F2]"
                                  : "font-medium text-[#526379] hover:bg-white/70 hover:text-[#0D1A3D]"
                              }`}
                            >
                              {isActive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-[#C9A24B]"
                                />
                              )}
                              <span className="flex min-w-0 items-center gap-3">
                                <Icon
                                  className={`size-4 shrink-0 ${
                                    isActive ? "text-[#0D1A3D]" : "text-[#8494AB]"
                                  }`}
                                  strokeWidth={1.85}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{label}</span>
                              </span>
                              {count > 0 && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                    isActive
                                      ? "bg-[#EEF2FA] text-[#0D1A3D]"
                                      : "bg-white text-[#64748B] ring-1 ring-inset ring-[#E3EAF4]"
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

                {(role === "admin" || role === "staff") && (
                  <div className="border-t border-[#E5EBF3] pt-3">
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-white"
                    >
                      <ShieldCheck className="size-4 shrink-0 text-[#9A7A2E]" strokeWidth={1.85} />
                      <span>{role === "staff" ? "Staff workspace" : "Admin panel"}</span>
                    </Link>
                  </div>
                )}
              </nav>
            </div>

            {/* Drawer Footer */}
            <div className="shrink-0 space-y-1 border-t border-[#E5EBF3] bg-white px-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-2.5">
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-[#475569] transition-colors hover:bg-[#F6F4F0] hover:text-[#0D1A3D]"
              >
                <ShoppingBag className="size-4 shrink-0 text-[#8494AB]" strokeWidth={1.75} aria-hidden="true" />
                <span className="flex-1">Explore Category</span>
                <ArrowRight className="size-3.5 text-[#8494AB]" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleSignOut();
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
              >
                <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>

        {/* DESKTOP LEFT SIDEBAR (lg+) - Always visible, harmonized with AdminShell */}
        <aside className="hidden overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:sticky lg:top-24 lg:block">
          {/* Identity */}
          <div className="bg-[#0D1A3D] px-5 py-5 text-white">
            <div className="flex items-center gap-3">
              {user?.avatarUrl ? (
                <div className="relative size-11 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20">
                  <Image
                    src={getCloudinaryUrl(user.avatarUrl, "thumb")}
                    alt={user.name || "Account avatar"}
                    fill
                    unoptimized
                    sizes="44px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 font-display text-sm font-medium text-[#EAD08B] ring-1 ring-[#C9A24B]/40">
                  {getInitials(user?.name)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[15px] font-semibold tracking-[-0.01em] text-white">
                  {user?.name || "Hi, there"}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#EAD08B]">{roleLabel}</p>
                {user && !user.emailVerified && (
                  <UnverifiedBadge variant="dark" className="mt-1.5" />
                )}
              </div>
            </div>
            <p className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-white/55">
              <span>Member ID</span>
              <span className="font-mono text-white/80">{memberCode}</span>
            </p>
          </div>
          <div className="h-[2px] w-full bg-gradient-to-r from-[#C9A24B] via-[#EAD08B] to-[#C9A24B]" />

          {/* Grouped Desktop Navigation */}
          <nav aria-label="Account navigation" className="p-3">
            {navGroups.map((group, gIdx) => (
              <div key={group.heading} className={gIdx > 0 ? "mt-5" : ""}>
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
                  {group.heading}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {group.items.map(({ id, label, icon: Icon, count }) => {
                    const isActive = activeTab === id;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => setActiveTab(id)}
                          className={`relative flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                            isActive
                              ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                              : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#C9A24B]"
                            />
                          )}
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`size-4 shrink-0 ${
                                isActive ? "text-[#0D1A3D]" : "text-gray-400"
                              }`}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <span>{label}</span>
                          </span>
                          {count > 0 && (
                            <span
                              className={`text-xs tabular-nums ${
                                isActive ? "text-[#0D1A3D]/70" : "text-gray-400"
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

            {(role === "admin" || role === "staff") && (
              <div className="mt-5 border-t border-[#EEF0F3] pt-3">
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#EEF1F7]"
                >
                  <ShieldCheck className="size-4 shrink-0 text-[#9A7A2E]" strokeWidth={1.8} />
                  <span>{role === "staff" ? "Staff workspace" : "Admin panel"}</span>
                </Link>
              </div>
            )}
          </nav>

          {/* Footer Actions */}
          <div className="space-y-0.5 border-t border-[#EEF0F3] p-3">
            <Link
              href="/shop"
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-gray-600 transition-colors hover:bg-[#F6F4F0] hover:text-[#0D1A3D]"
            >
              <ShoppingBag className="size-4 shrink-0 text-gray-400" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">Explore Category</span>
              <ArrowRight className="size-3.5 text-gray-400" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        {/* RIGHT EXPANSIVE FULL-WIDTH WORKSPACE */}
        <main className="min-w-0">
          {/* ---------------------------- OVERVIEW ---------------------------- */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Page Header */}
              <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 py-2 sm:py-4">
                <div className="min-w-0 flex-[1_1_22rem]">
                  <h1 className="font-display text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.12] tracking-[-0.035em] text-[#0D1A3D] [overflow-wrap:anywhere]">
                    {firstName ? `Welcome, ${firstName}` : "Welcome"}
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                    {isDistributor
                      ? "Order in bulk at your distributor rate, download invoices and receipts, and manage your listing."
                      : "Track orders, download receipts after payment, and manage your delivery details."}
                  </p>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                  <Link
                    href="/cart"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-[#DCDFE5] bg-white px-4 text-[13px] font-medium text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] sm:flex-none"
                  >
                    <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Cart</span>
                    {cartBundleCount > 0 && (
                      <span className="text-gray-400 tabular-nums">{cartBundleCount}</span>
                    )}
                  </Link>
                  <Link
                    href="/shop"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-[#D7E0EC] bg-[#F4F6FC] px-5 text-[13px] font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D]/35 hover:bg-[#EBF0FA] sm:flex-none"
                  >
                    <span>Explore Category</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </header>

              {/* Distributor Tier & Quick Access Strip (user-styled) */}
              {hasDistributorSection && (
                <section
                  aria-label="Distributor account summary"
                  className="flex flex-col gap-4 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-start gap-3 sm:items-center">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                      <BadgeCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                          {isDistributor
                            ? role === "premium_wholesale"
                              ? "Premium Distributor (-8%)"
                              : "Approved Distributor"
                            : applicationRecord?.status === "Rejected"
                              ? "Application Needs Attention"
                              : "Distributor Application Pending"}
                        </p>
                        {isDistributor && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                              user?.businessProfile?.businessAddress &&
                              user?.businessProfile?.businessCity
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${
                                user?.businessProfile?.businessAddress &&
                                user?.businessProfile?.businessCity
                                  ? "bg-emerald-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            {user?.businessProfile?.businessAddress &&
                            user?.businessProfile?.businessCity
                              ? `Listed in ${user.businessProfile.businessState || "Directory"}`
                              : "Finish listing"}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {isDistributor
                          ? "Wholesale pricing applies automatically across the catalog and quick order sheet."
                          : "You can prepare your business logo and address while our team reviews your application."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {isDistributor && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("quick-order")}
                        className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-[#162857] sm:h-9 sm:flex-none"
                      >
                        <ShoppingCart className="size-3.5" aria-hidden="true" />
                        <span>Quick order</span>
                      </button>
                    )}
                    {isDistributor && activePromos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("promos")}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E9D5A1] bg-[#FEF8EA] px-3.5 text-xs font-semibold text-[#8E6514] transition-colors active:scale-[0.98] hover:bg-[#FAF1DA] sm:h-9"
                      >
                        <Tag className="size-3.5" aria-hidden="true" />
                        <span>Promos</span>
                        <span className="rounded-full bg-[#8E6514] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                          {activePromos.length}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(isDistributor ? "business-profile" : "application")
                      }
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] sm:h-9"
                    >
                      {isDistributor ? (
                        <>
                          <Building2 className="size-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>Listing</span>
                        </>
                      ) : (
                        <>
                          <span>View status</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </section>
              )}

              {/* Email Verification Notice (Unverified accounts only) */}
              {user && !user.emailVerified && (
                <EmailVerificationBanner user={user} />
              )}

              {/* Cart Notice */}
              {cartBundleCount > 0 && (
                <div
                  role="status"
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] py-4 pl-6 pr-5 sm:flex-row sm:items-center"
                >
                  <span
                    aria-hidden="true"
                    className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
                  />
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
                      <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#0D1A3D]">
                        {cartBundleCount}{" "}
                        {cartBundleCount === 1 ? "item" : "items"} waiting in your cart
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#6B5D42]">
                        Finish checkout to place your order with our Lagos team.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/checkout"
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#D5B567] bg-[#F8ECC9] px-5 text-[13px] font-semibold text-[#5B410F] transition-colors hover:border-[#C5A04A] hover:bg-[#F3E2B1]"
                  >
                    <span>Proceed to checkout</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              {/* Pending Transfer Verification Alert */}
              {availableProductAlerts.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-[#CFE2D6] bg-[#F4F9F6] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2F5E43] ring-1 ring-[#CFE2D6]">
                      <Bell className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0D1A3D]">
                        {availableProductAlerts.length === 1
                          ? `${availableProductAlerts[0].productName} is now available`
                          : `${availableProductAlerts.length} items on your Notify list are now available`}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-[#3B5E4A]">
                        Stock is ready to order now before it sells out again.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWishlistSubTab("notify");
                      setActiveTab("wishlist");
                    }}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#BCD6C6] bg-white px-4 text-[12.5px] font-semibold text-[#2F5E43] transition-colors hover:border-[#2F5E43]"
                  >
                    <span>View Notify list</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {awaitingPaymentOrders.length > 0 && (
                <div
                  role="status"
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] py-4 pl-6 pr-5 sm:flex-row sm:items-center"
                >
                  <span
                    aria-hidden="true"
                    className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
                  />
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
                      <Clock className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#0D1A3D]">
                        {awaitingPaymentOrders.length}{" "}
                        {awaitingPaymentOrders.length === 1 ? "order is" : "orders are"}{" "}
                        awaiting transfer verification
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#6B5D42]">
                        We&apos;ll confirm your payment shortly, then your PDF receipt unlocks.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter("pending");
                      setActiveTab("orders");
                    }}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DFCFA8] bg-white px-4 text-[13px] font-medium text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                  >
                    <span>View awaiting orders</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Key Figures */}
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
                {[
                  {
                    label: "Orders",
                    value: orders.length,
                    sub: `${inProgressCount} in progress`,
                    isLoading: loadingOrders,
                    icon: Package,
                    iconWrap:
                      "bg-[#EEF2FB] text-[#22417E] ring-1 ring-inset ring-[#D8E2F5]",
                    accentHover: "hover:border-[#C7D4EC]",
                    onClick: () => setActiveTab("orders"),
                  },
                  {
                    label: "Delivered",
                    value: deliveredCount,
                    sub: "Received in full",
                    isLoading: loadingOrders,
                    icon: Truck,
                    iconWrap:
                      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
                    accentHover: "hover:border-emerald-200",
                    onClick: () => {
                      setOrderFilter("delivered");
                      setActiveTab("orders");
                    },
                  },
                  {
                    label: "Receipts ready",
                    value: confirmedPaymentsCount,
                    sub: "Payments confirmed",
                    isLoading: loadingOrders,
                    icon: Receipt,
                    iconWrap:
                      "bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]",
                    accentHover: "hover:border-[#E2C887]",
                    onClick: () => setActiveTab("receipts"),
                  },
                  {
                    label: "Saved items",
                    value: wishlistIds.length,
                    sub: "In your wishlist",
                    isLoading: !mounted,
                    icon: Heart,
                    iconWrap:
                      "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/15",
                    accentHover: "hover:border-rose-200",
                    onClick: () => setActiveTab("wishlist"),
                  },
                ].map(({ label, value, sub, isLoading, icon: Icon, iconWrap, accentHover, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className={`group flex cursor-pointer flex-col rounded-2xl border border-[#E3EAF4] bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-14px_rgba(13,26,61,0.16)] sm:p-5 ${accentHover}`}
                  >
                    <div className="flex w-full items-start justify-between gap-2 sm:gap-3">
                      <span className="text-[12.5px] font-medium text-[#5B6C84] sm:text-[13px]">
                        {label}
                      </span>
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 sm:size-9 ${iconWrap}`}
                      >
                        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                    </div>
                    <span className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:text-[2rem]">
                      {isLoading ? (
                        <span className="inline-block h-7 w-14 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-8 sm:w-16" />
                      ) : (
                        value
                      )}
                    </span>
                    <span className="mt-2.5 flex w-full items-center justify-between gap-2 text-xs text-[#64748B]">
                      {isLoading ? (
                        <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
                      ) : (
                        <span className="truncate">{sub}</span>
                      )}
                      <ChevronRight
                        className="size-3.5 shrink-0 text-[#CBD5E1] transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:text-[#0D1A3D]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                ))}
              </div>

              {/* Upgrade to Premium Distributor CTA (standard distributors only) */}
              {role === "wholesale" && (
                <PremiumUpgradeCard
                  upgradeRequest={upgradeRequestRecord}
                  onRequested={(nextApp) => {
                    setPartnerSummary((prev) => ({
                      ...(prev || {}),
                      premiumUpgradeRequest: nextApp,
                    }));
                  }}
                />
              )}

              {/* Quick Reorder ("Buy again") Strip for repeat buyers & distributors */}
              {(() => {
                if (loadingOrders || orders.length === 0) return null;
                const seen = new Set();
                const pastItems = [];
                for (const o of orders) {
                  if (normalizeOrderStatus(o.status) === "Cancelled") continue;
                  for (const item of Array.isArray(o.items) ? o.items : []) {
                    const key = String(item.productId || item.sku || item.slug || item.name);
                    if (!key || seen.has(key)) continue;
                    const live = resolveCatalogProduct(item);
                    if (live) {
                      const st = resolveStockStatus(live);
                      if (
                        live.status === "Archived" ||
                        st === "Coming Soon" ||
                        st === "Out of Stock"
                      ) {
                        continue;
                      }
                    }
                    seen.add(key);
                    pastItems.push({ item, live });
                    if (pastItems.length >= 4) break;
                  }
                  if (pastItems.length >= 4) break;
                }
                if (pastItems.length === 0) return null;
                return (
                  <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F7] px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
                          <RotateCcw className="size-4" strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                            Buy again
                          </h2>
                          <p className="text-[11.5px] text-[#64748B]">
                            1-tap reorder from your past items at today&apos;s rate
                          </p>
                        </div>
                      </div>
                      {canDownloadInvoice && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("quick-order")}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                        >
                          <span>Quick order sheet</span>
                          <ArrowRight className="size-3" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 p-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:p-4">
                      {pastItems.map(({ item, live }) => {
                        const img = live?.images?.[0] || item.image || "";
                        const displayName = live?.name || item.name;
                        const displayPrice = Number(
                          role === "premium_wholesale"
                            ? live?.premiumWholesalePrice || live?.wholesalePrice || live?.retailPrice || item.unitPrice
                            : role === "wholesale"
                              ? live?.wholesalePrice || live?.retailPrice || item.unitPrice
                              : live?.retailPrice || item.unitPrice
                        ) || 0;
                        return (
                          <div
                            key={String(item.productId || item.sku || item.name)}
                            className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-2.5 transition-colors hover:border-[#C5D3E6] hover:bg-white"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9] ring-1 ring-[#DCE3EE]">
                                {img ? (
                                  <img
                                    src={getCloudinaryUrl(img, "thumb")}
                                    alt={displayName}
                                    className="size-full object-cover object-[50%_18%]"
                                  />
                                ) : (
                                  <Package className="size-4 text-[#94A3B8]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                                  {displayName}
                                </p>
                                <p className="mt-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                                  {formatNaira(displayPrice)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleReorderItem(item)}
                              aria-label={`Reorder ${displayName}`}
                              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#162857]"
                            >
                              <Plus className="size-3" />
                              <span>Add</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })()}

              {/* Recent Orders */}
              <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDF1F7] px-5 py-4.5 sm:px-6">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
                      <Package className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-[16.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                        Recent orders
                      </h2>
                      <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                        Click any order to view items, delivery status, and receipt
                      </p>
                    </div>
                  </div>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("orders")}
                      className="inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                    >
                      <span>View all ({orders.length})</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {ordersError && (
                  <div className="p-5">
                    <FormAlert variant="error" message={ordersError} />
                  </div>
                )}

                {loadingOrders ? (
                  <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading orders">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="flex items-center justify-between gap-4 rounded-xl border border-[#EEF2F7] p-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="size-11 shrink-0 animate-pulse rounded-lg bg-[#E9EEF5]" />
                          <div className="space-y-2">
                            <div className="h-3.5 w-32 animate-pulse rounded bg-[#E3EAF4]" />
                            <div className="h-3 w-24 animate-pulse rounded bg-[#F1F5F9]" />
                          </div>
                        </div>
                        <div className="space-y-2 text-right">
                          <div className="ml-auto h-4 w-20 animate-pulse rounded bg-[#E3EAF4]" />
                          <div className="ml-auto h-5 w-16 animate-pulse rounded-full bg-[#EEF2F7]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <EmptyBlock
                    icon={Package}
                    title="No orders yet"
                    description="Once you place an order, track transfer verification, dispatch updates, and download PDF receipts right here."
                    actionLabel="Browse products"
                    actionHref="/shop"
                  />
                ) : (
                  <OrdersTable
                    orders={orders.slice(0, 5)}
                    onViewOrder={(order) => setSelectedOrder(order)}
                    onReorder={handleReorder}
                  />
                )}
              </section>

              {/* Contact + Distributor */}
              <div className="grid items-stretch gap-5 lg:grid-cols-12">
                <section className="flex flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:col-span-8">
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F7] bg-[#F7F9FC] px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
                        <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-display text-[16.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                          Contact and delivery
                        </h2>
                        <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                          Used to pre-fill checkout and label your receipts
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("profile")}
                      className="inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                    >
                      <span>Edit profile</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Two-column body separated by crisp hairline */}
                  <div className="grid flex-1 divide-y divide-[#EDF1F7] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                    {/* Left: Contact Details */}
                    <div className="flex flex-col justify-between p-5 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                            Contact details
                          </span>
                          <span className="rounded-full bg-[#F4F6FA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#5B6C84] ring-1 ring-[#E3EAF4]">
                            {memberCode}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center gap-3.5">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-sm font-semibold text-[#EAD08B]">
                            {getInitials(user?.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-display text-[15px] font-semibold text-[#0D1A3D]">
                              {user?.name || "-"}
                            </p>
                            <p className="mt-0.5 text-xs text-[#64748B]">
                              {roleLabel}
                            </p>
                          </div>
                        </div>

                        <dl className="mt-5 space-y-2.5 text-[13px]">
                          <div className="flex items-center gap-2.5 text-[#334155]">
                            <Mail className="size-3.5 shrink-0 text-[#8B98AB]" strokeWidth={1.75} aria-hidden="true" />
                            <dt className="sr-only">Email</dt>
                            <dd className="truncate">{user?.email || "-"}</dd>
                          </div>
                          <div className="flex items-center gap-2.5 text-[#334155]">
                            <Phone className="size-3.5 shrink-0 text-[#8B98AB]" strokeWidth={1.75} aria-hidden="true" />
                            <dt className="sr-only">Phone</dt>
                            {user?.phone ? (
                              <dd className="tabular-nums">{user.phone}</dd>
                            ) : (
                              <dd>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("profile")}
                                  className="cursor-pointer text-xs font-medium text-[#8B98AB] underline decoration-dashed underline-offset-4 transition-colors hover:text-[#0D1A3D]"
                                >
                                  Add a phone number
                                </button>
                              </dd>
                            )}
                          </div>
                        </dl>
                      </div>
                    </div>

                    {/* Right: Primary Delivery Address */}
                    <div className="flex flex-col justify-between p-5 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6C84]">
                              Primary address
                            </span>
                            {defaultAddress && (
                              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                                Default
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!defaultAddress) setShowAddressForm(true);
                              setActiveTab("addresses");
                            }}
                            className="cursor-pointer text-xs font-semibold text-[#0D1A3D] underline-offset-4 hover:underline"
                          >
                            {defaultAddress ? "Manage" : "+ Add"}
                          </button>
                        </div>

                        {defaultAddress ? (
                          <div className="mt-4 flex items-start gap-3">
                            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
                              <MapPin className="size-4" strokeWidth={1.75} aria-hidden="true" />
                            </span>
                            <div className="min-w-0 text-[13px] leading-relaxed">
                              <p className="font-semibold text-[#0D1A3D]">
                                {defaultAddress.label || defaultAddress.recipient || "Primary address"}
                              </p>
                              <p className="mt-1 text-[#475569]">{defaultAddress.street}</p>
                              <p className="text-[#64748B]">
                                {[defaultAddress.city, defaultAddress.state]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                              {defaultAddress.phone && (
                                <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                                  {defaultAddress.phone}
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-dashed border-[#D5DCE8] bg-[#FAFBFD] p-4">
                            <p className="text-[13px] leading-relaxed text-[#64748B]">
                              Save your primary delivery address to speed up future orders and park dispatch.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddressForm(true);
                                setActiveTab("addresses");
                              }}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                            >
                              <Plus className="size-3.5" aria-hidden="true" />
                              <span>Add delivery address</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Utility Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] bg-[#F7F9FC] px-5 py-3 text-xs sm:px-6">
                    <Link
                      href="/shipping"
                      className="inline-flex items-center gap-1.5 font-medium text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                    >
                      <CalendarClock className="size-3.5 text-[#7C8CA3]" aria-hidden="true" />
                      <span>Park delivery: Tue &amp; Fri only · Shipping guide</span>
                    </Link>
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

                <section className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0D1A3D] p-5 text-white sm:p-6 lg:col-span-4">
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] text-[#EAD08B]">
                        {["wholesale", "premium_wholesale"].includes(role)
                          ? "Wholesale partner"
                          : role === "wholesale_applicant"
                            ? "Upgrade pending"
                            : "Distributor tier"}
                      </span>
                      <span className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B]">
                        <Building2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-[19px] font-semibold leading-snug tracking-[-0.015em] text-white">
                      {["wholesale", "premium_wholesale"].includes(role)
                        ? "Your distributor desk is ready"
                        : role === "wholesale_applicant"
                          ? "Review in progress"
                          : "Unlock distributor pricing"}
                    </h3>

                    <ul className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-[13px] text-white/75">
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

                  {hasDistributorSection ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTab(canDownloadInvoice ? "quick-order" : "application")
                      }
                      className="relative z-10 mt-6 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EAD08B] px-4 text-[13px] font-medium text-[#0D1A3D] transition-colors hover:bg-white"
                    >
                      <span>
                        {canDownloadInvoice
                          ? "Open quick order sheet"
                          : "View application status"}
                      </span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <Link
                      href="/distributor/apply"
                      className="relative z-10 mt-6 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#EAD08B] px-4 text-[13px] font-medium text-[#0D1A3D] transition-colors hover:bg-white"
                    >
                      <span>Become a distributor</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* ----------------------------- ORDERS ----------------------------- */}
          {activeTab === "orders" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
                    Orders
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Track deliveries, inspect purchased items, and download PDF receipts once confirmed.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {canDownloadInvoice && orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => downloadOrdersCsv(filteredOrders)}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                      <span>Export CSV</span>
                    </button>
                  )}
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
              </div>

              {/* Filter Pills with Counts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "all", label: "All", count: orders.length },
                    {
                      id: "pending",
                      label: "Order Placed",
                      count: orders.filter(
                        (o) =>
                          o.status !== "Cancelled" &&
                          (normalizeOrderStatus(o.status) === "Order Placed" ||
                            o.paymentStatus === "Awaiting Verification")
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
                  <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading orders">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
                    ))}
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <EmptyBlock
                    icon={Package}
                    title={orders.length === 0 ? "No orders yet" : "No matching orders"}
                    description={
                      orders.length === 0
                        ? "Place your first order to see it here."
                        : "Try clearing your search or choosing another status filter."
                    }
                    actionLabel={orders.length === 0 ? "Browse products" : undefined}
                    actionHref={orders.length === 0 ? "/shop" : undefined}
                  />
                ) : (
                  <OrdersTable
                    orders={filteredOrders}
                    onViewOrder={(order) => setSelectedOrder(order)}
                    onReorder={handleReorder}
                  />
                )}
              </div>
            </div>
          )}

          {/* --------------------------- RECEIPTS ----------------------------- */}
          {activeTab === "receipts" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-primary-950">
                  {canDownloadInvoice ? "Invoices & receipts" : "Receipts"}
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  {canDownloadInvoice
                    ? "Download partner invoices anytime and official PDF receipts once payment is confirmed."
                    : "Download official PDF receipts once your payment transfer has been confirmed."}
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                {loadingOrders ? (
                  <div className="space-y-3 p-5" aria-busy="true" aria-label="Loading receipts">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <EmptyBlock
                    icon={FileText}
                    title="No receipts yet"
                    description="Your PDF receipts appear here automatically once your orders are confirmed."
                    actionLabel="Browse products"
                    actionHref="/shop"
                  />
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden overflow-x-auto md:block">
                      <table className="w-full border-collapse text-left text-sm tabular-nums">
                        <thead>
                          <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                            <th className="whitespace-nowrap py-3.5 pl-6 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              Order
                            </th>
                            <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              Date
                            </th>
                            <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              Payment
                            </th>
                            <th className="whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              Proof
                            </th>
                            <th className="whitespace-nowrap px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              Amount
                            </th>
                            <th className="whitespace-nowrap py-3.5 pl-3.5 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                              {canDownloadInvoice ? "Documents" : "Receipt"}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8EEF5]">
                          {orders.map((order) => {
                            const ref = order.orderRef || order._id || order.id;
                            const items = Array.isArray(order.items) ? order.items : [];
                            const confirmed = isPaymentConfirmed(order);
                            return (
                              <tr key={ref} className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]">
                                <td className="py-4 pl-6 pr-3.5 align-middle">
                                  <div className="flex items-center gap-3.5">
                                    <OrderThumb items={items} />
                                    <div className="min-w-0">
                                      <p className="font-mono text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                                        {ref}
                                      </p>
                                      <p className="mt-0.5 truncate text-xs text-[#64748B]">
                                        {items.length} {items.length === 1 ? "product" : "products"}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-4 align-middle text-[13px] text-[#475569]">
                                  {formatDate(order.createdAt)}
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                                  <OrderStatus
                                    variant="pill"
                                    status={order.paymentStatus || "Awaiting Verification"}
                                  />
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-4 align-middle text-xs">
                                  {order.receipt?.publicId ? (
                                    <button
                                      type="button"
                                      disabled={openingReceiptId === ref}
                                      onClick={() => handleViewReceipt(order)}
                                      className="group/proof inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#DCE3EE] bg-white p-1 pr-2.5 text-left transition-colors hover:border-[#C9A24B] hover:bg-[#FEFBF3] disabled:opacity-60"
                                    >
                                      {order.receipt.resourceType !== "raw" &&
                                      order.receipt.format !== "pdf" &&
                                      order.receiptUrl ? (
                                        <span className="relative block size-10 shrink-0 overflow-hidden rounded-lg border border-[#E5EBF3] bg-[#F4F6FA]">
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img
                                            src={order.receiptUrl}
                                            alt={`Payment receipt for ${ref}`}
                                            loading="lazy"
                                            className="size-full object-cover transition-transform duration-150 group-hover/proof:scale-105"
                                          />
                                        </span>
                                      ) : (
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#E5EBF3] bg-[#F4F6FA] text-[#0D1A3D]">
                                          <FileText className="size-4" aria-hidden="true" />
                                        </span>
                                      )}
                                      <span className="inline-flex items-center gap-1 font-semibold text-[#0D1A3D]">
                                        <span>
                                          {openingReceiptId === ref
                                            ? "Opening…"
                                            : order.receipt.format === "pdf"
                                              ? "PDF"
                                              : "View"}
                                        </span>
                                        <ExternalLink className="size-3 text-[#8C6A1D]" aria-hidden="true" />
                                      </span>
                                    </button>
                                  ) : (
                                    <span className="text-gray-400">-</span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-3.5 py-4 text-right align-middle font-display text-[14.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                                  <div>{formatNaira(order.total || 0)}</div>
                                  {Number(order.amountPaid || 0) > 0 && !confirmed && (
                                    <div className="mt-0.5 font-sans text-[10.5px] font-semibold text-[#8E6514]">
                                      {formatNaira(
                                        order.balanceDue !== undefined && order.balanceDue !== null
                                          ? order.balanceDue
                                          : Math.max(0, Number(order.total || 0) - Number(order.amountPaid || 0))
                                      )}{" "}
                                      due
                                    </div>
                                  )}
                                </td>
                                <td className="whitespace-nowrap py-4 pl-3.5 pr-6 text-right align-middle">
                                  <div className="flex flex-wrap items-center justify-end gap-2">
                                    {canDownloadInvoice && (
                                      <Button
                                        type="button"
                                        variant="outlineWhite"
                                        size="sm"
                                        shape="pill"
                                        disabled={downloadingPdfId === `${ref}:invoice`}
                                        onClick={() => handleDownloadInvoice(order)}
                                        className="h-8 px-3.5 text-xs font-semibold normal-case tracking-normal"
                                      >
                                        <FileText className="size-3.5" />
                                        <span>
                                          {downloadingPdfId === `${ref}:invoice`
                                            ? "Generating…"
                                            : "Invoice"}
                                        </span>
                                      </Button>
                                    )}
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
                                            : canDownloadInvoice
                                              ? "Receipt"
                                              : "Download PDF"}
                                        </span>
                                      </Button>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6FA] px-3 py-1 text-[11px] font-medium text-[#64748B] ring-1 ring-inset ring-[#E5EBF3]">
                                        <Clock className="size-3" aria-hidden="true" />
                                        <span>After confirmation</span>
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile List */}
                    <ul className="divide-y divide-[#EDF1F7] md:hidden">
                      {orders.map((order) => {
                        const ref = order.orderRef || order._id || order.id;
                        const items = Array.isArray(order.items) ? order.items : [];
                        const confirmed = isPaymentConfirmed(order);
                        return (
                          <li key={ref} className="space-y-3 bg-white px-4 py-4">
                            <div className="flex items-start gap-3.5">
                              <OrderThumb items={items} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="font-mono text-[13px] font-semibold text-[#0D1A3D]">
                                    {ref}
                                  </p>
                                  <div className="text-right">
                                    <p className="font-display text-[14.5px] font-semibold text-[#0D1A3D] tabular-nums">
                                      {formatNaira(order.total || 0)}
                                    </p>
                                    {Number(order.amountPaid || 0) > 0 && !confirmed && (
                                      <p className="text-[10.5px] font-semibold text-[#8E6514] tabular-nums">
                                        {formatNaira(
                                          order.balanceDue !== undefined && order.balanceDue !== null
                                            ? order.balanceDue
                                            : Math.max(0, Number(order.total || 0) - Number(order.amountPaid || 0))
                                        )}{" "}
                                        due
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                                  {formatDate(order.createdAt)} · {items.length}{" "}
                                  {items.length === 1 ? "product" : "products"}
                                </p>
                                <div className="mt-2">
                                  <OrderStatus
                                    variant="pill"
                                    status={order.paymentStatus || "Awaiting Verification"}
                                    className="px-2 py-0.5 text-[10.5px]"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {order.receipt?.publicId ? (
                                <button
                                  type="button"
                                  disabled={openingReceiptId === ref}
                                  onClick={() => handleViewReceipt(order)}
                                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DCE3EE] bg-white p-1 pr-2.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#C9A24B] disabled:opacity-60"
                                >
                                  {order.receipt.resourceType !== "raw" &&
                                  order.receipt.format !== "pdf" &&
                                  order.receiptUrl ? (
                                    <span className="relative block size-9 shrink-0 overflow-hidden rounded-lg border border-[#E5EBF3] bg-[#F4F6FA]">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={order.receiptUrl}
                                        alt={`Payment receipt for ${ref}`}
                                        loading="lazy"
                                        className="size-full object-cover"
                                      />
                                    </span>
                                  ) : (
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#E5EBF3] bg-[#F4F6FA] text-[#0D1A3D]">
                                      <FileText className="size-4" aria-hidden="true" />
                                    </span>
                                  )}
                                  <span>{openingReceiptId === ref ? "Opening…" : "View proof"}</span>
                                </button>
                              ) : (
                                <span />
                              )}
                              <div className="flex items-center gap-2">
                                {canDownloadInvoice && (
                                  <Button
                                    type="button"
                                    variant="outlineWhite"
                                    size="sm"
                                    shape="pill"
                                    disabled={downloadingPdfId === `${ref}:invoice`}
                                    onClick={() => handleDownloadInvoice(order)}
                                    className="h-8 px-3 text-xs font-semibold normal-case tracking-normal"
                                  >
                                    <FileText className="size-3.5" />
                                    <span>Invoice</span>
                                  </Button>
                                )}
                                {confirmed ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    shape="pill"
                                    disabled={downloadingPdfId === `${ref}:receipt`}
                                    onClick={() => handleDownloadPdf(order)}
                                    className="h-8 bg-[#0D1A3D] px-3.5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                                  >
                                    <Download className="size-3.5" />
                                    <span>Receipt</span>
                                  </Button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F6FA] px-2.5 py-1 text-[10.5px] font-medium text-[#64748B]">
                                    <Clock className="size-3" />
                                    <span>After confirmation</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ------------------------ QUICK ORDER SHEET ----------------------- */}
          {activeTab === "quick-order" && canDownloadInvoice && (
            <QuickOrderSheetTab
              catalog={catalog}
              role={role}
              onAddBulkToCart={handleBulkAddToCart}
            />
          )}

          {/* ---------------------- DISTRIBUTION PRICING ---------------------- */}
          {activeTab === "pricing" && canDownloadInvoice && (
            <DistributorPricingTab
              catalog={catalog}
              role={role}
              onGoQuickOrder={() => setActiveTab("quick-order")}
              onAddBulkToCart={handleBulkAddToCart}
            />
          )}

          {/* ------------------------- PROMOS & OFFERS ------------------------ */}
          {activeTab === "promos" && canDownloadInvoice && (
            <DistributorPromosTab
              activePromos={activePromos}
              onGoQuickOrder={() => setActiveTab("quick-order")}
            />
          )}

          {/* ----------------------- BUSINESS PROFILE (with Application Status tab) ------------------------- */}
          {(activeTab === "business-profile" || (activeTab === "application" && isDistributor)) &&
            hasDistributorSection && (
              <DistributorBusinessProfileTab
                user={user}
                isApproved={isDistributor || role === "admin"}
                isPremium={role === "premium_wholesale"}
                application={applicationRecord}
                upgradeRequest={upgradeRequestRecord}
                onUpgradeRequested={(nextApp) => {
                  setPartnerSummary((prev) => ({
                    ...(prev || {}),
                    premiumUpgradeRequest: nextApp,
                  }));
                }}
                roleLabel={roleLabel}
                initialSubTab={activeTab === "application" ? "application" : "profile"}
              />
            )}

          {/* ----------------------- APPLICATION STATUS (applicants only) ----------------------- */}
          {activeTab === "application" && !isDistributor && hasDistributorSection && (
            <DistributorApplicationTab
              application={applicationRecord}
              businessName={user?.businessName}
              roleLabel={roleLabel}
              isApproved={false}
            />
          )}

          {/* ---------------------------- WISHLIST ---------------------------- */}
          {activeTab === "wishlist" && (
            <div className="space-y-6">
              {/* Header + Right Contextual Action */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
                    {wishlistSubTab === "saved"
                      ? "Wishlist"
                      : wishlistSubTab === "notify"
                        ? "Notify list"
                        : "Recently viewed"}
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    {wishlistSubTab === "saved"
                      ? "Products you saved for your next restock."
                      : wishlistSubTab === "notify"
                        ? "Products you asked us to alert you about when they become available."
                        : "Pick up right where you left off across products you browsed."}
                  </p>
                </div>

                {wishlistSubTab === "saved" ? (
                  <Button asChild variant="outlineWhite" size="sm" shape="pill" className="px-4 text-xs font-semibold normal-case tracking-normal">
                    <Link href="/wishlist">
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span>Open full page</span>
                    </Link>
                  </Button>
                ) : wishlistSubTab === "notify" ? null : (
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
                      <span>Clear history</span>
                    </button>
                  )
                )}
              </div>

              {/* Clean Segmented Sub-Tab Bar */}
              <div
                role="tablist"
                aria-label="Saved and recently viewed products"
                className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border border-[#e3eaf4] bg-white p-1.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:inline-flex"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={wishlistSubTab === "saved"}
                  onClick={() => setWishlistSubTab("saved")}
                  className={`inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all sm:h-9 sm:flex-none sm:px-4 ${
                    wishlistSubTab === "saved"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Heart className="size-3.5" aria-hidden="true" />
                  <span>Saved items</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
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
                  className={`inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all sm:h-9 sm:flex-none sm:px-4 ${
                    wishlistSubTab === "recent"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <History className="size-3.5" aria-hidden="true" />
                  <span>Recently viewed</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      wishlistSubTab === "recent"
                        ? "bg-white/15 text-[#EAD08B]"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {recentProducts.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={wishlistSubTab === "notify"}
                  onClick={() => setWishlistSubTab("notify")}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all ${
                    wishlistSubTab === "notify"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Bell className="size-3.5" aria-hidden="true" />
                  <span>Notify list</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      wishlistSubTab === "notify"
                        ? "bg-white/15 text-[#EAD08B]"
                        : availableProductAlerts.length > 0
                          ? "bg-[#F4F9F6] text-[#2F5E43]"
                          : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {availableProductAlerts.length > 0 && (
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#2F5E43]" />
                    )}
                    {productAlerts.length}
                  </span>
                </button>
              </div>

              {/* Tab Content */}
              {wishlistSubTab === "notify" ? (
                productAlerts.length === 0 ? (
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <EmptyBlock
                      icon={Bell}
                      title="No restock alerts yet"
                      description="Tap Notify me on any Coming Soon or Out of Stock product and we will track it right here."
                      actionLabel="Browse products"
                      actionHref="/shop"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {productAlerts.map((alert) => {
                      const href = alert.slug ? `/products/${alert.slug}` : "/shop";
                      return (
                        <div
                          key={alert.id || alert.productId}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
                        >
                          <div className="flex items-start gap-3.5 p-4">
                            <Link
                              href={href}
                              className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F4F6FA]"
                            >
                              {alert.image ? (
                                <Image
                                  src={getCloudinaryUrl(alert.image, "thumb")}
                                  alt={alert.productName}
                                  fill
                                  sizes="64px"
                                  className="object-cover"
                                />
                              ) : (
                                <span className="flex size-full items-center justify-center text-[#94A3B8]">
                                  <Package className="size-5" />
                                </span>
                              )}
                            </Link>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={href}
                                className="line-clamp-2 font-display text-sm font-semibold leading-snug text-[#0D1A3D] hover:text-primary-600"
                              >
                                {alert.productName}
                              </Link>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {alert.isAvailable ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#CFE2D6] bg-[#F4F9F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#2F5E43]">
                                    <span className="size-1.5 rounded-full bg-[#2F5E43]" />
                                    Available now
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-2 py-0.5 text-[10.5px] font-semibold text-[#6B572B]">
                                    {alert.stockStatus || "Waiting for stock"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EEF2F7] bg-[#FAFBFD] px-4 py-2.5">
                            <Link
                              href={href}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold transition-colors ${
                                alert.isAvailable
                                  ? "bg-[#0D1A3D] text-white hover:bg-[#162857]"
                                  : "border border-[#DCE3EE] bg-white text-[#0D1A3D] hover:border-[#0D1A3D]"
                              }`}
                            >
                              <span>{alert.isAvailable ? "Order now" : "View product"}</span>
                              <ArrowRight className="size-3" />
                            </Link>

                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await removeAlertById(alert);
                                  toast.info(`Removed alert for ${alert.productName}`);
                                } catch (err) {
                                  toast.error(err?.message || "Could not remove alert.");
                                }
                              }}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#64748B] hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="size-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : wishlistSubTab === "saved" ? (
                wishlistProducts.length === 0 ? (
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <EmptyBlock
                      icon={Heart}
                      title="Your wishlist is empty"
                      description="Tap the heart icon on any product to save it here for quick restocking."
                      actionLabel="Browse products"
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
                    actionLabel="Browse products"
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
                  <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-primary-950">
                    Addresses
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Your default delivery address automatically pre-fills checkout.
                  </p>
                </div>
                {(showAddressForm || savedAddresses.length > 0) && (
                  <Button
                    type="button"
                    size="sm"
                    shape="pill"
                    onClick={() => setShowAddressForm((prev) => !prev)}
                    className="h-9 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                  >
                    <Plus className="size-3.5" />
                    <span>{showAddressForm ? "Close form" : "Add address"}</span>
                  </Button>
                )}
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
                      {savingAddress ? "Saving…" : "Save address"}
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
                !showAddressForm && (
                  <div className="rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                    <EmptyBlock
                      icon={MapPin}
                      title="No saved addresses yet"
                      description="Add your shop, warehouse, or home address to check out faster. Addresses used on dispatch or park orders are also saved automatically."
                      actionLabel="Add address"
                      actionIcon={Plus}
                      onAction={() => setShowAddressForm(true)}
                    />
                  </div>
                )
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {savedAddresses.map((addr, index) => (
                    <div
                      key={addr._id || addr.id || `${addr.street}-${index}`}
                      className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-gray-900">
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
                <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
                  {profileSubTab === "details" ? "Profile details" : "Password & security"}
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
                className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto overscroll-x-contain rounded-2xl border border-[#e3eaf4] bg-white p-1.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:inline-flex"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={profileSubTab === "details"}
                  onClick={() => setProfileSubTab("details")}
                  className={`inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all sm:h-9 sm:flex-none sm:px-4 ${
                    profileSubTab === "details"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <User className="size-3.5" aria-hidden="true" />
                  <span>Personal details</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={profileSubTab === "security"}
                  onClick={() => setProfileSubTab("security")}
                  className={`inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all sm:h-9 sm:flex-none sm:px-4 ${
                    profileSubTab === "security"
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-gray-600 hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                  }`}
                >
                  <KeyRound className="size-3.5" aria-hidden="true" />
                  <span>Password &amp; security</span>
                </button>
              </div>

              {profileSubTab === "details" ? (
                <div className="space-y-5">
                  {user && !user.emailVerified && (
                    <EmailVerificationBanner user={user} compact dismissible={false} />
                  )}
                  <div className="grid items-start gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-6 rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)] sm:p-7 lg:col-span-8"
                  >
                    <div className="border-b border-gray-100 pb-4">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Personal information
                      </h2>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Used to pre-fill checkout and label your receipts.
                      </p>
                    </div>

                    {/* Profile Image Uploader (max 3 MB, auto-upload to Cloudinary) */}
                    <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#E8EDF5] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
                      <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0D1A3D] text-white ring-2 ring-white shadow-sm">
                        {user?.avatarUrl ? (
                          <Image
                            src={getCloudinaryUrl(user.avatarUrl, "thumb")}
                            alt={user.name || "Profile photo"}
                            fill
                            unoptimized
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="font-display text-xl font-semibold">
                            {getInitials(user?.name)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <p className="text-sm font-semibold text-[#0D1A3D]">
                            Profile photo
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            JPG, PNG, or WebP up to {UPLOAD_LIMITS_MB.avatar} MB. Uploads automatically.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]">
                            <ImagePlus className="size-3.5" aria-hidden="true" />
                            <span>
                              {uploadingAvatar
                                ? "Uploading..."
                                : user?.avatarUrl
                                  ? "Replace photo"
                                  : "Upload photo"}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              disabled={uploadingAvatar}
                              onChange={handleAvatarSelect}
                              className="sr-only"
                            />
                          </label>
                          {user?.avatarUrl && (
                            <button
                              type="button"
                              disabled={uploadingAvatar}
                              onClick={() => void handleRemoveAvatar()}
                              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                        {uploadingAvatar && (
                          <UploadProgress
                            label="Profile photo"
                            value={avatarProgress}
                            onCancel={handleCancelAvatarUpload}
                            cancelLabel="Stop"
                          />
                        )}
                      </div>
                    </div>

                    {profileError && (
                      <FormAlert
                        variant="error"
                        message={profileError}
                        onClose={() => setProfileError("")}
                      />
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField id="pf-first" label="First name" required>
                        <Input
                          id="pf-first"
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, firstName: e.target.value }))
                          }
                          required
                        />
                      </FormField>
                      <FormField id="pf-last" label="Last name">
                        <Input
                          id="pf-last"
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, lastName: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="pf-phone" label="Phone number">
                        <PhoneInput
                          id="pf-phone"
                          value={profileForm.phone}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          placeholder="e.g. +234 906 465 7602"
                        />
                      </FormField>
                      <FormField id="pf-biz" label="Business name" hint="Optional">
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
                        {savingProfile ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>

                  <aside className="space-y-4 lg:col-span-4">
                    <section className="rounded-2xl border border-[#DCE4DF] bg-[#F4F7F5] p-5">
                      <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                        Account identity
                      </h2>
                      <dl className="mt-4 divide-y divide-[#DCE4DF] text-xs">
                        <div className="pb-3">
                          <dt className="text-xs font-medium text-[#4A6356]">
                            Member ID
                          </dt>
                          <dd className="mt-1 font-mono text-[13px] font-semibold text-[#0D1A3D]">
                            {memberCode}
                          </dd>
                        </div>
                        <div className="py-3">
                          <dt className="flex items-center justify-between gap-2 text-xs font-medium text-[#4A6356]">
                            <span>Registered email</span>
                            {user?.emailVerified ? (
                              <VerifiedBadge />
                            ) : (
                              <UnverifiedBadge />
                            )}
                          </dt>
                          <dd className="mt-1 break-all text-[12.5px] font-medium text-gray-800">
                            {user?.email || "-"}
                          </dd>
                        </div>
                        <div className="pt-3">
                          <dt className="text-xs font-medium text-[#4A6356]">
                            Account tier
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
                            Password &amp; security
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Update password or manage sessions
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
                    </button>

                    <RoleTierCard role={role} user={user} />
                  </aside>
                </div>
                </div>
              ) : (
                <div className="grid items-start gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <PasswordSecurityPanel
                      hasPassword={user?.hasPassword !== false}
                      onPasswordChanged={(nextUser) => {
                        if (nextUser) {
                          useSessionStore.setState({ user: nextUser });
                        }
                      }}
                    />
                  </div>

                  {/* Role & Safety Cards */}
                  <div className="space-y-4 lg:col-span-5">
                    <RoleTierCard role={role} user={user} />
                    <section className="rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)]">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Active sessions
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
                          <p className="text-xs font-medium text-[#8F6D1F]">
                            Account safety
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#5E5238]">
                            Humaiddan Stores will never ask for your password by phone, WhatsApp, or email.
                          </p>
                          <Link
                            href="/contact"
                            className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#DFC47B] bg-white px-3.5 py-1.5 text-[11.5px] font-semibold text-[#7A5B14] transition-colors hover:bg-[#FEF6DF]"
                          >
                            <span>Contact support</span>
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
                  <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
                    Notifications
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Real-time updates from your orders and your notification preferences.
                  </p>
                </div>
                <Link
                  href="/shipping"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F6FA]"
                >
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  <span>Shipping guide</span>
                </Link>
              </div>

              {availableProductAlerts.length > 0 && (
                <section className="overflow-hidden rounded-2xl border border-[#CFE2D6] bg-[#F4F9F6]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCECE2] px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 items-center justify-center rounded-xl bg-white text-[#2F5E43] ring-1 ring-[#CFE2D6]">
                        <Bell className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                          Back in stock &amp; available now
                        </h2>
                        <p className="text-[11.5px] text-[#3B5E4A]">
                          Items from your Notify list are ready to order.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishlistSubTab("notify");
                        setActiveTab("wishlist");
                      }}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#BCD6C6] bg-white px-3 text-[11px] font-semibold text-[#2F5E43] hover:border-[#2F5E43]"
                    >
                      <span>Open Notify list</span>
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                  <ul className="divide-y divide-[#DCECE2] bg-white/70">
                    {availableProductAlerts.map((alert) => (
                      <li key={alert.id || alert.productId}>
                        <Link
                          href={alert.slug ? `/products/${alert.slug}` : "/shop"}
                          className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white"
                        >
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-[#DCECE2] bg-white">
                            {alert.image ? (
                              <Image
                                src={getCloudinaryUrl(alert.image, "thumb")}
                                alt={alert.productName}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : (
                              <span className="flex size-full items-center justify-center text-[#94A3B8]">
                                <Package className="size-4" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                              {alert.productName}
                            </p>
                            <p className="text-[11px] text-[#2F5E43]">
                              Available now · Tap to view &amp; order
                            </p>
                          </div>
                          <ArrowRight className="size-4 shrink-0 text-[#2F5E43]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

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
                          Recent updates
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
                      actionLabel="Browse products"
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
                      Alert preferences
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
                </section>
              </div>
            </div>
          )}

          {/* ------------------------- PRIVACY & DATA ------------------------- */}
          {activeTab === "privacy" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
                  Privacy &amp; data
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your data rights, sessions, and explore all Humaiddan Stores policies.
                </p>
              </div>

              {/* NDPA Trust Hero Strip */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE4DF] bg-[#F4F7F5] p-6 sm:flex-row sm:items-center sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 ring-1 ring-[#D4DDD8]">
                    <ShieldCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="max-w-xl">
                    <p className="text-xs font-semibold text-[#1D5438]">
                      Data protection &amp; trust
                    </p>
                    <h2 className="mt-1 font-display text-lg font-semibold text-[#0D1A3D]">
                      You stay in control of your information
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A6356]">
                      We handle your account and order records under the Nigeria Data Protection Act 2023 (NDPA). Privacy requests are free and answered within 30 days.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-[#CDE0D5]">
                    <Check className="size-3" aria-hidden="true" />
                    <span>NDPA 2023 Aligned</span>
                  </span>
                  <span className="font-mono text-[10.5px] text-[#5B6F64]">
                    Member {memberCode}
                  </span>
                </div>
              </div>

              {/* Account Data Controls (2x2 Grid) */}
              <div>
                <h2 className="mb-3 text-xs font-medium text-[#4a607a]">
                  Your data controls
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Request your data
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
                        Delete your account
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
                      <span>Request deletion</span>
                    </a>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
                        <Bell className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Messages &amp; alerts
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
                      <span>Notification settings</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(13,26,61,0.05)]">
                    <div>
                      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                        <KeyRound className="size-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Active sessions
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
                <h2 className="mb-3 text-xs font-medium text-[#4a607a]">
                  Policies &amp; store guides
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    {
                      href: "/policies/privacy",
                      title: "Privacy policy",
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
                      title: "Cookie policy",
                      desc: "Essential storage, Google Analytics, and advertising measurement choices.",
                      icon: Eye,
                      tone: "bg-amber-50 text-[#9A7A2E]",
                    },
                    {
                      href: "/shipping",
                      title: "Shipping & Delivery",
                      desc: "Free Abule Egba pickup, Lagos riders, Tue & Fri park waybills, and exports.",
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
            </div>
          )}
        </main>
      </div>

      <OrderDetailsModal
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onDownloadReceipt={handleDownloadPdf}
        onDownloadInvoice={handleDownloadInvoice}
        canDownloadInvoice={canDownloadInvoice}
        onViewReceipt={handleViewReceipt}
        onReorder={handleReorder}
        onReorderItem={handleReorderItem}
        onLeaveReview={(item) => setReviewTarget(item)}
        reviewedKeys={reviewedKeys}
        downloadingPdfId={downloadingPdfId}
        openingReceiptId={openingReceiptId}
      />

      <LeaveReviewModal
        open={Boolean(reviewTarget)}
        product={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSubmitted={(key) => {
          if (!key) return;
          setReviewedKeys((prev) => {
            const next = new Set(prev);
            next.add(String(key));
            return next;
          });
        }}
        onRequestVerify={() => {
          setSelectedOrder(null);
          setActiveTab("profile");
          setProfileSubTab("details");
        }}
      />

      {/* Thumb-friendly Mobile & Tablet Bottom Navigation Bar (mirrors AdminShell) */}
      <nav
        data-bottom-nav
        aria-label="Quick account navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200/90 bg-white/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-14px_rgba(13,26,61,0.14)] lg:hidden print:hidden"
      >
        <div className="grid h-16 auto-cols-fr grid-flow-col items-center px-1">
          {[
            { id: "dashboard", label: "Home", icon: LayoutDashboard },
            {
              id: "orders",
              label: "Orders",
              icon: Package,
              badge:
                !loadingOrders && awaitingPaymentOrders.length > 0
                  ? awaitingPaymentOrders.length
                  : 0,
            },
            { id: "receipts", label: "Receipts", icon: Receipt },
            {
              id: "wishlist",
              label: "Wishlist",
              icon: Heart,
              badge: wishlistIds.length > 0 ? wishlistIds.length : 0,
            },
          ].map(({ id, label, icon: Icon, badge = 0 }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`flex h-full cursor-pointer touch-manipulation select-none flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-colors active:scale-[0.95] ${
                  active ? "text-[#0D1A3D]" : "text-gray-500"
                }`}
              >
                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-[#EEF2F9] text-[#0D1A3D]" : "text-gray-500"
                  }`}
                >
                  <Icon
                    className="size-4.5"
                    strokeWidth={active ? 2.2 : 1.8}
                    aria-hidden="true"
                  />
                  {badge > 0 && (
                    <span
                      aria-hidden="true"
                      className={`absolute right-1.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums ring-2 ring-white ${
                        id === "orders"
                          ? "bg-[#C9A24B] text-[#0D1A3D]"
                          : "bg-[#0D1A3D] text-white"
                      }`}
                    >
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open full account menu"
            aria-expanded={mobileMenuOpen}
            className="flex h-full cursor-pointer touch-manipulation select-none flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-gray-500 transition-colors active:scale-[0.95]"
          >
            <span className="flex h-7 w-11 items-center justify-center rounded-full text-gray-500">
              <Menu className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
