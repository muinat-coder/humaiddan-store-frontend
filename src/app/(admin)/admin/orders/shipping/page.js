"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bike,
  Check,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  MapPin,
  Package,
  Phone,
  Printer,
  Scissors,
  Search,
  StickyNote,
  Store,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, formatRelativeTime, normalizeWhatsAppDigits } from "@/lib/format";
import { getOrderStatusLabel, normalizeOrderStatus } from "@/lib/constants";
import { prewarmOrderPdfAssets } from "@/lib/receipt-pdf";
import { AdminPageHeader, KpiValueSkeleton } from "@/components/admin/AdminWidgets";
import {
  ConfirmShippingStageModal,
  LabelPreviewModal,
  OrderNotesModal,
  PackOrderModal,
} from "@/components/admin/ShippingActionModals";
import { ShippingSlipsPrintModal } from "@/components/admin/ShippingSlipsPrintModal";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";

// Canonical fulfillment stages (aligned 1:1 with /admin/orders and /admin/orders/[id])
const FULFILLMENT_STEPS = [
  { key: "Order Placed", step: 1, color: "bg-amber-500", text: "text-[#8E6514]" },
  { key: "Confirmed", step: 2, color: "bg-[#0D1A3D]", text: "text-[#0D1A3D]" },
  { key: "Packing", step: 3, color: "bg-[#3B5BA9]", text: "text-[#22417E]" },
  { key: "Dispatched", step: 4, color: "bg-sky-500", text: "text-sky-700" },
  { key: "Delivered", step: 5, color: "bg-emerald-500", text: "text-emerald-700" },
];

function isShippingQueueOrder(order) {
  const payment = String(order?.paymentStatus || "").toLowerCase();
  const status = normalizeOrderStatus(order?.status);
  return (
    ["paid", "verified", "confirmed"].includes(payment) &&
    ["Confirmed", "Packing", "Dispatched", "Delivered"].includes(status)
  );
}

function getOrderId(order) {
  return String(order?.id || order?.orderRef || order?._id || "");
}

function getOrderUnitsText(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  let bundles = 0;
  let bales = 0;
  let pcs = 0;
  for (const item of items) {
    const qty = Number(item?.quantity || item?.qty || 1);
    const uType = String(item?.unitType || "bundle").toLowerCase();
    if (uType === "bale") bales += qty;
    else if (uType === "piece") pcs += qty;
    else bundles += qty;
  }
  const parts = [];
  if (bundles > 0) parts.push(`${bundles} ${bundles === 1 ? "bundle" : "bundles"}`);
  if (bales > 0) parts.push(`${bales} ${bales === 1 ? "bale" : "bales"}`);
  if (pcs > 0) parts.push(`${pcs} ${pcs === 1 ? "piece" : "pieces"}`);
  return parts.join(", ") || `${items.length} items`;
}

function extractOrderPhones(order) {
  const rawChunks = [];
  if (order?.customer?.phone) rawChunks.push(String(order.customer.phone));
  if (order?.customer?.altPhone) rawChunks.push(String(order.customer.altPhone));
  if (order?.shippingAddress?.phone) rawChunks.push(String(order.shippingAddress.phone));
  if (order?.shippingAddress?.altPhone) rawChunks.push(String(order.shippingAddress.altPhone));

  const notes = String(order?.shippingAddress?.notes || "");
  const altMatch = notes.match(/alt(?:\s+phone)?\s*[:=-]\s*([^·;\n]+)/i);
  if (altMatch?.[1]) rawChunks.push(altMatch[1]);

  const seen = new Set();
  const phones = [];
  for (const chunk of rawChunks) {
    for (const part of chunk.split(/[,;/|\n]+/)) {
      const cleaned = part.trim();
      const digits = cleaned.replace(/\D/g, "");
      if (digits.length < 7) continue;
      if (seen.has(digits)) continue;
      seen.add(digits);
      phones.push({
        display: cleaned,
        tel: `tel:${cleaned.replace(/[^\d+]/g, "")}`,
      });
    }
  }
  return phones;
}

function formatShortDateWithDay(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatNoteWithShortDate(note) {
  if (!note) return "";
  return String(note).replace(
    /(preferred\s+(?:pickup\s+|delivery\s+)?date\s*:\s*)(?:[A-Za-z]+,\s*)?(\d{1,2}\s+[A-Za-z]+\s+\d{4})/gi,
    (match, prefix, datePart) => {
      const formatted = formatShortDateWithDay(datePart);
      return formatted ? `${prefix}${formatted}` : match;
    }
  );
}

function getCleanNote(order) {
  const raw = String(order?.shippingAddress?.notes || "");
  if (!raw) return "";
  const cleaned = raw
    .split(/\s*·\s*/)
    .map((s) => s.trim())
    .filter((s) => s && !/^alt(?:\s+phone)?\s*[:=-]/i.test(s))
    .join(" · ");
  return formatNoteWithShortDate(cleaned);
}

function getOrderNotesSummary(order) {
  const list = Array.isArray(order?.paymentNotes)
    ? order.paymentNotes.filter((n) => String(n?.text || "").trim().length > 0)
    : [];
  if (list.length === 0) return null;
  const sorted = [...list].sort(
    (a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime()
  );
  const latest = sorted[0];
  const latestDate = formatShortDateWithDay(latest?.createdAt);
  const tooltip = sorted
    .map((n) => {
      const d = formatShortDateWithDay(n?.createdAt);
      const author = n?.authorName ? ` (${n.authorName})` : "";
      return `${d ? `${d}${author}: ` : ""}${String(n.text).trim()}`;
    })
    .join("\n");
  return {
    count: sorted.length,
    latestText: String(latest.text).trim(),
    latestDate,
    tooltip,
    items: sorted,
  };
}

function getDestinationDetails(order) {
  const mKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const addr = order?.shippingAddress || {};
  if (mKey === "pickup") {
    return {
      isPickup: true,
      primary: "Shop pickup",
      secondary: "",
      park: "",
      note: getCleanNote(order),
    };
  }
  const cityState = [addr.city, addr.state].filter(Boolean).join(", ");
  const street = String(addr.street || "").trim();
  const park = mKey === "park" ? String(addr.preferredPark || "").trim() : "";
  return {
    isPickup: false,
    primary: park || street || cityState || "Destination pending",
    secondary: park ? [street, cityState].filter(Boolean).join(", ") : street ? cityState : "",
    park: park ? `Park: ${park}` : "",
    note: getCleanNote(order),
  };
}

const DELIVERY_META = {
  park: {
    label: "Park waybill",
    short: "Park",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: Truck,
  },
  dispatch: {
    label: "Lagos rider",
    short: "Rider",
    badge: "bg-sky-50 text-sky-800 ring-sky-200",
    icon: Bike,
  },
  pickup: {
    label: "Shop pickup",
    short: "Shop pickup",
    badge: "bg-slate-100 text-[#0D1A3D] ring-slate-200",
    icon: Store,
  },
};

function renderPaymentPill(paymentStatus = "Paid", compact = false) {
  const s = String(paymentStatus || "").toLowerCase();
  const base = compact
    ? "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none ring-1 ring-inset"
    : "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ring-1 ring-inset";
  const iconCls = compact ? "size-2.5" : "size-3";
  if (s === "paid") {
    return (
      <span className={`${base} bg-emerald-50 text-emerald-800 ring-emerald-200`}>
        <CheckCircle2 className={`${iconCls} text-emerald-600`} />
        <span>Paid</span>
      </span>
    );
  }
  if (s === "verified") {
    return (
      <span className={`${base} bg-sky-50 text-sky-800 ring-sky-200`}>
        <Check className={`${iconCls} text-sky-600`} strokeWidth={2.5} />
        <span>Verified</span>
      </span>
    );
  }
  if (s === "part payment") {
    return (
      <span className={`${base} bg-indigo-50 text-indigo-800 ring-indigo-200`}>
        <span>Part Paid</span>
      </span>
    );
  }
  return (
    <span className={`${base} bg-slate-100 text-slate-700 ring-slate-200 font-semibold`}>
      <span>{paymentStatus || "Pending"}</span>
    </span>
  );
}

function renderShippingStatusBadge(status) {
  const st = normalizeOrderStatus(status);
  const label = getOrderStatusLabel(st);
  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === st.toLowerCase()) ||
    FULFILLMENT_STEPS[1];

  if (st === "Dispatched") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 ring-1 ring-inset ring-sky-200/90">
        <Truck className="size-3 text-sky-600" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  if (st === "Delivered") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200/90">
        <CheckCircle2 className="size-3 text-emerald-600" strokeWidth={2} />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FA] px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ring-[#DCE3EE] ${meta.text}`}
    >
      <span className={`size-1.5 rounded-full ${meta.color}`} />
      <span>{label}</span>
    </span>
  );
}

function FulfillmentTrack({ status }) {
  const st = normalizeOrderStatus(status);
  const meta =
    FULFILLMENT_STEPS.find((s) => s.key.toLowerCase() === st.toLowerCase()) ||
    FULFILLMENT_STEPS[1];
  return (
    <div className="w-[100px]">
      <div className="flex items-center justify-between gap-1.5">
        <span className={`text-[11px] font-bold leading-none ${meta.text}`}>
          {getOrderStatusLabel(meta.key)}
        </span>
        <span className="text-[10px] font-semibold text-[#94A3B8] tabular-nums">
          {meta.step}/5
        </span>
      </div>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-[3px] rounded-full ${n <= meta.step ? meta.color : "bg-[#E2E8F0]"}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function AdminShippingOrdersPage() {
  const liveApi = isApiConfigured();
  const mockOrders = useAdminStore((s) => s.orders);
  const updateMockOrderStatus = useAdminStore((s) => s.updateOrderStatus);
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [orders, setOrders] = useState(liveApi ? [] : mockOrders);
  const [loading, setLoading] = useState(liveApi);
  const [methodFilter, setMethodFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [printOpen, setPrintOpen] = useState(false);
  const [printTab, setPrintTab] = useState("sheets");
  const [bulkBusy, setBulkBusy] = useState("");
  const [rowBusyId, setRowBusyId] = useState("");
  const [packModal, setPackModal] = useState({ open: false, order: null, readOnly: false });
  const [notesModal, setNotesModal] = useState({ open: false, order: null });
  const [labelModal, setLabelModal] = useState({ open: false, order: null });
  const [confirmStageModal, setConfirmStageModal] = useState({
    open: false,
    order: null,
    targetStatus: null,
  });

  useEffect(() => {
    void prewarmOrderPdfAssets();
  }, []);

  useEffect(() => {
    if (!liveApi) {
      setOrders(mockOrders);
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const res = await adminApi.getOrders(token, { limit: 200 });
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setOrders(rows);
      } catch (err) {
        if (active) toast.error(err?.message || "Could not load orders.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, mockOrders, getValidAccessToken]);

  const readyOrders = useMemo(() => orders.filter(isShippingQueueOrder), [orders]);

  const stageCounts = useMemo(() => {
    let confirmed = 0;
    let packing = 0;
    let shipping = 0;
    let delivered = 0;
    for (const o of readyOrders) {
      const st = normalizeOrderStatus(o?.status);
      if (st === "Packing") packing += 1;
      else if (st === "Dispatched") shipping += 1;
      else if (st === "Delivered") delivered += 1;
      else confirmed += 1;
    }
    return { active: confirmed + packing + shipping, confirmed, packing, shipping, delivered };
  }, [readyOrders]);

  const counts = useMemo(() => {
    let park = 0;
    let dispatch = 0;
    let pickup = 0;
    const activeOrders = readyOrders.filter(
      (o) => normalizeOrderStatus(o?.status) !== "Delivered"
    );
    for (const o of activeOrders) {
      const m = String(o?.deliveryMethod || "dispatch").toLowerCase();
      if (m === "park") park += 1;
      else if (m === "pickup") pickup += 1;
      else dispatch += 1;
    }
    return { all: activeOrders.length, park, dispatch, pickup };
  }, [readyOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return readyOrders.filter((order) => {
      const m = String(order?.deliveryMethod || "dispatch").toLowerCase();
      if (methodFilter !== "all" && m !== methodFilter) return false;
      const st = normalizeOrderStatus(order?.status);
      if (stageFilter === "all") {
        if (st === "Delivered") return false;
      } else if (st !== stageFilter) {
        return false;
      }
      if (q) {
        const hay = [
          getOrderId(order),
          order?.customer?.name,
          order?.customer?.phone,
          order?.customer?.businessName,
          order?.shippingAddress?.state,
          order?.shippingAddress?.preferredPark,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [readyOrders, methodFilter, stageFilter, query]);

  const selectedOrders = useMemo(
    () => readyOrders.filter((o) => selectedIds.has(getOrderId(o))),
    [readyOrders, selectedIds]
  );

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((o) => selectedIds.has(getOrderId(o)));

  const estimatedSlips = selectedOrders.length;
  const estimatedSheets = Math.max(1, Math.ceil(estimatedSlips / 6));
  const openSlots = estimatedSheets * 6 - estimatedSlips;

  function toggleOne(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const o of filtered) next.delete(getOrderId(o));
      } else {
        for (const o of filtered) next.add(getOrderId(o));
      }
      return next;
    });
  }

  async function handleQuickStatus(order, nextStatus) {
    const id = getOrderId(order);
    if (!id || rowBusyId) return;
    setRowBusyId(id);
    try {
      const token = liveApi ? await getValidAccessToken() : null;
      if (liveApi) {
        await adminApi.updateOrder(id, { status: nextStatus }, token);
      } else {
        updateMockOrderStatus(id, nextStatus);
      }
      setOrders((prev) =>
        prev.map((o) =>
          getOrderId(o) === id
            ? {
                ...o,
                status: nextStatus,
                ...(nextStatus === "Dispatched" ? { shippedAt: new Date().toISOString() } : {}),
              }
            : o
        )
      );
      toast.success(`#${id} moved to ${getOrderStatusLabel(nextStatus)}`);
    } catch (err) {
      toast.error(err?.message || "Could not update order status.");
    } finally {
      setRowBusyId("");
    }
  }

  async function handleBulkStatus(nextStatus) {
    if (selectedOrders.length === 0 || bulkBusy) return;
    setBulkBusy(nextStatus);
    try {
      const token = liveApi ? await getValidAccessToken() : null;
      const targets = selectedOrders.map((o) => getOrderId(o));
      if (liveApi) {
        await Promise.all(
          targets.map((id) => adminApi.updateOrder(id, { status: nextStatus }, token))
        );
      } else {
        for (const id of targets) updateMockOrderStatus(id, nextStatus);
      }

      setOrders((prev) =>
        prev.map((o) =>
          targets.includes(getOrderId(o))
            ? {
                ...o,
                status: nextStatus,
                ...(nextStatus === "Dispatched" ? { shippedAt: new Date().toISOString() } : {}),
              }
            : o
        )
      );
      if (nextStatus === "Delivered") {
        setSelectedIds(new Set());
      }
      toast.success(
        `${targets.length} ${targets.length === 1 ? "order" : "orders"} moved to ${getOrderStatusLabel(nextStatus)}.`
      );
    } catch (err) {
      toast.error(err?.message || "Could not update selected orders.");
    } finally {
      setBulkBusy("");
    }
  }

  function openModal(tab) {
    if (selectedOrders.length === 0) {
      toast.info("Select at least one order first.");
      return;
    }
    setPrintTab(tab);
    setPrintOpen(true);
  }

  return (
    <div className={selectedOrders.length > 0 ? "pb-28" : "pb-8"}>
      <AdminPageHeader
        title="Shipping Orders"
        description="Aligned with Fulfillment Progress: Confirmed → Packing → Shipping → Delivered."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              asChild
              variant="outlineWhite"
              size="sm"
              shape="pill"
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              <Link href="/admin/orders">
                <ArrowLeft className="size-3.5" />
                <span>All Orders</span>
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              shape="pill"
              disabled={selectedOrders.length === 0}
              onClick={() => openModal("sheets")}
              className="h-9 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#16285A]"
            >
              <Printer className="size-3.5" />
              <span>Print A4 Slips{selectedOrders.length > 0 ? ` (${selectedOrders.length})` : ""}</span>
            </Button>
          </div>
        }
      />

      {/* 4 Filter Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { key: "all", label: "All Ready", sub: "Paid / Verified / Packing", value: counts.all, icon: Package, tone: "text-[#0D1A3D] bg-[#EEF2F9]" },
          { key: "park", label: "Park Waybill", sub: "Dispatches Tue & Fri", value: counts.park, icon: Truck, tone: "text-amber-800 bg-amber-50" },
          { key: "dispatch", label: "Lagos Rider", sub: "Same / next day", value: counts.dispatch, icon: Bike, tone: "text-sky-700 bg-sky-50" },
          { key: "pickup", label: "Shop Pickup", sub: "Abule Egba, Mon-Fri", value: counts.pickup, icon: Store, tone: "text-emerald-700 bg-emerald-50" },
        ].map((card) => {
          const Icon = card.icon;
          const active = methodFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setMethodFilter(card.key)}
              className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all ${
                active
                  ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
                  : "border-[#E3EAF4] hover:border-[#94A3B8]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#5B6C84]">{card.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0D1A3D]">
                    {loading ? <KpiValueSkeleton className="h-6 w-12" /> : card.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#8494AB]">{card.sub}</p>
                </div>
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon className="size-4" strokeWidth={1.8} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters & Toolbar */}
      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order, name, phone, park..."
              className="h-9 w-full rounded-full border border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="inline-flex flex-wrap rounded-full bg-[#F1F5F9] p-1">
            {[
              { id: "all", label: `Active (${stageCounts.active})` },
              { id: "Confirmed", label: `Confirmed (${stageCounts.confirmed})` },
              { id: "Packing", label: `Packing (${stageCounts.packing})` },
              { id: "Dispatched", label: `Shipping (${stageCounts.shipping})` },
              { id: "Delivered", label: `Delivered (${stageCounts.delivered})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStageFilter(pill.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                  stageFilter === pill.id
                    ? "bg-[#0D1A3D] text-white"
                    : "text-[#475569] hover:text-[#0D1A3D]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleAllVisible}
          disabled={filtered.length === 0}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] disabled:opacity-45"
        >
          <CheckCircle2 className="size-3.5" />
          <span>{allVisibleSelected ? "Unselect all" : `Select all (${filtered.length})`}</span>
        </button>
      </div>

      {/* Queue List */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#64748B]">Loading ready-to-ship orders...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#EEF2F9] text-[#0D1A3D]">
              <Truck className="size-5" />
            </span>
            <p className="font-display text-base font-semibold text-[#0D1A3D]">
              No orders ready to ship
            </p>
            <p className="max-w-sm text-xs text-[#64748B]">
              Orders marked Paid, Verified, or Confirmed with fulfilment status Confirmed or Packing appear here automatically.
            </p>
            <Link
              href="/admin/orders"
              className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
            >
              View All Orders
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6ECF4] bg-[#F8FAFC] text-[10.5px] font-semibold uppercase tracking-wide text-[#64748B]">
                    <th className="w-10 py-2.5 pl-4 pr-2">
                      <button
                        type="button"
                        aria-label="Toggle select all"
                        onClick={toggleAllVisible}
                        className={`flex size-4 cursor-pointer items-center justify-center rounded border ${
                          allVisibleSelected
                            ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                            : "border-[#CBD5E1] bg-white"
                        }`}
                      >
                        {allVisibleSelected && <Check className="size-3" strokeWidth={2.5} />}
                      </button>
                    </th>
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Phone</th>
                    <th className="px-3 py-2.5">Destination</th>
                    <th className="px-3 py-2.5">Payment</th>
                    <th className="px-3 py-2.5">Packing</th>
                    <th className="px-3 py-2.5">Actions</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">Label</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6]">
                  {filtered.map((order, idx) => {
                    const id = getOrderId(order);
                    const checked = selectedIds.has(id);
                    const mKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
                    const dMeta = DELIVERY_META[mKey] || DELIVERY_META.dispatch;
                    const DIcon = dMeta.icon;
                    const phones = extractOrderPhones(order);
                    const waDigits = phones[0] ? normalizeWhatsAppDigits(phones[0].display) : "";
                    const dest = getDestinationDetails(order);
                    const orderNotes = getOrderNotesSummary(order);
                    const noteCount = (dest.note ? 1 : 0) + (orderNotes?.count || 0);
                    const st = normalizeOrderStatus(order?.status);
                    const isBusyRow = rowBusyId === id;

                    return (
                      <tr
                        key={id}
                        onClick={() => toggleOne(id)}
                        className={`cursor-pointer transition-colors ${
                          checked
                            ? "bg-[#EFF4FC] hover:bg-[#E7EFFB]"
                            : idx % 2 === 1
                              ? "bg-[#F9FBFD] hover:bg-[#EEF4FC]"
                              : "bg-white hover:bg-[#EEF4FC]"
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2 align-middle">
                          <span
                            className={`flex size-4 items-center justify-center rounded border ${
                              checked
                                ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                                : "border-[#CBD5E1] bg-white"
                            }`}
                          >
                            {checked && <Check className="size-3" strokeWidth={2.5} />}
                          </span>
                        </td>

                        {/* Customer + Order Ref stacked underneath */}
                        <td className="min-w-[140px] px-3 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                          <p className="text-[13.5px] font-bold leading-snug text-[#0D1A3D]">
                            {order?.customer?.name || "Customer"}
                          </p>
                          <div className="mt-0.5 flex items-center text-[10.5px]">
                            <Link
                              href={`/admin/orders/${encodeURIComponent(id)}`}
                              className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#475569] hover:text-[#0D1A3D] hover:underline"
                            >
                              <span>#{id}</span>
                              <ExternalLink className="size-2.5 text-[#94A3B8]" />
                            </Link>
                          </div>
                        </td>

                        {/* Date (Relative top, Actual below) */}
                        <td className="whitespace-nowrap px-3 py-3 align-middle">
                          <p className="text-[11.5px] font-semibold leading-snug text-[#0D1A3D]">
                            {formatRelativeTime(order?.createdAt || order?.date) || "-"}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-[#64748B]">
                            {formatShortDateWithDay(order?.createdAt || order?.date)}
                          </p>
                        </td>

                        {/* Clean Borderless Phone Numbers */}
                        <td className="whitespace-nowrap px-3 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                          {phones.length > 0 ? (
                            <div className="flex flex-col gap-0.5">
                              {phones.map((ph, pIdx) => (
                                <div key={`${id}-ph-${pIdx}`} className="flex items-center gap-1.5">
                                  <a
                                    href={ph.tel}
                                    title={`Call ${ph.display}`}
                                    className={`inline-flex items-center gap-1.5 tabular-nums transition-colors hover:text-[#0D1A3D] hover:underline ${
                                      pIdx === 0
                                        ? "text-[12px] font-semibold text-[#0D1A3D]"
                                        : "text-[11px] font-medium text-[#64748B]"
                                    }`}
                                  >
                                    <Phone
                                      className={`size-3 shrink-0 ${
                                        pIdx === 0 ? "text-emerald-600" : "text-[#94A3B8]"
                                      }`}
                                    />
                                    <span>{ph.display}</span>
                                  </a>
                                  {pIdx === 0 && waDigits && (
                                    <a
                                      href={`https://wa.me/${waDigits}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title={`WhatsApp ${order?.customer?.name || "Customer"}`}
                                      className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white"
                                    >
                                      <WhatsAppIcon className="size-3" />
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#94A3B8]">No phone</span>
                          )}
                        </td>

                        {/* Destination + Clickable Notes Icon */}
                        <td className="min-w-[140px] max-w-[210px] px-3 py-3 align-middle">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${dMeta.badge}`}
                            >
                              <DIcon className="size-2.5" />
                              {dMeta.label}
                            </span>
                            {noteCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNotesModal({ open: true, order });
                                }}
                                title={
                                  orderNotes?.tooltip ||
                                  dest.note ||
                                  "View order notes"
                                }
                                aria-label={`View ${noteCount} ${noteCount === 1 ? "note" : "notes"}`}
                                className="inline-flex h-5 cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 text-[10px] font-bold text-amber-800 transition-colors hover:bg-amber-100"
                              >
                                <StickyNote className="size-2.5" />
                                <span>{noteCount}</span>
                              </button>
                            )}
                          </div>
                          {!dest.isPickup && (
                            <p className="mt-1 flex items-center gap-1 truncate text-[11.5px] font-semibold text-[#0D1A3D]">
                              <MapPin className="size-3 shrink-0 text-[#64748B]" />
                              <span className="truncate">
                                {dest.primary}
                                {dest.secondary ? `, ${dest.secondary}` : ""}
                              </span>
                            </p>
                          )}
                        </td>

                        {/* Compact Price + Tiny Payment Badge + Units */}
                        <td className="whitespace-nowrap px-3 py-3 align-middle">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-[13px] font-bold tabular-nums text-[#0D1A3D]">
                              {formatNaira(order?.total || 0)}
                            </span>
                            {renderPaymentPill(order?.paymentStatus, true)}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {getOrderUnitsText(order)}
                          </p>
                        </td>

                        {/* Packing Progress Status */}
                        <td className="whitespace-nowrap px-3 py-3 align-middle">
                          <FulfillmentTrack status={st} />
                        </td>

                        {/* Separate Actions Column (Items + Move to Shipping / Mark Delivered) */}
                        <td
                          className="whitespace-nowrap px-3 py-3 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            {st === "Confirmed" && (
                              <button
                                type="button"
                                disabled={isBusyRow}
                                onClick={() => setPackModal({ open: true, order, readOnly: false })}
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:opacity-50"
                              >
                                <Package className="size-3" />
                                <span>{isBusyRow ? "..." : "Start Packing"}</span>
                              </button>
                            )}
                            {st === "Packing" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPackModal({ open: true, order, readOnly: true })}
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                                >
                                  <ClipboardList className="size-3" />
                                  <span>Items</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusyRow}
                                  onClick={() =>
                                    setConfirmStageModal({
                                      open: true,
                                      order,
                                      targetStatus: "Dispatched",
                                    })
                                  }
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-sky-600 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-sky-700 active:scale-[0.98] disabled:opacity-50"
                                >
                                  <Truck className="size-3" />
                                  <span>{isBusyRow ? "..." : "Shipping"}</span>
                                </button>
                              </>
                            )}
                            {st === "Dispatched" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPackModal({ open: true, order, readOnly: true })}
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                                >
                                  <ClipboardList className="size-3" />
                                  <span>Items</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusyRow}
                                  onClick={() =>
                                    setConfirmStageModal({
                                      open: true,
                                      order,
                                      targetStatus: "Delivered",
                                    })
                                  }
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
                                >
                                  <CheckCircle2 className="size-3" />
                                  <span>{isBusyRow ? "..." : "Delivered"}</span>
                                </button>
                              </>
                            )}
                            {st === "Delivered" && (
                              <button
                                type="button"
                                onClick={() => setPackModal({ open: true, order, readOnly: true })}
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                              >
                                <ClipboardList className="size-3" />
                                <span>View Items</span>
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Label Preview */}
                        <td
                          className="whitespace-nowrap py-3 pl-2 pr-4 text-right align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setLabelModal({ open: true, order })}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                          >
                            <Eye className="size-3" />
                            <span>View Label</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Compact Mobile Cards */}
            <div className="divide-y divide-[#EEF2F6] md:hidden">
              {filtered.map((order) => {
                const id = getOrderId(order);
                const checked = selectedIds.has(id);
                const mKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
                const dMeta = DELIVERY_META[mKey] || DELIVERY_META.dispatch;
                const DIcon = dMeta.icon;
                const phones = extractOrderPhones(order);
                const waDigits = phones[0] ? normalizeWhatsAppDigits(phones[0].display) : "";
                const dest = getDestinationDetails(order);
                const orderNotes = getOrderNotesSummary(order);
                const noteCount = (dest.note ? 1 : 0) + (orderNotes?.count || 0);
                const st = normalizeOrderStatus(order?.status);
                const isBusyRow = rowBusyId === id;

                return (
                  <div
                    key={id}
                    onClick={() => toggleOne(id)}
                    className={`cursor-pointer px-4 py-3.5 transition-colors ${
                      checked ? "bg-[#EFF4FC]" : "bg-white"
                    }`}
                  >
                    {/* Top: Checkbox + Name / Order + Status & Date (relative top, actual below) */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                              : "border-[#CBD5E1] bg-white"
                          }`}
                        >
                          {checked && <Check className="size-3" strokeWidth={2.5} />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[14.5px] font-bold leading-tight text-[#0D1A3D]">
                            {order?.customer?.name || "Customer"}
                          </p>
                          <Link
                            href={`/admin/orders/${encodeURIComponent(id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[10.5px] font-semibold text-[#475569] underline decoration-[#CBD5E1]"
                          >
                            <span>#{id}</span>
                          </Link>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end">
                        {renderShippingStatusBadge(st)}
                        <div className="mt-1 text-right leading-tight">
                          <p className="text-[10.5px] font-semibold text-[#0D1A3D]">
                            {formatRelativeTime(order?.createdAt || order?.date) || "-"}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {formatShortDateWithDay(order?.createdAt || order?.date)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Destination + Notes icon | Price + Tiny Paid Badge + Bundles */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pl-7">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${dMeta.badge}`}
                        >
                          <DIcon className="size-2.5" />
                          <span>{dest.isPickup ? dMeta.label : dest.primary}</span>
                        </span>
                        {noteCount > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setNotesModal({ open: true, order });
                            }}
                            aria-label={`View ${noteCount} ${noteCount === 1 ? "note" : "notes"}`}
                            className="inline-flex h-5 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-1.5 text-[10px] font-bold text-amber-800"
                          >
                            <StickyNote className="size-2.5" />
                            <span>{noteCount}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-right">
                        <span className="font-display text-[13px] font-bold tabular-nums text-[#0D1A3D]">
                          {formatNaira(order?.total || 0)}
                        </span>
                        {renderPaymentPill(order?.paymentStatus, true)}
                        <span className="text-[10.5px] text-[#64748B]">
                          · {getOrderUnitsText(order)}
                        </span>
                      </div>
                    </div>

                    {/* Phone Row: Clean tap-to-call links + WhatsApp */}
                    {phones.length > 0 && (
                      <div
                        className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-7"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {phones.map((ph, pIdx) => (
                          <a
                            key={`${id}-mph-${pIdx}`}
                            href={ph.tel}
                            className={`inline-flex items-center gap-1 tabular-nums ${
                              pIdx === 0
                                ? "text-xs font-semibold text-[#0D1A3D]"
                                : "text-[11px] font-medium text-[#64748B]"
                            }`}
                          >
                            <Phone
                              className={`size-3 ${
                                pIdx === 0 ? "text-emerald-600" : "text-[#94A3B8]"
                              }`}
                            />
                            <span>{ph.display}</span>
                          </a>
                        ))}
                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700"
                          >
                            <WhatsAppIcon className="size-3" />
                            <span>Chat</span>
                          </a>
                        )}
                      </div>
                    )}

                    {/* Actions Row */}
                    <div
                      className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 pl-7"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        {st === "Confirmed" && (
                          <button
                            type="button"
                            disabled={isBusyRow}
                            onClick={() => setPackModal({ open: true, order, readOnly: false })}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white"
                          >
                            <Package className="size-3" />
                            <span>{isBusyRow ? "..." : "Start Packing"}</span>
                          </button>
                        )}
                        {st === "Packing" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setPackModal({ open: true, order, readOnly: true })}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                            >
                              <ClipboardList className="size-3" />
                              <span>Items</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusyRow}
                              onClick={() =>
                                setConfirmStageModal({
                                  open: true,
                                  order,
                                  targetStatus: "Dispatched",
                                })
                              }
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-sky-600 px-3 text-[11px] font-semibold text-white"
                            >
                              <Truck className="size-3" />
                              <span>{isBusyRow ? "..." : "Shipping"}</span>
                            </button>
                          </>
                        )}
                        {st === "Dispatched" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setPackModal({ open: true, order, readOnly: true })}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                            >
                              <ClipboardList className="size-3" />
                              <span>Items</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusyRow}
                              onClick={() =>
                                setConfirmStageModal({
                                  open: true,
                                  order,
                                  targetStatus: "Delivered",
                                })
                              }
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11px] font-semibold text-white"
                            >
                              <CheckCircle2 className="size-3" />
                              <span>{isBusyRow ? "..." : "Delivered"}</span>
                            </button>
                          </>
                        )}
                        {st === "Delivered" && (
                          <button
                            type="button"
                            onClick={() => setPackModal({ open: true, order, readOnly: true })}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                          >
                            <ClipboardList className="size-3" />
                            <span>View Items</span>
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setLabelModal({ open: true, order })}
                        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D]"
                      >
                        <Eye className="size-3" />
                        <span>Label</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Sticky Selection Bar */}
      {selectedOrders.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DCE3EE] bg-white/95 px-4 py-3 shadow-[0_-10px_30px_-10px_rgba(13,26,61,0.18)] backdrop-blur-sm lg:left-64">
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3 py-1 text-xs font-bold text-white">
                <Scissors className="size-3" />
                {selectedOrders.length} selected
              </span>
              <div className="text-xs text-[#475569]">
                <span className="font-semibold text-[#0D1A3D]">
                  {estimatedSlips} {estimatedSlips === 1 ? "slip" : "slips"} · {estimatedSheets} A4{" "}
                  {estimatedSheets === 1 ? "sheet" : "sheets"}
                </span>
                {openSlots > 0 && (
                  <span className="ml-1 text-[#64748B]">({openSlots} open slot{openSlots === 1 ? "" : "s"})</span>
                )}
              </div>
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => setSelectedIds(new Set())}
                className="ml-auto flex size-7 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D] sm:ml-0"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                onClick={() => openModal("picklist")}
                className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
              >
                <ClipboardList className="size-3.5" />
                <span>Pick List</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                disabled={Boolean(bulkBusy)}
                onClick={() => void handleBulkStatus("Packing")}
                className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
              >
                <span>{bulkBusy === "Packing" ? "Updating..." : "Mark Packing"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                disabled={Boolean(bulkBusy)}
                onClick={() => void handleBulkStatus("Dispatched")}
                className="h-9 border-sky-200 bg-sky-50 px-3.5 text-xs font-semibold normal-case tracking-normal text-sky-800 hover:bg-sky-100"
              >
                <span>{bulkBusy === "Dispatched" ? "Updating..." : "Mark Shipping"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                disabled={Boolean(bulkBusy)}
                onClick={() => void handleBulkStatus("Delivered")}
                className="h-9 border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold normal-case tracking-normal text-emerald-800 hover:bg-emerald-100"
              >
                <span>{bulkBusy === "Delivered" ? "Updating..." : "Mark Delivered"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                shape="pill"
                onClick={() => openModal("sheets")}
                className="h-9 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#16285A]"
              >
                <Printer className="size-3.5" />
                <span>Print A4 Slips</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      <ShippingSlipsPrintModal
        open={printOpen}
        onOpenChange={setPrintOpen}
        orders={selectedOrders}
        initialTab={printTab}
      />

      <PackOrderModal
        open={packModal.open}
        onOpenChange={(open) => setPackModal((prev) => ({ ...prev, open }))}
        order={packModal.order}
        readOnly={packModal.readOnly}
        busy={Boolean(rowBusyId)}
        onConfirmPacked={async (order) => {
          await handleQuickStatus(order, "Packing");
          setPackModal({ open: false, order: null, readOnly: false });
        }}
      />

      <ConfirmShippingStageModal
        open={confirmStageModal.open}
        onOpenChange={(open) => setConfirmStageModal((prev) => ({ ...prev, open }))}
        order={confirmStageModal.order}
        targetStatus={confirmStageModal.targetStatus}
        busy={Boolean(rowBusyId)}
        onConfirm={async (order, targetStatus) => {
          await handleQuickStatus(order, targetStatus);
          setConfirmStageModal({ open: false, order: null, targetStatus: null });
        }}
      />

      <OrderNotesModal
        open={notesModal.open}
        onOpenChange={(open) => setNotesModal((prev) => ({ ...prev, open }))}
        order={notesModal.order}
        deliveryNote={notesModal.order ? getDestinationDetails(notesModal.order).note : ""}
        internalNotes={
          notesModal.order ? getOrderNotesSummary(notesModal.order)?.items || [] : []
        }
        formatDate={formatShortDateWithDay}
      />

      <LabelPreviewModal
        open={labelModal.open}
        onOpenChange={(open) => setLabelModal((prev) => ({ ...prev, open }))}
        order={labelModal.order}
      />
    </div>
  );
}
