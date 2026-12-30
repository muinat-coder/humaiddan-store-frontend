"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { matchesSmartSearch } from "@/lib/smart-search";
import {
  ArrowLeft,
  ArrowUpDown,
  Bike,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Package,
  PackageCheck,
  Phone,
  Printer,
  RefreshCw,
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
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import {
  ConfirmShippingStageModal,
  OrderNotesModal,
  PackOrderModal,
} from "@/components/admin/ShippingActionModals";

const OrderDocumentModal = dynamic(
  () =>
    import("@/components/admin/OrderDocumentModal").then(
      (m) => m.OrderDocumentModal
    ),
  { ssr: false }
);
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";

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
    badge: "bg-[#EEF2F8] text-[#0D1A3D] ring-[#C4D0E3]",
    tile: "bg-white text-[#0D1A3D] ring-[#C4D0E3]",
    soft: "bg-[#F3F5F9] ring-[#DCE2EC]",
    icon: Truck,
  },
  dispatch: {
    label: "Lagos rider",
    short: "Rider",
    badge: "bg-[#EFF5FA] text-[#2B5680] ring-[#C2D5E6]",
    tile: "bg-white text-[#2B5680] ring-[#C2D5E6]",
    soft: "bg-[#F5F9FC] ring-[#DCE8F2]",
    icon: Bike,
  },
  pickup: {
    label: "Shop pickup",
    short: "Shop pickup",
    badge: "bg-[#EFF7F2] text-[#235E42] ring-[#B7DEC9]",
    tile: "bg-white text-[#2F7A55] ring-[#B7DEC9]",
    soft: "bg-[#F3FAF6] ring-[#D6EBDF]",
    icon: Store,
  },
};

const STAGE_DOT = {
  Confirmed: "bg-[#0D1A3D]",
  Packing: "bg-blue-600",
  Dispatched: "bg-sky-500",
  Delivered: "bg-emerald-500",
};

function getNextStepText(stage, method, unitsText) {
  if (stage === "Confirmed") return `Pick and pack ${unitsText}`;
  if (stage === "Packing") {
    if (method === "park") return "Packed, send to the park";
    if (method === "pickup") return "Packed, ready for pickup";
    return "Packed, hand to the rider";
  }
  if (stage === "Dispatched") {
    if (method === "park") return "Waybilled, confirm it arrived";
    if (method === "pickup") return "Waiting for the customer to collect";
    return "With the rider, confirm delivery";
  }
  return "Handed over";
}

function InfoRow({ icon: Icon, tile, label, children, aside, className = "" }) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-[10px] ring-1 ring-inset ${tile}`}
      >
        <Icon className="size-[15px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-[#8494AB]">{label}</p>
        <div className="mt-0.5 text-[13px] leading-snug text-[#0D1A3D]">{children}</div>
      </div>
      {aside ? <div className="flex shrink-0 items-center gap-1.5 self-center">{aside}</div> : null}
    </div>
  );
}

const NEUTRAL_TILE = "bg-white text-[#64748B] ring-[#E8EDF4]";

const STAGE_SOFT = {
  Confirmed: "border-[#EDF0F6] bg-[#FAFBFE]",
  Packing: "border-[#E9EFFB] bg-[#F9FBFF]",
  Dispatched: "border-[#E6F1F8] bg-[#F8FBFE]",
  Delivered: "border-[#E4F2E9] bg-[#F8FCFA]",
};

export default function AdminShippingOrdersPage() {
  const liveApi = isApiConfigured();
  const mockOrders = useAdminStore((s) => s.orders);
  const updateMockOrderStatus = useAdminStore((s) => s.updateOrderStatus);
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [orders, setOrders] = useState(liveApi ? [] : mockOrders);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [methodFilter, setMethodFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [groupBy, setGroupBy] = useState("stage");
  const [sortOrder, setSortOrder] = useState("oldest");
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [docModal, setDocModal] = useState({
    open: false,
    orders: [],
    defaultTab: "delivery",
    defaultMode: "print",
  });
  const [bulkBusy, setBulkBusy] = useState("");
  const [rowBusyId, setRowBusyId] = useState("");
  const [packModal, setPackModal] = useState({ open: false, order: null, readOnly: false });
  const [notesModal, setNotesModal] = useState({ open: false, order: null });
  const [confirmStageModal, setConfirmStageModal] = useState({
    open: false,
    order: null,
    targetStatus: null,
  });

  useEffect(() => {
    function onKeyDown(e) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        !document.activeElement?.isContentEditable
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) {
        setOrders(mockOrders);
        setLoading(false);
        return;
      }
      if (silent) setRefreshing(true);
      try {
        const token = await getValidAccessToken();
        const res = await adminApi.getOrders(token, { limit: 100 });
        const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setOrders(rows);
      } catch (err) {
        toast.error(err?.message || "Could not load orders.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, mockOrders, getValidAccessToken]
  );

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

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
    let allSum = 0;
    const activeOrders = readyOrders.filter(
      (o) => normalizeOrderStatus(o?.status) !== "Delivered"
    );
    for (const o of activeOrders) {
      const m = String(o?.deliveryMethod || "dispatch").toLowerCase();
      allSum += Number(o?.total) || 0;
      if (m === "park") park += 1;
      else if (m === "pickup") pickup += 1;
      else dispatch += 1;
    }
    return { all: activeOrders.length, park, dispatch, pickup, allSum };
  }, [readyOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = readyOrders.filter((order) => {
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
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ta = new Date(a?.createdAt || a?.date || 0).getTime() || 0;
      const tb = new Date(b?.createdAt || b?.date || 0).getTime() || 0;
      return sortOrder === "oldest" ? ta - tb : tb - ta;
    });
  }, [readyOrders, methodFilter, stageFilter, query, sortOrder]);

  const stageTabs = useMemo(() => {
    const raw = [
      { id: "all", label: "Active", count: stageCounts.active, dot: null },
      { id: "Confirmed", label: "Confirmed", count: stageCounts.confirmed, dot: "bg-[#0D1A3D]" },
      { id: "Packing", label: "Packing", count: stageCounts.packing, dot: "bg-blue-600" },
      { id: "Dispatched", label: "Shipping", count: stageCounts.shipping, dot: "bg-sky-500" },
      { id: "Delivered", label: "Delivered", count: stageCounts.delivered, dot: "bg-emerald-500" },
    ];
    return raw.filter((t) => t.id === "all" || t.count > 0 || stageFilter === t.id);
  }, [stageCounts, stageFilter]);

  const filteredUnits = useMemo(() => {
    let bundles = 0;
    let bales = 0;
    let pieces = 0;
    for (const o of filtered) {
      for (const item of o?.items || []) {
        const qty = Number(item.quantity) || 1;
        const uType = String(item.unitType || "bundle").toLowerCase();
        if (uType === "bale") bales += qty;
        else if (uType === "piece" || uType === "single") pieces += qty;
        else bundles += qty;
      }
    }
    return [
      bundles > 0 && { value: bundles, label: bundles === 1 ? "bundle" : "bundles" },
      bales > 0 && { value: bales, label: bales === 1 ? "bale" : "bales" },
      pieces > 0 && { value: pieces, label: pieces === 1 ? "piece" : "pieces" },
    ].filter(Boolean);
  }, [filtered]);

  const packingProducts = useMemo(() => {
    const show = stageFilter === "Confirmed" || stageFilter === "Packing" || stageFilter === "Dispatched";
    if (!show) return [];
    const map = new Map();
    for (const o of filtered) {
      for (const item of o?.items || []) {
        const qty = Number(item.quantity) || 1;
        const key = item.sku || item.productId || item.name;
        const cur = map.get(key) || { key, name: item.name || "Product", qty: 0 };
        cur.qty += qty;
        map.set(key, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [filtered, stageFilter]);

  const METHOD_LABELS = {
    park: "Park waybill",
    dispatch: "Lagos rider",
    pickup: "Shop pickup",
  };

  const activeChips = [
    stageFilter !== "all" && {
      key: "stage",
      label: stageFilter === "Dispatched" ? "Shipping" : stageFilter,
      clear: () => setStageFilter("all"),
    },
    methodFilter !== "all" && {
      key: "method",
      label: METHOD_LABELS[methodFilter] || methodFilter,
      clear: () => setMethodFilter("all"),
    },
    query.trim() && {
      key: "query",
      label: `“${query.trim()}”`,
      clear: () => setQuery(""),
    },
  ].filter(Boolean);

  function clearAllFilters() {
    setStageFilter("all");
    setMethodFilter("all");
    setQuery("");
  }

  const groupedSections = useMemo(() => {
    if (groupBy === "delivery") {
      const specs = [
        { key: "park", label: "Park waybill", sub: "Interstate dispatch, Tue and Fri", dot: "bg-amber-500", icon: Truck, iconTone: "bg-amber-50 text-amber-700 ring-amber-200/80", badge: "bg-amber-50 text-amber-800 ring-amber-200/80" },
        { key: "dispatch", label: "Lagos rider", sub: "Same or next day delivery", dot: "bg-sky-500", icon: Bike, iconTone: "bg-sky-50 text-sky-700 ring-sky-200/80", badge: "bg-sky-50 text-sky-800 ring-sky-200/80" },
        { key: "pickup", label: "Shop pickup", sub: "Abule Egba, Mon to Fri", dot: "bg-emerald-500", icon: Store, iconTone: "bg-emerald-50 text-emerald-700 ring-emerald-200/80", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80" },
      ];
      return specs
        .map((spec) => ({
          ...spec,
          orders: filtered.filter(
            (o) => String(o?.deliveryMethod || "dispatch").toLowerCase() === spec.key
          ),
        }))
        .filter((s) => s.orders.length > 0);
    }

    const specs = [
      {
        key: "Confirmed",
        label: "Confirmed",
        sub: "Paid orders waiting to be packed",
        dot: "bg-[#0D1A3D]",
        icon: Package,
        iconTone: "bg-[#EEF2F9] text-[#0D1A3D] ring-[#CBD5E1]/70",
        badge: "bg-[#EEF2F9] text-[#0D1A3D] ring-[#CBD5E1]/70",
        match: (o) => normalizeOrderStatus(o?.status) === "Confirmed",
      },
      {
        key: "Packing",
        label: "Packing",
        sub: "Currently being packed - mark ready when done",
        dot: "bg-blue-600",
        icon: ClipboardList,
        iconTone: "bg-blue-50 text-blue-700 ring-blue-200/80",
        badge: "bg-blue-50 text-blue-800 ring-blue-200/80",
        match: (o) => normalizeOrderStatus(o?.status) === "Packing",
      },
      {
        key: "Dispatched:park",
        label: "Take to Park",
        sub: "Packed interstate waybills ready for park drop-off (Tue & Fri)",
        dot: "bg-amber-500",
        icon: Truck,
        iconTone: "bg-amber-50 text-amber-700 ring-amber-200/80",
        badge: "bg-amber-50 text-amber-800 ring-amber-200/80",
        match: (o) =>
          normalizeOrderStatus(o?.status) === "Dispatched" &&
          String(o?.deliveryMethod || "dispatch").toLowerCase() === "park",
      },
      {
        key: "Dispatched:dispatch",
        label: "Hand to Rider",
        sub: "Packed Lagos orders ready to give to the dispatch rider",
        dot: "bg-sky-500",
        icon: Bike,
        iconTone: "bg-sky-50 text-sky-700 ring-sky-200/80",
        badge: "bg-sky-50 text-sky-800 ring-sky-200/80",
        match: (o) =>
          normalizeOrderStatus(o?.status) === "Dispatched" &&
          String(o?.deliveryMethod || "dispatch").toLowerCase() === "dispatch",
      },
      {
        key: "Dispatched:pickup",
        label: "Awaiting Pickup",
        sub: "Packed and waiting for customer pickup at Abule Egba shop",
        dot: "bg-emerald-500",
        icon: Store,
        iconTone: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
        badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
        match: (o) =>
          normalizeOrderStatus(o?.status) === "Dispatched" &&
          String(o?.deliveryMethod || "dispatch").toLowerCase() === "pickup",
      },
      {
        key: "Delivered",
        label: "Delivered",
        sub: "Completed deliveries and pickups",
        dot: "bg-emerald-500",
        icon: CheckCircle2,
        iconTone: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
        badge: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
        match: (o) => normalizeOrderStatus(o?.status) === "Delivered",
      },
    ];
    return specs
      .map((spec) => ({
        key: spec.key,
        label: spec.label,
        sub: spec.sub,
        dot: spec.dot,
        icon: spec.icon,
        iconTone: spec.iconTone,
        badge: spec.badge,
        orders: filtered.filter(spec.match),
      }))
      .filter((s) => s.orders.length > 0);
  }, [filtered, groupBy]);

  function toggleGroupSelection(groupOrders) {
    const ids = groupOrders.map((o) => getOrderId(o));
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        for (const id of ids) next.delete(id);
      } else {
        for (const id of ids) next.add(id);
      }
      return next;
    });
  }

  const selectedOrders = useMemo(
    () => readyOrders.filter((o) => selectedIds.has(getOrderId(o))),
    [readyOrders, selectedIds]
  );

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((o) => selectedIds.has(getOrderId(o)));

  const selectedStatuses = useMemo(
    () => new Set(selectedOrders.map((o) => normalizeOrderStatus(o.status))),
    [selectedOrders]
  );
  const canBulkPickList =
    selectedStatuses.has("Confirmed") || selectedStatuses.has("Packing");
  const canBulkPack = selectedStatuses.has("Confirmed");
  const canBulkShip = selectedStatuses.has("Packing");
  const canBulkDeliver = selectedStatuses.has("Dispatched");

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

  function openDocModal({ targets, tab = "delivery", mode = "print" }) {
    const list = Array.isArray(targets) ? targets.filter(Boolean) : [];
    if (list.length === 0) {
      toast.info("Select at least one order first.");
      return;
    }
    setDocModal({
      open: true,
      orders: list,
      defaultTab: tab,
      defaultMode: mode,
    });
  }

  const kpiCards = [
    {
      key: "all",
      label: "Ready to ship",
      value: counts.all,
      sub: counts.all > 0 ? `${formatNaira(counts.allSum)} in the queue` : "Queue is clear",
      icon: PackageCheck,
      tile: "bg-[#EEF2FB] text-[#22417E] ring-[#D8E2F5]",
      activeCls: "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/12",
      hover: "hover:border-[#0D1A3D]/40",
    },
    {
      key: "park",
      label: "Park waybill",
      value: counts.park,
      sub: "Dispatches Tue and Fri",
      icon: Truck,
      tile: "bg-[#FEF8EA] text-[#8E6514] ring-[#E9D5A1]",
      activeCls: "border-amber-500 ring-2 ring-amber-500/20",
      hover: "hover:border-amber-400",
    },
    {
      key: "dispatch",
      label: "Lagos rider",
      value: counts.dispatch,
      sub: "Same or next day",
      icon: Bike,
      tile: "bg-sky-50 text-sky-700 ring-sky-600/15",
      activeCls: "border-sky-600 ring-2 ring-sky-500/20",
      hover: "hover:border-sky-400",
    },
    {
      key: "pickup",
      label: "Shop pickup",
      value: counts.pickup,
      sub: "Abule Egba, Mon to Fri",
      icon: Store,
      tile: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
      activeCls: "border-emerald-600 ring-2 ring-emerald-500/20",
      hover: "hover:border-emerald-400",
    },
  ];

  return (
    <div className={`space-y-5 ${selectedOrders.length > 0 ? "pb-36 lg:pb-28" : "pb-8"}`}>
      <AdminPageHeader
        title="Shipping Orders"
        description="Pick, pack and hand over paid orders, from confirmed to delivered."
        actions={
          <>
            <button
              type="button"
              disabled={refreshing || !liveApi}
              onClick={() => void loadOrders({ silent: true })}
              title="Refresh shipping queue"
              aria-label="Refresh shipping queue"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#526379] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] hover:text-[#0D1A3D] disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
            <Link
              href="/admin/orders"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>All Orders</span>
            </Link>
            {/* Share default on mobile; Print default on desktop */}
            <button
              type="button"
              disabled={selectedOrders.length === 0}
              onClick={() => openDocModal({ targets: selectedOrders, tab: "delivery", mode: "share" })}
              className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#2F7A55] px-4 text-xs font-semibold text-white shadow-xs transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2F7A55]/35 sm:hidden"
            >
              <WhatsAppIcon className="size-3.5" />
              <span>
                Share{selectedOrders.length > 0 ? ` (${selectedOrders.length})` : ""}
              </span>
            </button>
            <button
              type="button"
              disabled={selectedOrders.length === 0}
              onClick={() => openDocModal({ targets: selectedOrders, tab: "delivery", mode: "print" })}
              title={selectedOrders.length === 0 ? "Select orders to print their slips" : undefined}
              className="hidden h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:bg-[#0D1A3D]/35 sm:inline-flex"
            >
              <Printer className="size-3.5" aria-hidden="true" />
              <span>
                Print{selectedOrders.length > 0 ? ` (${selectedOrders.length})` : ""}
              </span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = methodFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              aria-pressed={active}
              onClick={() => setMethodFilter(active && card.key !== "all" ? "all" : card.key)}
              className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-colors sm:p-5 ${card.hover} ${
                active ? card.activeCls : "border-[#E3EAF4]"
              }`}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
                  {card.label}
                </p>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset sm:size-9 ${card.tile}`}
                >
                  <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
                {loading ? (
                  <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
                ) : (
                  card.value
                )}
              </p>
              <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] tabular-nums sm:mt-2.5 sm:text-xs">
                {loading ? (
                  <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
                ) : (
                  card.sub
                )}
              </p>
            </button>
          );
        })}
      </div>

      {/* Streamlined Stage Tabs & Single-Row Control Bar */}
      <section
        aria-label="Filter shipping orders"
        className="min-w-0 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]"
      >
        <div
          role="tablist"
          aria-label="Fulfillment stage"
          className="flex items-end gap-1 overflow-x-auto border-b border-[#E3EAF4] bg-[#F8FAFC] px-3 pt-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
        >
          {stageTabs.map((tab) => {
            const selected = stageFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setStageFilter(tab.id)}
                className={`relative -mb-px flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-t-xl border px-3 text-[12px] transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0D1A3D]/40 sm:px-3.5 ${
                  selected
                    ? "z-10 border-[#E3EAF4] border-b-white bg-white font-semibold text-[#0D1A3D]"
                    : "border-transparent bg-transparent font-medium text-[#64748B] hover:text-[#0D1A3D]"
                }`}
              >
                {tab.dot && (
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${tab.dot} ${
                      selected ? "opacity-100" : "opacity-75"
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-none tabular-nums transition-colors ${
                    selected
                      ? "bg-[#0D1A3D] text-white"
                      : "bg-[#E6ECF5] text-[#526379]"
                  }`}
                >
                  {loading ? "–" : tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="group/search relative flex min-w-0 flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-3.5 size-4 text-[#94A3B8] transition-colors group-focus-within/search:text-[#0D1A3D]"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              aria-label="Search shipping orders"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search order, name, phone or park"
              className="h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-12 text-base sm:text-[13px] text-[#0D1A3D] transition-colors placeholder:text-[#94A3B8] hover:border-[#C9D4E3] focus:border-[#0D1A3D]/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/[0.06] [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#EEF2F7] hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute right-3 hidden h-5 min-w-5 items-center justify-center rounded border border-[#DCE3EE] bg-white px-1.5 font-mono text-[11px] text-[#64748B] shadow-[0_1px_0_#DCE3EE] sm:inline-flex"
              >
                /
              </kbd>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            <div
              role="radiogroup"
              aria-label="Group orders by"
              className="inline-flex h-10 items-center gap-0.5 rounded-xl bg-[#F1F4F9] p-1 text-xs"
            >
              {[
                { id: "stage", label: "Stage" },
                { id: "delivery", label: "Delivery" },
              ].map((opt) => {
                const active = groupBy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setGroupBy(opt.id)}
                    className={`h-8 cursor-pointer rounded-lg px-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D1A3D]/40 ${
                      active
                        ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08),0_0_0_1px_rgba(13,26,61,0.06)]"
                        : "text-[#64748B] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === "oldest" ? "newest" : "oldest"))}
              title="Toggle queue sort order"
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#0D1A3D]"
            >
              <ArrowUpDown className="size-3.5 text-[#64748B]" aria-hidden="true" />
              <span>{sortOrder === "oldest" ? "Oldest first" : "Newest first"}</span>
            </button>

            <button
              type="button"
              onClick={toggleAllVisible}
              disabled={filtered.length === 0}
              className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors disabled:opacity-45 ${
                allVisibleSelected
                  ? "border-[#0D1A3D]/25 bg-[#EEF2F9] text-[#0D1A3D]"
                  : "border-[#DCE3EE] bg-white text-[#0D1A3D] hover:border-[#94A3B8]"
              }`}
            >
              <CheckCircle2 className="size-3.5" />
              <span>{allVisibleSelected ? "Clear selection" : `Select all (${filtered.length})`}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#EEF2F7] bg-[#FAFBFD] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[13px] text-[#5B6C84] tabular-nums" aria-live="polite">
              {loading ? (
                "Loading orders…"
              ) : (
                <>
                  <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "order" : "orders"}
                  {filteredUnits.map((unit) => (
                    <span key={unit.label}>
                      <span className="mx-1.5 text-[#CBD5E1]">·</span>
                      <span className="font-semibold text-[#0D1A3D]">{unit.value}</span>{" "}
                      {unit.label}
                    </span>
                  ))}
                </>
              )}
            </p>

            {activeChips.length > 0 && (
              <>
                <span aria-hidden="true" className="hidden h-4 w-px bg-[#E3EAF4] sm:block" />
                <ul className="flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <li key={chip.key}>
                      <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={`Remove filter ${chip.label}`}
                        className="inline-flex h-7 max-w-[220px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3EAF4] bg-white pl-2.5 pr-1.5 text-xs font-medium text-[#0D1A3D] transition-colors hover:border-[#C9D4E3] hover:bg-[#F7F9FC]"
                      >
                        <span className="truncate">{chip.label}</span>
                        <X className="size-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {activeChips.length > 1 && (
                    <li>
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="inline-flex h-7 cursor-pointer items-center px-1.5 text-xs font-semibold text-[#8E6514] underline-offset-4 transition-colors hover:text-[#0D1A3D] hover:underline"
                      >
                        Clear all
                      </button>
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>
        </div>

        {packingProducts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-sky-100 bg-sky-50/60 px-3 py-3 text-xs sm:px-4">
            <span className="mr-1 inline-flex items-center gap-1.5 font-semibold text-sky-900">
              <PackageCheck className="size-4 text-sky-700" aria-hidden="true" />
              <span>To pack</span>
            </span>
            {packingProducts.map((prod) => (
              <span
                key={prod.key}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-sky-200/80 bg-white px-2.5 text-xs text-[#0D1A3D] tabular-nums"
              >
                <span className="font-medium">{prod.name}</span>
                <span className="font-semibold text-sky-800">×{prod.qty}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Grouped fulfillment cards */}
      <div className="space-y-12 pt-3">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white"
              >
                <div className="flex items-start gap-3 px-5 pt-5">
                  <div className="size-[18px] rounded-md bg-[#EEF2F7]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 rounded bg-[#EEF2F7]" />
                    <div className="h-3 w-52 rounded bg-[#F1F5F9]" />
                  </div>
                  <div className="h-10 w-16 rounded-lg bg-[#F1F5F9]" />
                </div>
                <div className="mx-5 mt-4 h-[84px] rounded-xl bg-[#F6F8FB]" />
                <div className="mt-4 flex items-center justify-between border-t border-[#F0F3F8] px-5 py-3.5">
                  <div className="h-4 w-44 rounded bg-[#EEF2F7]" />
                  <div className="h-9 w-32 rounded-full bg-[#E6ECF5]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E3EAF4] bg-white px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#5B6C84]">
              <Truck className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-2 font-display text-[15px] font-semibold text-[#0D1A3D]">
              No orders to ship here
            </p>
            <p className="max-w-sm text-[13px] leading-relaxed text-[#64748B]">
              Paid orders show up here once they are confirmed, and stay until they are delivered.
            </p>
            {activeChips.length > 0 ? (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
              >
                Clear filters
              </button>
            ) : (
              <Link
                href="/admin/orders"
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
              >
                View all orders
              </Link>
            )}
          </div>
        ) : (
          groupedSections.map((section) => {
            const sectionAllSelected =
              section.orders.length > 0 &&
              section.orders.every((o) => selectedIds.has(getOrderId(o)));

            return (
              <section
                key={section.key}
                aria-label={`${section.label} orders`}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E8EDF4] px-1 pb-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {section.icon && (() => {
                      const SectionIcon = section.icon;
                      return (
                        <span
                          aria-hidden="true"
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${section.iconTone || "bg-[#EEF2F9] text-[#0D1A3D] ring-[#CBD5E1]/70"}`}
                        >
                          <SectionIcon className="size-4" strokeWidth={1.9} />
                        </span>
                      );
                    })()}
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                        {section.label}
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EEF2F7] px-1.5 text-[11px] font-semibold tabular-nums text-[#526379]">
                          {section.orders.length}
                        </span>
                      </h2>
                      <p className="mt-0.5 text-xs text-[#64748B]">{section.sub}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleGroupSelection(section.orders)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/25 ${
                      sectionAllSelected
                        ? "border-[#0D1A3D]/25 bg-[#EEF2F9] text-[#0D1A3D] hover:bg-[#E2E9F5]"
                        : "border-[#DCE3EE] bg-white text-[#526379] hover:border-[#94A3B8] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Check className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
                    <span>{sectionAllSelected ? "All selected" : "Select all"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  {section.orders.map((order) => {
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
                    const unitsText = getOrderUnitsText(order);
                    const placedAt = order?.createdAt || order?.date;
                    const pickupDate =
                      dest.isPickup && dest.note && /preferred/i.test(dest.note) ? dest.note : "";
                    const notePreview =
                      orderNotes?.latestText || (dest.note && !pickupDate ? dest.note : "");
                    const customerName = order?.customer?.name || "Customer";
                    const customerId = order?.user || order?.userId;

                    return (
                      <article
                        key={id}
                        onClick={() => toggleOne(id)}
                        className={`group relative flex cursor-pointer flex-col rounded-2xl border transition-[border-color,background-color,box-shadow,transform] duration-150 ${
                          checked
                            ? "-translate-y-[1px] border-[#9BB6DC] bg-[#F6F9FE] ring-2 ring-[#B8CDE8]/55 shadow-[0_10px_28px_-14px_rgba(13,26,61,0.18)]"
                            : "border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] hover:border-[#C9D4E3] hover:shadow-[0_10px_28px_-18px_rgba(13,26,61,0.22)]"
                        }`}
                      >
                        {/* Who and what */}
                        <div className="flex items-start gap-3 px-5 pt-5">
                          <button
                            type="button"
                            aria-label={`Select order ${id}`}
                            aria-pressed={checked}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleOne(id);
                            }}
                            className={`mt-[2px] flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-[color,background-color,border-color,opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B4C8C]/35 focus-visible:ring-offset-1 ${
                              checked
                                ? "border-[#2B4C8C] bg-[#2B4C8C] text-white shadow-[0_1px_4px_rgba(43,76,140,0.28)]"
                                : "border-[#CBD5E1] bg-white group-hover:border-[#94A3B8]"
                            }`}
                          >
                            {checked && <Check className="size-3.5" strokeWidth={2.75} />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              {customerId ? (
                                <Link
                                  href={`/admin/customers/${encodeURIComponent(String(customerId))}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-block max-w-full truncate align-top font-display text-[16px] font-bold leading-snug tracking-[-0.018em] text-[#0D1A3D] underline-offset-4 hover:underline"
                                >
                                  {customerName}
                                </Link>
                              ) : (
                                <p className="truncate font-display text-[16px] font-bold leading-snug tracking-[-0.018em] text-[#0D1A3D]">
                                  {customerName}
                                </p>
                              )}
                              {checked && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E5EEF9] px-2 py-0.5 text-[10.5px] font-semibold text-[#234173] ring-1 ring-inset ring-[#C8D8EE]">
                                  <Check className="size-2.5" strokeWidth={2.8} aria-hidden="true" />
                                  Selected
                                </span>
                              )}
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-[#94A3B8] tabular-nums">
                              <Link
                                href={`/admin/orders/${encodeURIComponent(id)}`}
                                onClick={(e) => e.stopPropagation()}
                                className="font-mono text-[11.5px] text-[#64748B] underline-offset-4 hover:text-[#0D1A3D] hover:underline"
                              >
                                #{id}
                              </Link>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#334155]">
                                {formatNaira(order?.total || 0)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span title={formatShortDateWithDay(placedAt)}>
                                {formatRelativeTime(placedAt) || "-"}
                              </span>
                            </p>
                          </div>

                          {Array.isArray(order?.items) && order.items.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPackModal({ open: true, order, readOnly: st !== "Confirmed" });
                              }}
                              title="View items"
                              aria-label={`View items for order ${id}`}
                              className="group/items flex shrink-0 cursor-pointer flex-col items-end gap-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/30"
                            >
                              <OrderThumbStack items={order.items} size="sm" />
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#64748B] transition-colors group-hover/items:text-[#0D1A3D]">
                                {unitsText}
                                <ChevronRight className="size-3" aria-hidden="true" />
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Where and how to reach them */}
                        <div
                          className="mx-5 mt-4 grid gap-2 sm:grid-cols-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <InfoRow
                            icon={DIcon}
                            tile={dMeta.tile}
                            label={dMeta.label}
                            className={`rounded-xl p-3.5 ring-1 ring-inset ${dMeta.soft}`}
                          >
                            {dest.isPickup ? (
                              <>
                                <span className="block truncate font-medium">
                                  {pickupDate
                                    ? pickupDate.replace(/^preferred[^:]*:\s*/i, "")
                                    : "Any day, Mon to Fri"}
                                </span>
                                <span className="block truncate text-xs text-[#64748B]">
                                  {pickupDate ? "Preferred pickup day" : "Abule Egba shop"}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="block truncate font-medium">{dest.primary}</span>
                                {dest.secondary && (
                                  <span className="block truncate text-xs text-[#64748B]">
                                    {dest.secondary}
                                  </span>
                                )}
                              </>
                            )}
                          </InfoRow>

                          <InfoRow
                            icon={Phone}
                            tile={NEUTRAL_TILE}
                            label="Contact"
                            className="rounded-xl bg-[#FAFBFC] p-3.5 ring-1 ring-inset ring-[#EEF1F5]"
                            aside={
                              waDigits ? (
                                <a
                                  href={`https://wa.me/${waDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`WhatsApp ${customerName}`}
                                  title="Chat on WhatsApp"
                                  className="flex size-8 items-center justify-center rounded-full bg-[#F3FBF6] text-[#15803D] ring-1 ring-inset ring-[#D9EDE1] transition-colors hover:bg-[#E9F7EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]/30"
                                >
                                  <WhatsAppIcon className="size-3.5" />
                                </a>
                              ) : null
                            }
                          >
                            {phones.length > 0 ? (
                              <>
                                <a
                                  href={phones[0].tel}
                                  title={`Call ${phones[0].display}`}
                                  className="block truncate font-medium tabular-nums underline-offset-4 hover:underline"
                                >
                                  {phones[0].display}
                                </a>
                                {phones.slice(1).map((ph, pIdx) => (
                                  <a
                                    key={`${id}-ph-${pIdx}`}
                                    href={ph.tel}
                                    className="block truncate text-xs tabular-nums text-[#64748B] underline-offset-4 hover:text-[#0D1A3D] hover:underline"
                                  >
                                    Tel {pIdx + 2}: {ph.display}
                                  </a>
                                ))}
                              </>
                            ) : (
                              <span className="text-[#94A3B8]">No phone on file</span>
                            )}
                          </InfoRow>
                        </div>

                        {notePreview && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setNotesModal({ open: true, order });
                            }}
                            title={orderNotes?.tooltip || dest.note || "View notes"}
                            className="mx-5 mt-2 flex cursor-pointer items-center gap-2 rounded-xl bg-[#FFFCF6] ring-1 ring-inset ring-[#F5EBD3] px-3 py-2 text-left text-xs leading-relaxed text-[#6B5A2E] transition-colors hover:bg-[#FDF7EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A13B]/40"
                          >
                            <StickyNote
                              className="size-3.5 shrink-0 text-[#B58A2A]"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-1 min-w-0 flex-1">{notePreview}</span>
                            {noteCount > 1 && (
                              <span className="shrink-0 font-medium text-[#8E6514] tabular-nums">
                                +{noteCount - 1}
                              </span>
                            )}
                          </button>
                        )}

                        <div aria-hidden="true" className="min-h-4 flex-1" />

                        {/* What to do next */}
                        <div
                          className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-b-2xl border-t px-5 py-3.5 transition-colors duration-150 ${
                            checked ? "border-[#D6E3F4] bg-[#ECF2FB]" : STAGE_SOFT[st] || STAGE_SOFT.Confirmed
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[#8494AB]">
                              {st === "Delivered" ? "Status" : "Next step"}
                            </p>
                            <p className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] font-medium text-[#0D1A3D]">
                              <span
                                aria-hidden="true"
                                className={`size-1.5 shrink-0 rounded-full ${STAGE_DOT[st] || STAGE_DOT.Confirmed}`}
                              />
                              <span className="truncate">{getNextStepText(st, mKey, unitsText)}</span>
                            </p>
                          </div>

                          <div className="ml-auto flex flex-wrap items-center gap-1.5">
                            {/* Share default on mobile; Print default on desktop */}
                            <button
                              type="button"
                              onClick={() => openDocModal({ targets: [order], tab: "delivery", mode: "share" })}
                              title="Share, download or print delivery slip or receipt"
                              className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-3 text-xs font-semibold text-[#235E42] transition-colors active:scale-[0.98] active:bg-[#DCF0E4] sm:hidden"
                            >
                              <WhatsAppIcon className="size-3.5" />
                              <span>Share</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDocModal({ targets: [order], tab: "delivery", mode: "print" })}
                              title="Print, download or share delivery slip or receipt"
                              className="hidden h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-[#F3F5F9] px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#E6ECF5] active:scale-[0.98] sm:inline-flex"
                            >
                              <Printer className="size-3.5" aria-hidden="true" />
                              <span>Print</span>
                            </button>

                            {st === "Confirmed" && (
                              <button
                                type="button"
                                disabled={isBusyRow}
                                onClick={() => setPackModal({ open: true, order, readOnly: false })}
                                className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-[background-color,transform] hover:bg-[#162857] active:scale-[0.98] disabled:opacity-50 sm:h-9"
                              >
                                <Package className="size-3.5" aria-hidden="true" />
                                <span>{isBusyRow ? "Updating…" : "Pack order"}</span>
                              </button>
                            )}

                            {st === "Packing" && (
                              <button
                                type="button"
                                disabled={isBusyRow}
                                onClick={() =>
                                  setConfirmStageModal({ open: true, order, targetStatus: "Dispatched" })
                                }
                                className={`inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition-[background-color,transform] active:scale-[0.98] disabled:opacity-50 sm:h-9 ${
                                  mKey === "park"
                                    ? "bg-[#0D1A3D] hover:bg-[#162857]"
                                    : mKey === "pickup"
                                      ? "bg-[#2F7A55] hover:bg-[#266646]"
                                      : "bg-[#2B5680] hover:bg-[#224669]"
                                }`}
                              >
                                <DIcon className="size-3.5" aria-hidden="true" />
                                <span>
                                  {isBusyRow
                                    ? "Updating…"
                                    : mKey === "park"
                                      ? "Take to park"
                                      : mKey === "pickup"
                                        ? "Awaiting pickup"
                                        : "Give to rider"}
                                </span>
                              </button>
                            )}

                            {st === "Dispatched" && (
                              <button
                                type="button"
                                disabled={isBusyRow}
                                onClick={() =>
                                  setConfirmStageModal({ open: true, order, targetStatus: "Delivered" })
                                }
                                className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#2F7A55] px-4 text-xs font-semibold text-white transition-[background-color,transform] hover:bg-[#266646] active:scale-[0.98] disabled:opacity-50 sm:h-9"
                              >
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                <span>
                                  {isBusyRow
                                    ? "Updating…"
                                    : mKey === "pickup"
                                      ? "Mark picked up"
                                      : "Confirm delivered"}
                                </span>
                              </button>
                            )}

                            {st === "Delivered" && (
                              <span className="inline-flex h-10 items-center gap-1.5 px-1 text-xs font-medium text-[#2F7A55] sm:h-9">
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                Delivered
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Sticky Selection Bar (floats cleanly above Mobile Bottom Nav) */}
      {selectedOrders.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-[#DCE3EE] bg-white/98 px-4 py-2.5 shadow-[0_-10px_30px_-10px_rgba(13,26,61,0.18)] lg:bottom-0 lg:left-[var(--admin-sidebar-w,13.75rem)] lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pt-3 xl:left-[var(--admin-sidebar-w,16rem)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3 py-1 text-xs font-bold text-white tabular-nums">
                <Check className="size-3" strokeWidth={2.5} />
                {selectedOrders.length} selected
              </span>
              <span className="text-xs text-[#475569]">
                Ready to print (80mm / A4 / A5)
              </span>
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => setSelectedIds(new Set())}
                className="ml-auto flex size-7 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D] sm:ml-0"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {canBulkPickList && (
                <button
                  type="button"
                  onClick={() => openDocModal({ targets: selectedOrders, tab: "picklist", mode: "print" })}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#334155] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] active:scale-[0.98]"
                >
                  <ClipboardList className="size-3.5" />
                  <span>Pick List</span>
                </button>
              )}
              {canBulkPack && (
                <button
                  type="button"
                  disabled={Boolean(bulkBusy)}
                  onClick={() => void handleBulkStatus("Packing")}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-[#F3F5F9] px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#E6ECF5] active:scale-[0.98] disabled:opacity-50"
                >
                  <Package className="size-3.5" aria-hidden="true" />
                  <span>{bulkBusy === "Packing" ? "Updating..." : "Mark Packing"}</span>
                </button>
              )}
              {canBulkShip && (
                <button
                  type="button"
                  disabled={Boolean(bulkBusy)}
                  onClick={() => void handleBulkStatus("Dispatched")}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#C2D5E6] bg-[#EFF5FA] px-3 text-xs font-semibold text-[#2B5680] transition-colors hover:bg-[#E0ECF6] active:scale-[0.98] disabled:opacity-50"
                >
                  <Truck className="size-3.5" aria-hidden="true" />
                  <span>{bulkBusy === "Dispatched" ? "Updating..." : "Mark Shipping"}</span>
                </button>
              )}
              {canBulkDeliver && (
                <button
                  type="button"
                  disabled={Boolean(bulkBusy)}
                  onClick={() => void handleBulkStatus("Delivered")}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-3 text-xs font-semibold text-[#235E42] transition-colors hover:bg-[#DCF0E4] active:scale-[0.98] disabled:opacity-50"
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>{bulkBusy === "Delivered" ? "Updating..." : "Mark Delivered"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openDocModal({ targets: selectedOrders, tab: "delivery", mode: "share" })}
                className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#2F7A55] px-4 text-xs font-semibold text-white shadow-xs transition-colors active:scale-[0.98] sm:hidden"
              >
                <WhatsAppIcon className="size-3.5" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => openDocModal({ targets: selectedOrders, tab: "delivery", mode: "print" })}
                className="hidden h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#16285A] active:scale-[0.98] sm:inline-flex"
              >
                <Printer className="size-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {docModal.open && (
        <OrderDocumentModal
          open={docModal.open}
          onOpenChange={(open) => setDocModal((prev) => ({ ...prev, open }))}
          orders={docModal.orders}
          defaultTab={docModal.defaultTab}
          defaultMode={docModal.defaultMode}
          defaultFormat="80mm"
        />
      )}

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
    </div>
  );
}
