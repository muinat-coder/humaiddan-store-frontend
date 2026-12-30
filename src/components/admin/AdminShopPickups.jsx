"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  MapPin,
  Phone,
} from "lucide-react";
import { formatNaira, normalizeWhatsAppDigits } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  verified: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/15",
  "part payment": "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-600/15",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35",
  "refund pending": "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-500/35",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
};

const STATUS_STYLE = {
  "order placed": "text-[#8E6514] bg-[#FEF8EA] ring-[#E6CFA0]",
  confirmed: "text-[#0D1A3D] bg-[#EEF2FA] ring-[#D8E2F5]",
  packing: "text-[#22417E] bg-blue-50 ring-blue-200",
  dispatched: "text-sky-800 bg-sky-50 ring-sky-200",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShopPickups({
  shopPickups = null,
  loading = false,
  isStaff = false,
}) {
  const items = useMemo(
    () => (Array.isArray(shopPickups?.items) ? shopPickups.items : []),
    [shopPickups]
  );
  const counts = shopPickups?.counts || {
    today: 0,
    tomorrow: 0,
    overdue: 0,
    upcoming: 0,
    unscheduled: 0,
    total: 0,
  };

  const isWeekendNext =
    Boolean(shopPickups?.nextWorkDayKey) &&
    shopPickups.nextWorkDayKey !== shopPickups.tomorrowKey;

  const tomorrowCount = isWeekendNext
    ? items.filter(
        (i) =>
          i.bucket === "tomorrow" || i.pickupDateKey === shopPickups.nextWorkDayKey
      ).length
    : counts.tomorrow;
  const upcomingCount = counts.overdue + counts.upcoming;

  const [tab, setTab] = useState("today");
  const [userPickedTab, setUserPickedTab] = useState(false);

  // Pick the most useful tab automatically on first data load.
  useEffect(() => {
    if (!shopPickups || userPickedTab) return;
    if (counts.today > 0) setTab("today");
    else if (counts.overdue > 0) setTab("upcoming");
    else if (tomorrowCount > 0) setTab("tomorrow");
    else setTab("today");
  }, [shopPickups, counts.today, counts.overdue, tomorrowCount, userPickedTab]);

  const rows = useMemo(() => {
    if (tab === "today") return items.filter((i) => i.bucket === "today");
    if (tab === "tomorrow") {
      return items.filter(
        (i) =>
          i.bucket === "tomorrow" ||
          (isWeekendNext && i.pickupDateKey === shopPickups?.nextWorkDayKey)
      );
    }
    if (tab === "upcoming") {
      return items.filter((i) => i.bucket === "overdue" || i.bucket === "upcoming");
    }
    if (tab === "unscheduled") {
      return items.filter((i) => i.bucket === "unscheduled");
    }
    return items;
  }, [items, tab, isWeekendNext, shopPickups?.nextWorkDayKey]);

  const tabs = [
    { id: "today", label: "Today", count: counts.today },
    {
      id: "tomorrow",
      label: isWeekendNext
        ? `Next work day`
        : "Tomorrow",
      hint: isWeekendNext
        ? shopPickups?.nextWorkDayLabel
        : shopPickups?.tomorrowLabel,
      count: tomorrowCount,
    },
    { id: "upcoming", label: "Upcoming", count: upcomingCount },
    { id: "unscheduled", label: "No date", count: counts.unscheduled },
  ];

  // Calm compact state when loading is done and no pickups exist at all.
  if (!loading && shopPickups && counts.total === 0) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
            <MapPin className="size-4" strokeWidth={1.85} />
          </span>
          <p className="text-xs font-medium text-[#475569]">
            <strong className="font-semibold text-[#0D1A3D]">Shop Pickups:</strong>{" "}
            No active pickup orders scheduled yet.
          </p>
        </div>
        <Link
          href="/admin/orders/shipping"
          className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-3.5 text-[11px] font-semibold text-[#1D4ED8] transition-colors active:scale-[0.98] hover:border-[#93C5FD] hover:bg-[#DBEAFE] hover:text-[#1E40AF]"
        >
          <span>Open Shipping</span>
          <ArrowRight className="size-3" />
        </Link>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
      {/* Header + Tabs */}
      <div className="flex flex-col gap-3 border-b border-[#EDF1F7] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/75">
            <MapPin className="size-4" strokeWidth={1.85} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                Shop Pickups
              </h2>
              {counts.overdue > 0 && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200">
                  {counts.overdue} overdue
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Abule Egba pickups ready to prepare for today and tomorrow
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <div
            role="tablist"
            aria-label="Shop pickup schedule"
            className="no-scrollbar flex w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-1 sm:w-auto sm:flex-wrap sm:overflow-visible sm:rounded-full"
          >
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={t.hint ? `${t.label} (${t.hint})` : t.label}
                  onClick={() => {
                    setUserPickedTab(true);
                    setTab(t.id);
                  }}
                  className={`inline-flex h-9 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] sm:h-7 sm:rounded-full sm:text-[11px] ${
                    active
                      ? "bg-[#0D1A3D] text-white shadow-2xs"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-[1px] text-[10px] font-bold leading-none tabular-nums ${
                      active
                        ? "bg-white/20 text-[#EAD08B]"
                        : t.id === "today" && t.count > 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-white text-[#64748B]"
                    }`}
                  >
                    {loading && !shopPickups ? "-" : t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <Link
            href="/admin/orders/shipping"
            className="hidden h-8.5 items-center gap-1.5 rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-3.5 text-xs font-semibold text-[#1D4ED8] transition-colors active:scale-[0.98] hover:border-[#93C5FD] hover:bg-[#DBEAFE] hover:text-[#1E40AF] sm:inline-flex"
          >
            <span>Shipping queue</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Body */}
      {loading && !shopPickups ? (
        <div className="space-y-3 px-5 py-4 sm:px-6" aria-busy="true">
          {[0, 1].map((idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3">
                <div className="size-9 animate-pulse rounded-full bg-[#E9EEF5]" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-[#E9EEF5]" />
                  <div className="h-3 w-24 animate-pulse rounded bg-[#F1F5FA]" />
                </div>
              </div>
              <div className="h-6 w-24 animate-pulse rounded-full bg-[#F1F5FA]" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-[#64748B] sm:px-6">
          <p className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-[#94A3B8]" />
            <span>
              {tab === "today"
                ? "No shop pickups scheduled for today."
                : tab === "tomorrow"
                  ? `No shop pickups scheduled for ${
                      isWeekendNext
                        ? shopPickups?.nextWorkDayLabel || "the next work day"
                        : shopPickups?.tomorrowLabel || "tomorrow"
                    }.`
                  : tab === "upcoming"
                    ? "No later scheduled pickups."
                    : "Every active pickup has a scheduled date."}
            </span>
          </p>
          {upcomingCount > 0 && tab !== "upcoming" && (
            <button
              type="button"
              onClick={() => {
                setUserPickedTab(true);
                setTab("upcoming");
              }}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0D1A3D] underline decoration-[#CBD5E1] underline-offset-4 hover:decoration-[#0D1A3D]"
            >
              <span>See {upcomingCount} upcoming</span>
              <ArrowRight className="size-3" />
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E5EBF3] bg-[#F8FAFC] text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84]">
                  <th className="py-2.5 pl-4 pr-2 xl:pl-6 xl:pr-3">Customer</th>
                  <th className="px-2 py-2.5 xl:px-3">Contact</th>
                  <th className="px-2 py-2.5 xl:px-3">Pickup Day</th>
                  <th className="px-2 py-2.5 xl:px-3">Items &amp; Total</th>
                  <th className="px-2 py-2.5 xl:px-3">Payment</th>
                  <th className="px-2 py-2.5 xl:px-3">Status</th>
                  <th className="py-2.5 pl-2 pr-4 text-right xl:pl-3 xl:pr-6">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F7]">
                {rows.map((p) => {
                  const waDigits = normalizeWhatsAppDigits(p.phone);
                  const payKey = String(p.paymentStatus || "").toLowerCase();
                  const payClass =
                    PAYMENT_PILL[payKey] ||
                    "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200";
                  const normalizedStatus = normalizeOrderStatus(p.status);
                  const statusClass =
                    STATUS_STYLE[normalizedStatus.toLowerCase()] ||
                    "text-slate-700 bg-slate-100 ring-slate-200";
                  const isPaid = payKey === "paid";

                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-[#F5F8FD]"
                    >
                      <td className="py-2.5 pl-4 pr-2 xl:py-3 xl:pl-6 xl:pr-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] font-display text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-[#DCE3EE]">
                            {getInitials(p.customerName)}
                          </span>
                          <div className="min-w-0">
                            {p.userId && !isStaff ? (
                              <Link
                                href={`/admin/customers/${encodeURIComponent(p.userId)}`}
                                title={`View ${p.customerName}'s profile`}
                                className="block truncate text-[13px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline"
                              >
                                {p.customerName}
                              </Link>
                            ) : (
                              <Link
                                href={`/admin/orders/${encodeURIComponent(p.id)}`}
                                className="block truncate text-[13px] font-semibold text-[#0D1A3D] underline-offset-2 hover:text-[#1E3A8A] hover:underline"
                              >
                                {p.customerName}
                              </Link>
                            )}
                            <Link
                              href={`/admin/orders/${encodeURIComponent(p.id)}`}
                              className="font-mono text-[11px] font-medium text-[#5B6C84] hover:text-[#0D1A3D] hover:underline"
                            >
                              {p.id}
                            </Link>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-2 py-2.5 xl:px-3 xl:py-3">
                        <div className="flex items-center gap-1.5">
                          {p.phone ? (
                            <a
                              href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                            >
                              <Phone className="size-3 text-[#64748B]" />
                              <span>{p.phone}</span>
                            </a>
                          ) : (
                            <span className="text-[#94A3B8]">-</span>
                          )}
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`WhatsApp ${p.customerName}`}
                              className="inline-flex size-7 items-center justify-center rounded-full border border-[#BBF7D0] bg-[#F3FCF6] text-[#166534] hover:bg-[#DCFCE7]"
                            >
                              <WhatsAppIcon className="size-3.5" />
                            </a>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-2 py-2.5 xl:px-3 xl:py-3">
                        {p.bucket === "overdue" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                            Overdue · {p.pickupDateLabel}
                          </span>
                        ) : p.bucket === "today" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            Today
                          </span>
                        ) : p.bucket === "tomorrow" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF8F1] px-2 py-0.5 text-[11px] font-semibold text-[#6B572B] ring-1 ring-inset ring-[#E9DEC0]">
                            Tomorrow · {p.pickupDateLabel}
                          </span>
                        ) : p.pickupDateLabel ? (
                          <span className="font-medium text-[#334155]">
                            {p.pickupDateLabel}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">No date set</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-2 py-2.5 xl:px-3 xl:py-3">
                        <p className="font-display text-[13px] font-semibold text-[#0D1A3D]">
                          {formatNaira(p.total)}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {p.totalBundles} {p.totalBundles === 1 ? "item" : "items"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-2 py-2.5 xl:px-3 xl:py-3">
                        <Link
                          href={`/admin/payments/${encodeURIComponent(p.id)}`}
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold hover:opacity-85 ${payClass}`}
                        >
                          {isPaid ? "Paid" : p.paymentStatus}
                        </Link>
                        {!isPaid && p.balanceDue > 0 && (
                          <p className="mt-0.5 pl-1 text-[10px] font-medium text-[#8E6514]">
                            Due {formatNaira(p.balanceDue)}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-2 py-2.5 xl:px-3 xl:py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusClass}`}
                        >
                          {normalizedStatus === "Dispatched"
                            ? "Ready / Shipping"
                            : normalizedStatus}
                        </span>
                      </td>

                      <td className="whitespace-nowrap py-2.5 pl-2 pr-4 text-right xl:py-3 xl:pl-3 xl:pr-6">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(p.id)}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                        >
                          <span>View</span>
                          <ChevronRight className="size-3" />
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
            {rows.map((p) => {
              const waDigits = normalizeWhatsAppDigits(p.phone);
              const payKey = String(p.paymentStatus || "").toLowerCase();
              const payClass =
                PAYMENT_PILL[payKey] ||
                "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200";
              return (
                <li key={p.id} className="space-y-2.5 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/admin/orders/${encodeURIComponent(p.id)}`}
                      className="min-w-0"
                    >
                      <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                        {p.customerName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                        {p.id} · {p.pickupDateLabel || "No date set"}
                      </p>
                    </Link>
                    <p className="shrink-0 font-display text-[13.5px] font-bold text-[#0D1A3D] tabular-nums">
                      {formatNaira(p.total)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/admin/payments/${encodeURIComponent(p.id)}`}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${payClass}`}
                    >
                      {p.paymentStatus}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      {p.phone && (
                        <a
                          href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                        >
                          <Phone className="size-3 text-[#64748B]" />
                          <span>Call</span>
                        </a>
                      )}
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex size-8 items-center justify-center rounded-full border border-[#BBF7D0] bg-[#F3FCF6] text-[#166534]"
                        >
                          <WhatsAppIcon className="size-3.5" />
                        </a>
                      )}
                    </div>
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
