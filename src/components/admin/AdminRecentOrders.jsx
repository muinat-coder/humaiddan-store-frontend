"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bike,
  ChevronRight,
  MapPin,
  Paperclip,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { formatNaira, formatRelativeTime } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { getOrderSourceMeta } from "@/components/shared/OrderSourceBadge";

const BUYER_ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Distributor Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
  admin: "Admin",
  guest: "Guest",
};

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 hover:ring-emerald-600/35",
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 hover:ring-emerald-600/35",
  verified: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/15 hover:ring-sky-600/35",
  "part payment": "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-600/15 hover:ring-indigo-600/35",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35 hover:ring-[#D9A73A]/60",
  pending: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35 hover:ring-[#D9A73A]/60",
  "refund pending":
    "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-500/35 hover:ring-amber-600/55",
  "partially refunded":
    "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-500/35 hover:ring-orange-600/55",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15 hover:ring-rose-600/35",
  refunded: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15 hover:ring-rose-600/35",
  cancelled: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/80 hover:ring-slate-400",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  confirmed: "bg-emerald-500",
  verified: "bg-sky-500",
  "part payment": "bg-indigo-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  "refund pending": "bg-amber-500",
  "partially refunded": "bg-orange-500",
  rejected: "bg-rose-500",
  refunded: "bg-rose-500",
  cancelled: "bg-slate-400",
};

const FULFILLMENT_STEPS = [
  { key: "Order Placed", step: 1, color: "bg-amber-500", text: "text-[#8E6514]" },
  { key: "Confirmed", step: 2, color: "bg-[#0D1A3D]", text: "text-[#0D1A3D]" },
  { key: "Packing", step: 3, color: "bg-[#3B5BA9]", text: "text-[#22417E]" },
  { key: "Dispatched", step: 4, color: "bg-sky-500", text: "text-sky-700" },
  { key: "Delivered", step: 5, color: "bg-emerald-500", text: "text-emerald-700" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function getLatestActivity(order) {
  const acts = Array.isArray(order?.activities) ? order.activities : [];
  if (acts.length > 0) {
    const sorted = [...acts].sort(
      (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
    );
    const latest = sorted[0];
    if (latest?.title) {
      return {
        title: latest.title,
        at: latest.createdAt || order.updatedAt || order.createdAt || "",
        actor: latest.actorName || "",
      };
    }
  }
  const sourceMeta = getOrderSourceMeta(order?.source);
  const status = normalizeOrderStatus(order?.status);
  if (status === "Cancelled") {
    return {
      title: "Order cancelled",
      at: order?.updatedAt || order?.createdAt || "",
      actor: "",
    };
  }
  if (order?.shippedAt) {
    return {
      title: "Moved to Shipping",
      at: order.shippedAt,
      actor: "",
    };
  }
  if (order?.paidAt) {
    return {
      title: "Payment confirmed",
      at: order.paidAt,
      actor: "",
    };
  }
  return {
    title: `Placed via ${sourceMeta.label}`,
    at: order?.createdAt || "",
    actor: "",
  };
}

function AdminDeliveryCell({ order }) {
  const method = order?.deliveryMethod;
  const park = order?.shippingAddress?.preferredPark || "";
  const city = order?.shippingAddress?.city || order?.shippingAddress?.state || "";
  let Icon = MapPin;
  let iconClass = "bg-emerald-50 text-emerald-700";
  let title = "Shop pickup";
  let subtitle = "Abule Egba";

  if (method === "park") {
    Icon = Truck;
    iconClass = "bg-[#FEF8EA] text-[#9A7218]";
    title = "Park delivery";
    subtitle = park || city || "Tue & Fri";
  } else if (method === "dispatch") {
    Icon = Bike;
    iconClass = "bg-sky-50 text-sky-700";
    title = "Lagos rider";
    subtitle = city || "Doorstep";
  } else if (order?.shippingZone) {
    Icon = Truck;
    iconClass = "bg-[#EEF2F7] text-[#5B6C84]";
    title = order.shippingZone;
    subtitle = "";
  }

  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[13px] font-medium text-[#0D1A3D]">{title}</p>
        {subtitle && <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{subtitle}</p>}
      </div>
    </div>
  );
}

function AdminFulfillmentCell({ status, latest }) {
  const normalized = normalizeOrderStatus(status);
  if (normalized.toLowerCase() === "cancelled") {
    return (
      <div className="min-w-0 xl:min-w-[126px]">
        <p className="text-[12px] font-semibold text-rose-600 xl:text-[12.5px]">Cancelled</p>
        <div className="mt-1.5 h-1 w-full rounded-full bg-rose-200/80" aria-hidden="true" />
        {latest?.title && (
          <p className="mt-1.5 truncate text-[10.5px] text-[#64748B]" title={latest.title}>
            {latest.title}
          </p>
        )}
      </div>
    );
  }
  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === normalized.toLowerCase()) ||
    FULFILLMENT_STEPS[0];
  return (
    <div className="min-w-0 max-w-[168px] xl:min-w-[126px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-[12.5px] font-semibold leading-none ${meta.text}`}>
          {meta.key === "Dispatched" ? "Shipping" : meta.key}
        </span>
        <span className="text-[10px] font-medium text-[#94A3B8] tabular-nums">
          {meta.step}/5
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-1 rounded-full ${n <= meta.step ? meta.color : "bg-[#E2E8F0]"}`}
          />
        ))}
      </div>
      {latest?.title && (
        <p
          className="mt-1.5 flex items-center gap-1 truncate text-[10.5px] text-[#64748B]"
          title={`${latest.title}${latest.at ? ` (${formatRelativeTime(latest.at)})` : ""}`}
        >
          <Activity className="size-2.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
          <span className="truncate">{latest.title}</span>
        </p>
      )}
    </div>
  );
}

function PaymentStatusLink({ order }) {
  const label = order?.paymentStatus || "Awaiting Verification";
  const key = String(label).toLowerCase();
  const pill =
    PAYMENT_PILL[key] ||
    "bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/15 hover:ring-gray-400";
  const dot = PAYMENT_DOT[key] || "bg-gray-400";
  const hasReceipt = Boolean(order?.receipt?.publicId);
  const showBalance =
    key === "part payment" && Number(order?.balanceDue) > 0;

  return (
    <div className="flex flex-col items-start gap-1">
      <Link
        href={`/admin/payments/${encodeURIComponent(order.id)}`}
        title={`Open payment details for ${order.id}`}
        className={`inline-flex min-h-[28px] max-w-full touch-manipulation items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10.5px] font-medium leading-none transition-shadow sm:min-h-0 xl:gap-1.5 xl:px-2.5 xl:text-[11.5px] ${pill}`}
      >
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span className="truncate">
          {key === "awaiting verification" ? (
            <>
              Awaiting<span className="hidden xl:inline"> Verification</span>
            </>
          ) : (
            label
          )}
        </span>
      </Link>
      {showBalance && (
        <span className="pl-1 text-[10.5px] font-semibold text-indigo-700 tabular-nums">
          Due {formatNaira(order.balanceDue)}
        </span>
      )}
      {key === "awaiting verification" && hasReceipt && (
        <span className="inline-flex items-center gap-1 pl-1 text-[10.5px] font-medium text-[#8E6514]">
          <Paperclip className="size-2.5" aria-hidden="true" />
          Receipt uploaded
        </span>
      )}
    </div>
  );
}

export function AdminRecentOrders({
  orders = [],
  loading = false,
  isStaff = false,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
      <div
        data-staff-card-header
        className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F7] px-4 py-3.5 sm:px-6 sm:py-4.5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-[#E3EAF4]">
            <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D] sm:text-[16.5px]">
              Recent orders
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] sm:text-[12.5px]">
              Latest orders with live payment status, channel, and last activity
            </p>
          </div>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color,transform] active:scale-[0.97] hover:border-[#0D1A3D] hover:bg-[#F7F9FC] sm:h-8.5"
        >
          <span>View all orders</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {loading && orders.length === 0 ? (
        <div className="divide-y divide-[#EDF1F7] px-5 py-2 sm:px-6" aria-busy="true">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <div className="size-11 animate-pulse rounded-xl bg-[#E9EEF5]" />
                <div className="space-y-2">
                  <div className="h-3.5 w-28 animate-pulse rounded bg-[#E9EEF5]" />
                  <div className="h-3 w-40 animate-pulse rounded bg-[#F1F5FA]" />
                </div>
              </div>
              <div className="hidden h-6 w-28 animate-pulse rounded-full bg-[#F1F5FA] sm:block" />
              <div className="h-4 w-20 animate-pulse rounded bg-[#E9EEF5]" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-[#64748B]">
          No orders placed yet.
        </p>
      ) : (
        <>
          {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                  <th className="w-[22%] whitespace-nowrap py-2.5 pl-4 pr-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-6 xl:pr-3 xl:text-[11px] xl:tracking-[0.09em]">
                    Order
                  </th>
                  <th className="w-[18%] whitespace-nowrap px-1.5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3.5 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                    Customer
                  </th>
                  <th className="hidden whitespace-nowrap px-2.5 py-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] xl:table-cell xl:px-3.5 xl:py-3.5">
                    Delivery
                  </th>
                  <th className="w-[18%] whitespace-nowrap px-1.5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3.5 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                    Payment
                  </th>
                  <th className="w-[17%] whitespace-nowrap px-1.5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3.5 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                    Fulfillment
                  </th>
                  <th className="w-[14%] whitespace-nowrap px-1.5 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3.5 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                    Total
                  </th>
                  <th className="w-[11%] py-2.5 pl-1 pr-3 text-right xl:w-auto xl:py-3.5 xl:pl-3 xl:pr-6">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EEF5]">
                {orders.map((o) => {
                  const items = Array.isArray(o.items) ? o.items : [];
                  const sourceMeta = getOrderSourceMeta(o.source);
                  const latest = getLatestActivity(o);
                  const itemCount = items.length || Number(o.totalBundles) || 0;
                  const typeLabel =
                    BUYER_ROLE_LABELS[o.customerType] ||
                    String(o.customerType || "Guest").replaceAll("_", " ");
                  return (
                    <tr
                      key={o.id}
                      className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                    >
                      <td className="py-2.5 pl-4 pr-1.5 align-middle xl:py-4 xl:pl-6 xl:pr-3">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="hidden xl:block">
                            <OrderThumbStack items={items} size="md" fixedWidth />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1 xl:gap-1.5">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(o.id)}`}
                                className="truncate font-mono text-[12px] font-semibold tracking-[-0.01em] text-[#0D1A3D] hover:underline xl:text-[13px]"
                              >
                                {o.id}
                              </Link>
                              <span
                                className={`inline-flex shrink-0 items-center rounded-full px-1.5 py-[2px] text-[9px] font-semibold leading-none ring-1 ring-inset xl:text-[9.5px] ${sourceMeta.pillClass}`}
                              >
                                {sourceMeta.label}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-[#64748B] xl:text-xs">
                              {itemCount} {itemCount === 1 ? "item" : "items"}
                              <span className="hidden xl:inline">
                                {o.totalPieces > 0 ? ` · ${o.totalPieces} pcs` : ""}
                              </span>
                            </p>
                            {o.createdAt && (
                              <p className="mt-0.5 truncate text-[10.5px] font-medium text-[#64748B] xl:text-[11px]">
                                <span>{formatShortDate(o.createdAt)}</span>
                                <span className="mx-1 text-[#CBD5E1]">·</span>
                                <span className="font-semibold text-[#8C6A1D]">
                                  {formatRelativeTime(o.createdAt)}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-1.5 py-2.5 align-middle xl:whitespace-nowrap xl:px-3.5 xl:py-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] font-display text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-[#DCE3EE] xl:flex">
                            {getInitials(o.customerName)}
                          </span>
                          <div className="min-w-0 leading-tight">
                            {o.userId && !isStaff ? (
                              <Link
                                href={`/admin/customers/${encodeURIComponent(o.userId)}`}
                                title={`View ${o.customerName}'s profile`}
                                className="block truncate text-[12px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline xl:text-[13px]"
                              >
                                {o.customerName}
                              </Link>
                            ) : (
                              <Link
                                href={`/admin/orders/${encodeURIComponent(o.id)}`}
                                className="block truncate text-[12px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline xl:text-[13px]"
                              >
                                {o.customerName}
                              </Link>
                            )}
                            <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-[11px]">
                              {typeLabel}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap px-2.5 py-3 align-middle xl:table-cell xl:px-3.5 xl:py-4">
                        <AdminDeliveryCell order={o} />
                      </td>
                      <td className="px-1.5 py-2.5 align-middle xl:whitespace-nowrap xl:px-3.5 xl:py-4">
                        <PaymentStatusLink order={o} />
                      </td>
                      <td className="px-1.5 py-2.5 align-middle xl:px-3.5 xl:py-4">
                        <AdminFulfillmentCell status={o.status} latest={latest} />
                      </td>
                      <td className="whitespace-nowrap px-1.5 py-2.5 text-right align-middle font-display text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D] xl:px-3.5 xl:py-4 xl:text-[14.5px]">
                        {formatNaira(o.total || 0)}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-1 pr-3 text-right align-middle xl:py-4 xl:pl-3 xl:pr-6">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(o.id)}`}
                          aria-label={`View order ${o.id}`}
                          className="inline-flex touch-manipulation select-none items-center gap-0.5 rounded-full border border-[#DCE3EE] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#0D1A3D] shadow-2xs transition-colors duration-150 active:scale-[0.97] group-hover:border-[#0D1A3D] group-hover:bg-[#0D1A3D] group-hover:text-white xl:gap-1 xl:px-3.5 xl:text-xs"
                        >
                          <span>View</span>
                          <ChevronRight className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <ul className="divide-y divide-[#EDF1F7] md:hidden">
            {orders.map((o) => {
              const items = Array.isArray(o.items) ? o.items : [];
              const sourceMeta = getOrderSourceMeta(o.source);
              const latest = getLatestActivity(o);
              const orderHref = `/admin/orders/${encodeURIComponent(o.id)}`;
              return (
                <li key={o.id} className="space-y-3 bg-white px-4 py-4">
                  <Link href={orderHref} className="flex items-start gap-3">
                    <OrderThumbStack items={items} size="md" fixedWidth />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-mono text-[13px] font-semibold text-[#0D1A3D] underline-offset-2 hover:underline">
                            {o.id}
                          </p>
                          <span
                            className={`inline-flex items-center rounded-full px-1.5 py-[1px] text-[9px] font-semibold leading-none ring-1 ring-inset ${sourceMeta.pillClass}`}
                          >
                            {sourceMeta.label}
                          </span>
                        </div>
                        <p className="font-display text-[14.5px] font-semibold text-[#0D1A3D] tabular-nums">
                          {formatNaira(o.total || 0)}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#64748B]">
                        {o.customerName}
                        {o.createdAt ? ` · ${formatShortDate(o.createdAt)}` : ""}
                      </p>
                      {o.createdAt && (
                        <p className="mt-0.5 text-[11px] font-semibold text-[#8C6A1D]">
                          {formatRelativeTime(o.createdAt)}
                        </p>
                      )}
                    </div>
                  </Link>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
                    <AdminDeliveryCell order={o} />
                    <PaymentStatusLink order={o} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <AdminFulfillmentCell status={o.status} latest={latest} />
                    <Link
                      href={orderHref}
                      className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] active:scale-[0.97]"
                    >
                      <span>View</span>
                      <ChevronRight className="size-3.5" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
