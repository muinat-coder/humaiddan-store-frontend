"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Package, Search } from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

const STATUS_TABS = [
  "All",
  "Pending",
  "Confirmed",
  "Processing",
  "Dispatched",
  "Delivered",
  "Cancelled",
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeOrder(o) {
  if (o.orderRef) {
    return {
      id: o.orderRef,
      customerName: o.customer?.name || "Customer",
      customerEmail: o.customer?.email || "",
      customerType: o.buyerRole || "guest",
      date: o.createdAt ? String(o.createdAt).slice(0, 10) : "",
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      status: o.status || "Pending",
      total: o.total || 0,
      itemCount: Array.isArray(o.items) ? o.items.length : 0,
    };
  }
  return o;
}

export default function AdminOrdersPage() {
  const mockOrders = useAdminStore((state) => state.orders);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockOrders.map(normalizeOrder));
  const [loading, setLoading] = useState(liveApi);
  const [statusFilter, setStatusFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrders(token);
        if (active) setOrders((res?.data || []).map(normalizeOrder));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${o.id} ${o.customerName} ${o.customerEmail || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <AdminPageHeader
          title="Orders"
          description="Manage customer orders, payment verification, and dispatch fulfillment."
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search order ID or customer…"
            className="h-10 w-full rounded-xl border border-[#e3eaf4] bg-white pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
        </div>
      </div>

      {/* Filter Pills with Counts */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {STATUS_TABS.map((st) => {
          const count =
            st === "All"
              ? orders.length
              : orders.filter((o) => o.status === st).length;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0D1A3D] text-white"
                  : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc] hover:text-[#0D1A3D]"
              }`}
            >
              <span>{st}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                  active ? "bg-white/20 text-white" : "bg-[#f4f7fc] text-[#4a607a]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Blissville v2 DataTable Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
        {loading ? (
          <div className="divide-y divide-[#eef2f8]">
            {[...Array(5)].map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="size-9 animate-pulse rounded-full bg-slate-200/80" />
                  <div className="space-y-2">
                    <span className="block h-3 w-32 animate-pulse rounded-full bg-slate-200/80" />
                    <span className="block h-2.5 w-44 animate-pulse rounded-full bg-slate-100" />
                  </div>
                </div>
                <span className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
                <span className="h-3.5 w-24 animate-pulse rounded-full bg-slate-200/75" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f4f7fc] text-[#4a607a]">
              <Package className="size-5" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No orders found
            </p>
            <p className="mt-1 text-xs text-[#5d7087]">
              Try clearing your search or switching status filters.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
                    <th className="py-3.5 pl-5 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Customer / Order
                    </th>
                    <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Type
                    </th>
                    <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Date
                    </th>
                    <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Payment
                    </th>
                    <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Status
                    </th>
                    <th className="px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                      Total
                    </th>
                    <th className="w-12 py-3.5 pl-2 pr-5" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef2f8]">
                  {visible.map((o) => (
                    <tr
                      key={o.id}
                      className="group transition-colors duration-150 hover:bg-[#f4f7fc]"
                    >
                      <td className="py-3.5 pl-5 pr-3.5 align-middle">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="flex items-center gap-3"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[11px] font-bold text-[#0D1A3D] ring-1 ring-[#e3eaf4]">
                            {getInitials(o.customerName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                              {o.customerName}
                            </p>
                            <p className="truncate font-mono text-[11.5px] text-[#5d7087]">
                              {o.id}
                              {o.itemCount > 0 ? ` · ${o.itemCount} item${o.itemCount === 1 ? "" : "s"}` : ""}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] capitalize text-[#526379]">
                        {String(o.customerType || "guest").replaceAll("_", " ")}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#526379]">
                        {o.date || "-"}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                        <StatusBadge status={o.paymentStatus} />
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 text-right align-middle font-sans text-[13.5px] font-semibold text-[#0D1A3D]">
                        {formatNaira(o.total)}
                      </td>
                      <td className="w-12 py-3.5 pl-2 pr-5 text-right align-middle">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          aria-label={`Manage order ${o.id}`}
                          className="ml-auto inline-flex size-7 items-center justify-center rounded-full text-slate-400 transition-all duration-150 group-hover:bg-[#0D1A3D] group-hover:text-white"
                        >
                          <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Deck */}
            <ul className="space-y-3 p-3 md:hidden">
              {visible.map((o) => (
                <li
                  key={o.id}
                  className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(17,43,87,0.08)]"
                >
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[11px] font-bold text-[#0D1A3D]">
                        {getInitials(o.customerName)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                          {o.customerName}
                        </p>
                        <p className="font-mono text-[11.5px] text-[#5d7087]">
                          {o.id} · {o.date}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-slate-50 text-slate-500">
                      <ChevronRight className="size-3.5" />
                    </span>
                  </Link>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={o.paymentStatus} />
                      <StatusBadge status={o.status} />
                    </div>
                    <span className="font-sans text-sm font-bold text-[#0D1A3D] tabular-nums">
                      {formatNaira(o.total)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination Footer */}
            {filtered.length > pageSize && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eaf4] bg-[#f8fafd]/90 px-5 py-3 text-xs">
                <p className="text-[#526379] tabular-nums">
                  Showing{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {(safePage - 1) * pageSize + 1}–
                    {Math.min(filtered.length, safePage * pageSize)}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {filtered.length}
                  </strong>{" "}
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
          </>
        )}
      </div>
    </div>
  );
}
