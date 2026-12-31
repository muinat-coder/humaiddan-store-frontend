"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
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

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  verified: "bg-sky-500",
  "part payment": "bg-indigo-500",
  "awaiting verification": "bg-amber-500",
  "refund pending": "bg-amber-500",
  rejected: "bg-rose-500",
};

const STATUS_STYLE = {
  "order placed": "text-[#8E6514] bg-[#FEF8EA] ring-[#E6CFA0]",
  confirmed: "text-[#0D1A3D] bg-[#EEF2FA] ring-[#D8E2F5]",
  packing: "text-[#22417E] bg-blue-50 ring-blue-200",
  dispatched: "text-sky-800 bg-sky-50 ring-sky-200",
};

const CARD_TONE = {
  overdue:
    "border-rose-200/80 bg-rose-50/25 hover:border-rose-300 hover:bg-[#FFF5F6]",
  today:
    "border-emerald-200/75 bg-emerald-50/20 hover:border-emerald-300 hover:bg-emerald-50/40",
  tomorrow:
    "border-[#E9DEC0] bg-[#FCFBF6] hover:border-[#D7C089] hover:bg-[#FAF6EA]",
  upcoming:
    "border-[#E5ECF5] bg-[#FAFBFD] hover:border-[#CBD7E8] hover:bg-white",
  unscheduled:
    "border-[#E5ECF5] bg-[#FAFBFD] hover:border-[#CBD7E8] hover:bg-white",
};

const AVATAR_TONE = {
  overdue: "bg-rose-100/80 text-rose-800 ring-rose-200/80",
  today: "bg-emerald-100/75 text-emerald-800 ring-emerald-200/80",
  tomorrow: "bg-[#F5EBD1] text-[#6B572B] ring-[#E6D4A8]",
  upcoming: "bg-[#EEF1F7] text-[#0D1A3D] ring-[#DCE3EE]",
  unscheduled: "bg-[#EEF1F7] text-[#475569] ring-[#DCE3EE]",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function PickupDayBadge({ item }) {
  if (item.bucket === "overdue") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-rose-100/90 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
        <Clock className="size-2.5 shrink-0" aria-hidden="true" />
        <span>Overdue{item.pickupDateLabel ? ` · ${item.pickupDateLabel}` : ""}</span>
      </span>
    );
  }
  if (item.bucket === "today") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-100/85 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
        <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        <span>Today</span>
      </span>
    );
  }
  if (item.bucket === "tomorrow") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#F5EBD1] px-2 py-0.5 text-[10.5px] font-semibold text-[#6B572B] ring-1 ring-inset ring-[#E6D4A8]">
        <span>Tomorrow{item.pickupDateLabel ? ` · ${item.pickupDateLabel}` : ""}</span>
      </span>
    );
  }
  if (item.pickupDateLabel) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#334155] ring-1 ring-inset ring-[#DCE3EE]">
        <CalendarDays className="size-2.5 shrink-0 text-[#64748B]" aria-hidden="true" />
        <span>{item.pickupDateLabel}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#64748B] ring-1 ring-inset ring-[#DCE3EE]">
      No date set
    </span>
  );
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
      label: isWeekendNext ? "Next work day" : "Tomorrow",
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
      <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        <div
          data-staff-card-header
          className="flex items-start justify-between gap-3 border-b border-[#EDF1F7] px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/75">
              <MapPin className="size-4" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D] sm:text-[16px]">
                Shop Pickups
              </h2>
              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                Abule Egba pickups ready to prepare
              </p>
            </div>
          </div>
          <Link
            href="/admin/orders/shipping"
            className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-3 text-[11.5px] font-semibold text-[#1D4ED8] transition-colors active:scale-[0.97] hover:border-[#93C5FD] hover:bg-[#DBEAFE] hover:text-[#1E40AF] sm:h-8.5 sm:px-3.5"
          >
            <span>Shipping queue</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#64748B] ring-1 ring-inset ring-[#E3EAF4]">
            <CalendarDays className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3.5 font-display text-[15px] font-semibold text-[#0D1A3D]">
            No active pickups scheduled
          </p>
          <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#64748B]">
            Abule Egba shop pickup orders for today and upcoming days will appear here.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
      {/* Header + Segmented Tabs */}
      <div
        data-staff-card-header
        className="flex flex-col gap-3 border-b border-[#EDF1F7] px-4 py-3.5 sm:px-5 sm:py-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/75">
              <MapPin className="size-4" strokeWidth={1.85} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D] sm:text-[16px]">
                  Shop Pickups
                </h2>
                {counts.overdue > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-200 tabular-nums">
                    {counts.overdue} overdue
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                Abule Egba pickups ready to prepare
              </p>
            </div>
          </div>

          <Link
            href="/admin/orders/shipping"
            className="inline-flex h-9 shrink-0 touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-3 text-[11.5px] font-semibold text-[#1D4ED8] transition-colors active:scale-[0.97] hover:border-[#93C5FD] hover:bg-[#DBEAFE] hover:text-[#1E40AF] sm:h-8.5 sm:px-3.5"
          >
            <span>Shipping queue</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Full-width balanced segmented tab control */}
        <div
          role="tablist"
          aria-label="Shop pickup schedule"
          data-pickup-tablist
          className="no-scrollbar flex w-full touch-pan-x snap-x snap-mandatory flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-[#E3EAF4] bg-[#F4F7FB] p-1 sm:grid sm:grid-cols-4 sm:overflow-visible"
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
                className={`inline-flex h-9 shrink-0 snap-start cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-[color,background-color,box-shadow,transform] active:scale-[0.98] sm:h-8 sm:px-2 ${
                  active
                    ? "bg-[#0D1A3D] text-white shadow-[0_1px_4px_rgba(13,26,61,0.18)]"
                    : "text-[#5B6C84] hover:bg-white/70 hover:text-[#0D1A3D]"
                }`}
              >
                <span className="truncate">{t.label}</span>
                <span
                  className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums ${
                    active
                      ? "bg-white/20 text-[#EAD08B]"
                      : t.id === "today" && t.count > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : t.id === "upcoming" && counts.overdue > 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-white text-[#64748B] ring-1 ring-inset ring-[#E2E8F0]"
                  }`}
                >
                  {loading && !shopPickups ? "-" : t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body: Unified Card Queue (matches Inventory Alerts visual language) */}
      {loading && !shopPickups ? (
        <div className="space-y-2.5 p-3.5 sm:p-4" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="space-y-3 rounded-xl border border-[#EDF1F7] p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-10 animate-pulse rounded-xl bg-[#E9EEF5]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 animate-pulse rounded bg-[#E9EEF5]" />
                    <div className="h-2.5 w-44 animate-pulse rounded bg-[#F1F5FA]" />
                  </div>
                </div>
                <div className="space-y-1.5 text-right">
                  <div className="ml-auto h-4 w-20 animate-pulse rounded bg-[#E9EEF5]" />
                  <div className="ml-auto h-4 w-16 animate-pulse rounded-full bg-[#F1F5FA]" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-2.5">
                <div className="h-5 w-28 animate-pulse rounded-full bg-[#F1F5FA]" />
                <div className="flex gap-1.5">
                  <div className="h-8 w-16 animate-pulse rounded-full bg-[#F1F5FA]" />
                  <div className="h-8 w-16 animate-pulse rounded-full bg-[#F1F5FA]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-1 flex-wrap items-center justify-between gap-3 px-4 py-6 sm:flex-col sm:justify-center sm:px-6 sm:py-10 sm:text-center">
          <div className="flex items-center gap-3 sm:flex-col">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#64748B] ring-1 ring-inset ring-[#E3EAF4] sm:size-11">
              <CalendarDays className="size-4 sm:size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-[#0D1A3D] sm:font-display sm:text-[15px]">
                {tab === "today"
                  ? "All clear for today"
                  : tab === "tomorrow"
                    ? `No pickups for ${
                        isWeekendNext
                          ? shopPickups?.nextWorkDayLabel || "the next work day"
                          : shopPickups?.tomorrowLabel || "tomorrow"
                      }`
                    : tab === "upcoming"
                      ? "No later scheduled pickups"
                      : "All pickups have a date"}
              </p>
              <p className="mt-0.5 max-w-[260px] text-xs leading-relaxed text-[#64748B]">
                {tab === "today"
                  ? "No active Abule Egba pickups scheduled for today."
                  : tab === "unscheduled"
                    ? "Every active pickup order has a pickup day assigned."
                    : "New scheduled pickups will appear here automatically."}
              </p>
            </div>
          </div>

          {upcomingCount > 0 && tab !== "upcoming" && (
            <button
              type="button"
              onClick={() => {
                setUserPickedTab(true);
                setTab("upcoming");
              }}
              className="inline-flex h-9 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.97] hover:border-[#0D1A3D]"
            >
              <span>See {upcomingCount} upcoming</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <ul className="flex-1 space-y-2.5 p-3.5 sm:p-4 xl:max-h-[438px] xl:overflow-y-auto xl:overscroll-contain">
          {rows.map((p) => {
            const waDigits = normalizeWhatsAppDigits(p.phone);
            const payKey = String(p.paymentStatus || "").toLowerCase();
            const payClass =
              PAYMENT_PILL[payKey] ||
              "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200";
            const payDot = PAYMENT_DOT[payKey] || "bg-slate-400";
            const normalizedStatus = normalizeOrderStatus(p.status);
            const statusClass =
              STATUS_STYLE[normalizedStatus.toLowerCase()] ||
              "text-slate-700 bg-slate-100 ring-slate-200";
            const isPaid = payKey === "paid";
            const orderHref = `/admin/orders/${encodeURIComponent(p.id)}`;
            const customerHref =
              p.userId && !isStaff
                ? `/admin/customers/${encodeURIComponent(p.userId)}`
                : orderHref;
            const toneKey = CARD_TONE[p.bucket] ? p.bucket : "upcoming";

            return (
              <li key={p.id}>
                <article
                  className={`rounded-xl border p-3 transition-[color,background-color,border-color,box-shadow] hover:shadow-[0_6px_18px_-12px_rgba(13,26,61,0.22)] sm:p-3.5 ${CARD_TONE[toneKey]}`}
                >
                  {/* Row 1: Identity & Value */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Link
                        href={customerHref}
                        aria-hidden="true"
                        tabIndex={-1}
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold ring-1 ring-inset ${AVATAR_TONE[toneKey]}`}
                      >
                        {getInitials(p.customerName)}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link
                            href={customerHref}
                            className="truncate text-[13.5px] font-semibold leading-snug text-[#0D1A3D] underline-offset-2 hover:text-[#1D4ED8] hover:underline"
                          >
                            {p.customerName}
                          </Link>
                          <PickupDayBadge item={p} />
                        </div>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#64748B]">
                          <Link
                            href={orderHref}
                            className="font-mono font-medium text-[#526379] hover:text-[#0D1A3D] hover:underline"
                          >
                            {p.id}
                          </Link>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            ·
                          </span>
                          <span>
                            {p.totalBundles} {p.totalBundles === 1 ? "item" : "items"}
                          </span>
                          {p.phone && (
                            <>
                              <span aria-hidden="true" className="hidden text-[#CBD5E1] sm:inline">
                                ·
                              </span>
                              <span className="hidden font-medium text-[#475569] tabular-nums sm:inline">
                                {p.phone}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-display text-[14.5px] font-bold leading-tight tracking-[-0.015em] text-[#0D1A3D]">
                        {formatNaira(p.total)}
                      </p>
                      {!isPaid && p.balanceDue > 0 && (
                        <p className="mt-0.5 text-[10.5px] font-semibold text-[#8E6514]">
                          Due {formatNaira(p.balanceDue)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Status Pills & 1-Tap Actions */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECF4]/80 pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/admin/payments/${encodeURIComponent(p.id)}`}
                        className={`inline-flex min-h-[26px] touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 ${payClass}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-1.5 shrink-0 rounded-full ${payDot}`}
                        />
                        <span>{isPaid ? "Paid" : p.paymentStatus}</span>
                      </Link>
                      <span
                        className={`inline-flex min-h-[26px] items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusClass}`}
                      >
                        {normalizedStatus === "Dispatched"
                          ? "Ready / Shipping"
                          : normalizedStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {p.phone && (
                        <a
                          href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
                          aria-label={`Call ${p.customerName} (${p.phone})`}
                          title={`Call ${p.phone}`}
                          className="inline-flex h-8.5 touch-manipulation select-none items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] transition-[color,background-color,border-color,transform] active:scale-[0.96] hover:border-[#0D1A3D] sm:h-8"
                        >
                          <Phone className="size-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                      )}
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`WhatsApp ${p.customerName}`}
                          title={`WhatsApp ${p.customerName}`}
                          className="inline-flex h-8.5 touch-manipulation select-none items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#F3FCF6] px-2.5 text-[11.5px] font-semibold text-[#166534] transition-[color,background-color,border-color,transform] active:scale-[0.96] hover:bg-[#DCFCE7] sm:h-8"
                        >
                          <WhatsAppIcon className="size-3.5" />
                          <span className="hidden sm:inline">WhatsApp</span>
                        </a>
                      )}
                      <Link
                        href={orderHref}
                        aria-label={`Open order ${p.id}`}
                        className="inline-flex h-8.5 touch-manipulation select-none items-center gap-0.5 rounded-full bg-[#0D1A3D] px-3 text-[11.5px] font-semibold text-white transition-[color,background-color,transform] active:scale-[0.96] hover:bg-[#1A2D63] sm:h-8"
                      >
                        <span>Open</span>
                        <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
