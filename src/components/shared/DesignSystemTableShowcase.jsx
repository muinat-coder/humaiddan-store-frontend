"use client";

import { Fragment, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GripVertical,
  Package,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { formatNaira } from "@/lib/format";
import { StatusBadge } from "@/components/admin/AdminWidgets";

const INITIAL_ROWS = [
  {
    id: "HMD-2026-0418",
    customer: "Zainab Style Hub",
    contact: "Zainab Bello · Ikeja, Lagos",
    date: "2026-12-23",
    dateLabel: "23 Dec 2026",
    delivery: "Dispatch Rider",
    items: 4,
    pieces: 40,
    payment: "Paid",
    status: "Delivered",
    total: 185000,
    note: "Verified MoniePoint transfer · delivered to Ikeja shop.",
  },
  {
    id: "HMD-2026-0419",
    customer: "Okafor Boutique",
    contact: "Chidi Okafor · Wuse II, Abuja",
    date: "2026-12-24",
    dateLabel: "24 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 6,
    pieces: 60,
    payment: "Awaiting Verification",
    status: "Pending",
    total: 294500,
    note: "Receipt uploaded · queued for Tuesday interstate park dispatch.",
  },
  {
    id: "HMD-2026-0420",
    customer: "Amina Closet",
    contact: "Amina Yusuf · Sabon Gari, Kano",
    date: "2026-12-21",
    dateLabel: "21 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 3,
    pieces: 30,
    payment: "Paid",
    status: "Dispatched",
    total: 142000,
    note: "Dispatched Friday via interstate park · waybill slip sent on WhatsApp.",
  },
  {
    id: "HMD-2026-0421",
    customer: "Folake Wears",
    contact: "Folake Adeyemi · Ring Road, Ibadan",
    date: "2026-12-22",
    dateLabel: "22 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 5,
    pieces: 50,
    payment: "Paid",
    status: "Processing",
    total: 216700,
    note: "Inspected & packed at Humaiddan Stores Shop.",
  },
  {
    id: "HMD-2026-0422",
    customer: "Port City Trends",
    contact: "Ngozi Eze · GRA, Port Harcourt",
    date: "2026-12-20",
    dateLabel: "20 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 8,
    pieces: 80,
    payment: "Paid",
    status: "Delivered",
    total: 378000,
    note: "Confirmed received in good condition.",
  },
  {
    id: "HMD-2026-0423",
    customer: "Abule Egba Direct",
    contact: "Tunde Balogun · Abule Egba, Lagos",
    date: "2026-12-25",
    dateLabel: "25 Dec 2026",
    delivery: "Warehouse Pickup",
    items: 2,
    pieces: 20,
    payment: "Paid",
    status: "Confirmed",
    total: 74000,
    note: "Ready for free pickup Mon–Fri, 9:00 AM–6:00 PM WAT.",
  },
  {
    id: "HMD-2026-0424",
    customer: "Coal City Apparel",
    contact: "Ify Okonkwo · Independence Layout, Enugu",
    date: "2026-12-19",
    dateLabel: "19 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 4,
    pieces: 40,
    payment: "Awaiting Verification",
    status: "Cancelled",
    total: 162000,
    note: "Cancelled by buyer prior to payment confirmation.",
  },
  {
    id: "HMD-2026-0425",
    customer: "Kaduna Heritage",
    contact: "Sadiq Musa · Barnawa, Kaduna",
    date: "2026-12-24",
    dateLabel: "24 Dec 2026",
    delivery: "Park Waybill (Tue/Fri)",
    items: 7,
    pieces: 70,
    payment: "Paid",
    status: "Processing",
    total: 318400,
    note: "Final count verification underway before Friday dispatch.",
  },
];

const COLUMNS = [
  { key: "customer", label: "Customer / Order", align: "left" },
  { key: "date", label: "Date", align: "left" },
  { key: "delivery", label: "Delivery", align: "left" },
  { key: "payment", label: "Payment", align: "left" },
  { key: "status", label: "Status", align: "left" },
  { key: "total", label: "Total", align: "right" },
];

const STATUS_FILTERS = ["All", "Pending", "Confirmed", "Processing", "Dispatched", "Delivered", "Cancelled"];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DesignSystemTableShowcase() {
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortConfig, setSortConfig] = useState({ key: null, dir: null });
  const [selectedIds, setSelectedIds] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [dragId, setDragId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [hasCustomOrder, setHasCustomOrder] = useState(false);

  const toggleSort = (key) => {
    setPage(1);
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return { key: null, dir: null };
    });
  };

  const processedRows = useMemo(() => {
    const filtered = rows.filter((row) => {
      if (statusFilter !== "All" && row.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${row.id} ${row.customer} ${row.contact} ${row.delivery}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!sortConfig.key || !sortConfig.dir) return filtered;

    return [...filtered].sort((a, b) => {
      const av = a[sortConfig.key];
      const bv = b[sortConfig.key];
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av ?? "").localeCompare(String(bv ?? ""));
      }
      return sortConfig.dir === "asc" ? cmp : -cmp;
    });
  }, [rows, statusFilter, query, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(processedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = processedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedIds.includes(r.id));
  const someVisibleSelected =
    !allVisibleSelected && visibleRows.some((r) => selectedIds.includes(r.id));

  const toggleAllVisible = () => {
    const ids = visibleRows.map((r) => r.id);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const moveRow = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setSortConfig({ key: null, dir: null });
    setHasCustomOrder(true);
    setRows((prev) => {
      const next = [...prev];
      const fromIdx = next.findIndex((r) => r.id === sourceId);
      const toIdx = next.findIndex((r) => r.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    toast.success("Row order updated");
  };

  const nudgeRow = (id, delta) => {
    const idx = processedRows.findIndex((r) => r.id === id);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= processedRows.length) return;
    moveRow(id, processedRows[targetIdx].id);
  };

  const resetOrder = () => {
    setRows(INITIAL_ROWS);
    setSortConfig({ key: null, dir: null });
    setHasCustomOrder(false);
    setStatusFilter("All");
    setQuery("");
    setPage(1);
    toast.info("Table order reset");
  };

  const isRearranged = Boolean(sortConfig.key || hasCustomOrder);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search order, customer, or city…"
            className="h-10 w-full rounded-xl border border-[#e3eaf4] bg-white pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sortConfig.key && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF1F7] px-3 py-1.5 text-[11px] font-semibold text-[#0D1A3D]">
              Sorted by {COLUMNS.find((c) => c.key === sortConfig.key)?.label} ({sortConfig.dir})
            </span>
          )}
          {hasCustomOrder && !sortConfig.key && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
              Custom row order
            </span>
          )}
          {isRearranged && (
            <button
              type="button"
              onClick={resetOrder}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e3eaf4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#526379] transition-colors hover:bg-[#f4f7fc] hover:text-[#0D1A3D]"
            >
              <RotateCcw className="size-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills with Counts */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === "All" ? rows.length : rows.filter((r) => r.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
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

        <p className="text-[11px] text-[#5d7087]">
          Click any header to sort · Drag <GripVertical className="inline size-3 align-text-bottom" /> or use arrows to reorder rows
        </p>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0D1A3D] px-4 py-2.5 text-xs text-white shadow-sm">
          <p className="font-medium tabular-nums">
            <strong className="text-[#EAD08B]">{selectedIds.length}</strong>{" "}
            {selectedIds.length === 1 ? "order" : "orders"} selected
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toast.success(`Exported ${selectedIds.length} selected order(s)`)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/12 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="cursor-pointer rounded-lg px-2.5 py-1.5 text-white/75 hover:bg-white/10 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Blissville v2 DataTable Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
        {visibleRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f4f7fc] text-[#4a607a]">
              <Package className="size-5" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching records
            </p>
            <button
              type="button"
              onClick={resetOrder}
              className="mt-3 cursor-pointer text-xs font-semibold text-[#0D1A3D] underline underline-offset-4"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
                    <th className="w-10 py-3.5 pl-4 pr-1" aria-label="Reorder handle" />
                    <th className="w-10 py-3.5 pr-1 align-middle">
                      <input
                        type="checkbox"
                        aria-label="Select all visible rows"
                        checked={allVisibleSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = someVisibleSelected;
                        }}
                        onChange={toggleAllVisible}
                        className="size-4 cursor-pointer rounded border-gray-300 accent-[#0D1A3D]"
                      />
                    </th>
                    {COLUMNS.map((col) => {
                      const isSorted = sortConfig.key === col.key;
                      const SortIcon = !isSorted
                        ? ArrowUpDown
                        : sortConfig.dir === "asc"
                          ? ArrowUp
                          : ArrowDown;
                      return (
                        <th
                          key={col.key}
                          className={`whitespace-nowrap px-3.5 py-3.5 ${
                            col.align === "right" ? "text-right" : "text-left"
                          } ${isSorted ? "bg-[#e9eff9]" : ""}`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className={`group/sort inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] transition-colors ${
                              isSorted
                                ? "text-[#0D1A3D]"
                                : "text-[#4a607a] hover:text-[#0D1A3D]"
                            }`}
                          >
                            <span>{col.label}</span>
                            <SortIcon
                              className={`size-3.5 shrink-0 transition-opacity ${
                                isSorted
                                  ? "text-[#9A7A2E] opacity-100"
                                  : "text-[#8396ae] opacity-60 group-hover/sort:opacity-100"
                              }`}
                            />
                          </button>
                        </th>
                      );
                    })}
                    <th className="w-12 py-3.5 pl-2 pr-5" aria-hidden="true" />
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eef2f8]">
                  {visibleRows.map((row) => {
                    const isChecked = selectedIds.includes(row.id);
                    const isOpen = expandedId === row.id;
                    const isDropTarget = dragOverId === row.id && dragId !== row.id;
                    const globalIdx = processedRows.findIndex((r) => r.id === row.id);

                    return (
                      <Fragment key={row.id}>
                        <tr
                          draggable
                          onDragStart={(e) => {
                            setDragId(row.id);
                            e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverId !== row.id) setDragOverId(row.id);
                          }}
                          onDragLeave={() => {
                            if (dragOverId === row.id) setDragOverId(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            moveRow(dragId, row.id);
                            setDragId(null);
                            setDragOverId(null);
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setDragOverId(null);
                          }}
                          onClick={() => setExpandedId((prev) => (prev === row.id ? null : row.id))}
                          className={`group cursor-pointer transition-colors duration-150 ${
                            isDropTarget ? "shadow-[inset_0_2px_0_0_#C9A24B]" : ""
                          } ${
                            isChecked
                              ? "bg-[#EEF1F7]/85"
                              : isOpen
                                ? "bg-[#f4f7fc]"
                                : "hover:bg-[#f4f7fc]/85"
                          } ${dragId === row.id ? "opacity-50" : ""}`}
                        >
                          {/* Drag + Click Nudge Controls */}
                          <td
                            className="w-10 py-3.5 pl-3 pr-1 align-middle"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-0.5">
                              <span
                                title="Drag to rearrange"
                                className="flex cursor-grab items-center justify-center rounded p-1 text-slate-300 transition-colors hover:text-[#0D1A3D] active:cursor-grabbing"
                              >
                                <GripVertical className="size-3.5" />
                              </span>
                              <div className="flex flex-col opacity-0 transition-opacity group-hover:opacity-100">
                                <button
                                  type="button"
                                  aria-label={`Move ${row.id} up`}
                                  disabled={globalIdx <= 0}
                                  onClick={() => nudgeRow(row.id, -1)}
                                  className="cursor-pointer text-slate-400 hover:text-[#0D1A3D] disabled:opacity-25"
                                >
                                  <ArrowUp className="size-2.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move ${row.id} down`}
                                  disabled={globalIdx >= processedRows.length - 1}
                                  onClick={() => nudgeRow(row.id, 1)}
                                  className="cursor-pointer text-slate-400 hover:text-[#0D1A3D] disabled:opacity-25"
                                >
                                  <ArrowDown className="size-2.5" />
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* Checkbox */}
                          <td
                            className="w-10 py-3.5 pr-1 align-middle"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Select ${row.id}`}
                              checked={isChecked}
                              onChange={() => toggleOne(row.id)}
                              className="size-4 cursor-pointer rounded border-gray-300 accent-[#0D1A3D]"
                            />
                          </td>

                          {/* PersonCell-style Customer / Order */}
                          <td className="px-3.5 py-3.5 align-middle">
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[11px] font-bold text-[#0D1A3D] ring-1 ring-[#e3eaf4]">
                                {getInitials(row.customer)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                                  {row.customer}
                                </p>
                                <p className="truncate text-xs text-[#5d7087]">
                                  <span className="font-mono">{row.id}</span> · {row.items}{" "}
                                  products ({row.pieces} pcs)
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#334155]">
                            {row.dateLabel}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#526379]">
                            {row.delivery}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                            <StatusBadge status={row.payment} />
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3.5 text-right align-middle font-sans text-[13.5px] font-semibold text-[#0D1A3D]">
                            {formatNaira(row.total)}
                          </td>
                          <td className="w-12 py-3.5 pl-2 pr-5 text-right align-middle">
                            <span
                              className={`ml-auto inline-flex size-7 items-center justify-center rounded-full transition-all duration-150 ${
                                isOpen
                                  ? "bg-[#0D1A3D] text-white"
                                  : "text-slate-400 group-hover:bg-[#0D1A3D] group-hover:text-white"
                              }`}
                            >
                              <ChevronDown
                                className={`size-3.5 transition-transform duration-150 ${
                                  isOpen ? "rotate-180" : ""
                                }`}
                              />
                            </span>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr>
                            <td
                              colSpan={9}
                              className="border-t border-[#e3eaf4] bg-[#f8fafd] px-6 py-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-4">
                                <div className="space-y-1 text-xs text-[#526379]">
                                  <p>
                                    <strong className="text-[#0D1A3D]">Buyer:</strong>{" "}
                                    {row.contact}
                                  </p>
                                  <p>{row.note}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toast.success(`Sample receipt for ${row.id}`)}
                                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e3eaf4] bg-white px-3 text-xs font-semibold text-[#0D1A3D] hover:bg-[#f4f7fc]"
                                  >
                                    <Download className="size-3.5" />
                                    <span>Receipt PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toast.info(`Sample invoice for ${row.id}`)}
                                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e3eaf4] bg-white px-3 text-xs font-semibold text-[#0D1A3D] hover:bg-[#f4f7fc]"
                                  >
                                    <FileText className="size-3.5" />
                                    <span>Invoice PDF</span>
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Deck */}
            <ul className="space-y-3 p-3 md:hidden">
              {visibleRows.map((row, idx) => {
                const isOpen = expandedId === row.id;
                return (
                  <li
                    key={row.id}
                    className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(17,43,87,0.08)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF1F7] text-[11px] font-bold text-[#0D1A3D]">
                          {getInitials(row.customer)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                            {row.customer}
                          </p>
                          <p className="font-mono text-[11.5px] text-[#5d7087]">
                            {row.id} · {row.dateLabel}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Move ${row.id} up`}
                          disabled={idx === 0 && safePage === 1}
                          onClick={() => nudgeRow(row.id, -1)}
                          className="flex size-7 items-center justify-center rounded-full border border-[#e3eaf4] text-slate-500 disabled:opacity-30"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${row.id} down`}
                          disabled={
                            idx === visibleRows.length - 1 && safePage === totalPages
                          }
                          onClick={() => nudgeRow(row.id, 1)}
                          className="flex size-7 items-center justify-center rounded-full border border-[#e3eaf4] text-slate-500 disabled:opacity-30"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : row.id)}
                          className="flex size-7 items-center justify-center rounded-full border border-[#e3eaf4] bg-slate-50 text-slate-500"
                        >
                          <ChevronDown
                            className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={row.payment} />
                        <StatusBadge status={row.status} />
                      </div>
                      <span className="font-sans text-sm font-bold text-[#0D1A3D] tabular-nums">
                        {formatNaira(row.total)}
                      </span>
                    </div>
                    {isOpen && (
                      <p className="mt-3 border-t border-[#e3eaf4] pt-3 text-xs text-[#526379]">
                        {row.contact} - {row.note}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Blissville v2 Pagination Footer */}
            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#e3eaf4] bg-[#f8fafd]/90 px-4 py-3 text-xs sm:flex-row sm:items-center sm:px-6">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[#526379] tabular-nums">
                  Showing{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {(safePage - 1) * pageSize + 1}–
                    {Math.min(processedRows.length, safePage * pageSize)}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-[#0D1A3D]">
                    {processedRows.length}
                  </strong>{" "}
                  orders
                </p>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-7 rounded-full border border-[#e3eaf4] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                >
                  <option value={5}>5 / page</option>
                  <option value={8}>8 / page</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#e3eaf4] bg-white px-2.5 text-xs font-medium text-[#0D1A3D] disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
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
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#e3eaf4] bg-white px-2.5 text-xs font-medium text-[#0D1A3D] disabled:opacity-40"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
