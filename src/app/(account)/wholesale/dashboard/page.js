"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  Bell,
  Building2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Minus,
  Package,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import { catalogService, getBundleSize, getUnitPriceForRole } from "@/services";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { downloadOrderInvoicePdf, downloadOrderReceiptPdf } from "@/lib/receipt-pdf";
import { CUSTOMER_ROLES, NIGERIAN_STATES, STORE_INFO } from "@/lib/constants";
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const DELIVERY_SHORT = {
  pickup: "Shop pickup",
  dispatch: "Lagos dispatch",
  park: "Park · Tue & Fri",
};

function getMemberCode(user) {
  const raw = String(user?._id || user?.id || user?.email || "");
  if (!raw) return "HMD-PARTNER";
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return `HMD-${cleaned || "PARTNER"}`;
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "WP";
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

function buildCsvAndDownload(orders) {
  const header = [
    "Order Reference",
    "Date",
    "Delivery Method",
    "Total Pieces",
    "Payment Status",
    "Order Status",
    "Subtotal (NGN)",
    "Discount (NGN)",
    "Total (NGN)",
  ];
  const rows = orders.map((o) => {
    const ref = o.orderRef || o._id || o.id || "";
    const pcs = Array.isArray(o.items)
      ? o.items.reduce(
          (sum, item) =>
            sum + Number(item.totalPieces || (item.quantity || 1) * (item.bundleSize || 10)),
          0
        )
      : Number(o.totalPieces) || 0;
    return [
      ref,
      o.createdAt ? String(o.createdAt).slice(0, 10) : "",
      DELIVERY_SHORT[o.deliveryMethod] || o.deliveryMethod || "",
      pcs,
      o.paymentStatus || "Awaiting Verification",
      o.status || "Pending",
      Number(o.subtotal || o.total || 0),
      Number(o.discount || 0),
      Number(o.total || 0),
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(",");
  });
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `humaiddan-wholesale-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function EmptyBlock({ icon: Icon, title, description, actionLabel, onAction, actionHref }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-gray-100 text-gray-500 ring-1 ring-gray-200/70">
        <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-display text-[15px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-gray-500">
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
      {actionLabel && onAction && !actionHref && (
        <Button
          type="button"
          size="sm"
          shape="rounded"
          onClick={onAction}
          className="mt-5 bg-[#0D1A3D] px-5 text-white hover:bg-[#162857]"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function OrdersTable({
  orders,
  expandedOrderId,
  onToggle,
  onDownloadPdf,
  onViewReceipt,
  onReorder,
  downloadingPdfId,
  openingReceiptId,
  pageSize = 8,
  sortable = true,
}) {
  const [sortConfig, setSortConfig] = useState({ key: null, dir: null });
  const [page, setPage] = useState(1);

  const toggleSort = (key) => {
    if (!sortable) return;
    setPage(1);
    setSortConfig((prev) => {
      if (prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return { key: null, dir: null };
    });
  };

  const sortedOrders = useMemo(() => {
    if (!sortConfig.key || !sortConfig.dir) return orders;
    return [...orders].sort((a, b) => {
      let av = "";
      let bv = "";
      if (sortConfig.key === "ref") {
        av = String(a.orderRef || a.id || "");
        bv = String(b.orderRef || b.id || "");
      } else if (sortConfig.key === "date") {
        av = new Date(a.createdAt || a.date || 0).getTime();
        bv = new Date(b.createdAt || b.date || 0).getTime();
      } else if (sortConfig.key === "total") {
        av = Number(a.total) || 0;
        bv = Number(b.total) || 0;
      } else {
        av = String(a[sortConfig.key] || "");
        bv = String(b[sortConfig.key] || "");
      }
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortConfig.dir === "asc" ? cmp : -cmp;
    });
  }, [orders, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = sortedOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  const renderSortIcon = (key) => {
    if (!sortable) return null;
    if (sortConfig.key !== key) {
      return <ArrowUpDown className="size-3 shrink-0 text-[#8396ae] opacity-60" />;
    }
    return sortConfig.dir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#9A7A2E]" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#9A7A2E]" />
    );
  };

  const renderExpanded = (order, ref) => {
    const destination = order.shippingAddress?.preferredPark
      ? `Park: ${order.shippingAddress.preferredPark}, ${order.shippingAddress.city}, ${order.shippingAddress.state}`
      : [
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
        ]
          .filter(Boolean)
          .join(", ");

    const whatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
      `Hello ${STORE_INFO.name} Wholesale Desk, I'd like an update on my order ${ref} (${formatNaira(order.total || 0)}).`
    )}`;

    return (
      <div className="space-y-3.5">
        {Array.isArray(order.items) && order.items.length > 0 && (
          <ul className="divide-y divide-[#eef2f8] overflow-hidden rounded-xl border border-[#e3eaf4] bg-white">
            {order.items.map((item, idx) => {
              const pcs =
                item.totalPieces ||
                (item.quantity || 1) * (item.bundleSize || 10);
              return (
                <li
                  key={`${item.productId || item.sku || idx}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image ? (
                      <div className="relative aspect-[4/5] w-9 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-[#e3eaf4]">
                        <Image
                          src={item.image}
                          alt={item.name || "Product"}
                          fill
                          sizes="36px"
                          className="object-cover object-[50%_18%]"
                        />
                      </div>
                    ) : (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f7fc] text-[#4a607a] ring-1 ring-[#e3eaf4]">
                        <Package className="size-4" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-[#5d7087] tabular-nums">
                        Qty {item.quantity || 1} · {pcs} pcs
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-sans text-[13px] font-semibold text-[#0D1A3D] tabular-nums">
                    {formatNaira(
                      item.lineTotal ?? (item.unitPrice || 0) * (item.quantity || 1)
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs text-[#526379]">
            {destination && (
              <p>
                <span className="font-semibold text-[#0D1A3D]">Destination:</span>{" "}
                {destination}
              </p>
            )}
            {order.transferReference && (
              <p>
                <span className="font-semibold text-[#0D1A3D]">Transfer ref:</span>{" "}
                {order.transferReference}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="rounded"
              disabled={downloadingPdfId === `${ref}:receipt`}
              onClick={(e) => {
                e.stopPropagation();
                onDownloadPdf(order, "receipt");
              }}
              className="h-8 border-[#e3eaf4] bg-white text-xs text-[#0D1A3D] hover:bg-[#f4f7fc]"
            >
              <Download className="size-3.5" />
              <span>
                {downloadingPdfId === `${ref}:receipt` ? "Generating…" : "Receipt PDF"}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="rounded"
              disabled={downloadingPdfId === `${ref}:invoice`}
              onClick={(e) => {
                e.stopPropagation();
                onDownloadPdf(order, "invoice");
              }}
              className="h-8 border-[#e3eaf4] bg-white text-xs text-[#0D1A3D] hover:bg-[#f4f7fc]"
            >
              <FileText className="size-3.5" />
              <span>
                {downloadingPdfId === `${ref}:invoice` ? "Generating…" : "Invoice PDF"}
              </span>
            </Button>
            {order.receipt?.publicId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="rounded"
                disabled={openingReceiptId === ref}
                onClick={(e) => {
                  e.stopPropagation();
                  onViewReceipt(order);
                }}
                className="h-8 border-[#e3eaf4] bg-white text-xs text-[#0D1A3D] hover:bg-[#f4f7fc]"
              >
                <ExternalLink className="size-3.5" />
                <span>{openingReceiptId === ref ? "Opening…" : "Proof"}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="rounded"
              onClick={(e) => {
                e.stopPropagation();
                onReorder(order);
              }}
              className="h-8 border-[#e3eaf4] bg-white text-xs text-[#0D1A3D] hover:bg-[#f4f7fc]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reorder</span>
            </Button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#25D366]/35 bg-[#EBFBF1] px-3 text-xs font-semibold text-[#126B36] transition-colors hover:border-[#1E9E50] hover:bg-[#1E9E50] hover:text-white"
            >
              <WhatsAppIcon className="size-3.5" />
              <span>Support</span>
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[740px] border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
              {[
                { key: "ref", label: "Order", align: "left", pad: "pl-5 pr-3.5" },
                { key: "date", label: "Date", align: "left", pad: "px-3.5" },
                { key: "deliveryMethod", label: "Delivery", align: "left", pad: "px-3.5" },
                { key: "paymentStatus", label: "Payment", align: "left", pad: "px-3.5" },
                { key: "status", label: "Status", align: "left", pad: "px-3.5" },
                { key: "total", label: "Total", align: "right", pad: "px-3.5" },
              ].map((col) => (
                <th
                  key={col.key}
                  className={`whitespace-nowrap py-3.5 ${col.pad} ${
                    col.align === "right" ? "text-right" : "text-left"
                  } ${sortConfig.key === col.key ? "bg-[#e9eff9]" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.13em] ${
                      sortable ? "cursor-pointer hover:text-[#0D1A3D]" : ""
                    } ${sortConfig.key === col.key ? "text-[#0D1A3D]" : "text-[#4a607a]"}`}
                  >
                    <span>{col.label}</span>
                    {renderSortIcon(col.key)}
                  </button>
                </th>
              ))}
              <th className="w-12 py-3.5 pl-2 pr-5" aria-hidden="true" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef2f8]">
            {visible.map((order) => {
              const ref = order.orderRef || order._id || order.id;
              const isOpen = expandedOrderId === ref;
              const items = Array.isArray(order.items) ? order.items : [];
              const firstImg = items.find((i) => i.image)?.image;
              const totalPcs = items.reduce(
                (sum, item) =>
                  sum + Number(item.totalPieces || (item.quantity || 1) * (item.bundleSize || 10)),
                0
              );

              return (
                <Fragment key={ref}>
                  <tr
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => onToggle(ref)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggle(ref);
                      }
                    }}
                    className={`group cursor-pointer transition-colors duration-150 ${
                      isOpen ? "bg-[#f4f7fc]" : "hover:bg-[#f4f7fc]/85"
                    }`}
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
                            {items.length} {items.length === 1 ? "product" : "products"}
                            {totalPcs > 0 ? ` · ${totalPcs} pcs` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#334155]">
                      {formatDate(order.createdAt || order.date)}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 align-middle text-[13px] text-[#334155]">
                      {DELIVERY_SHORT[order.deliveryMethod] || order.deliveryMethod || "-"}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                      <StatusBadge status={order.paymentStatus || "Awaiting Verification"} />
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 align-middle">
                      <StatusBadge status={order.status || "Pending"} />
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 text-right align-middle font-sans text-[13.5px] font-semibold text-[#0D1A3D]">
                      {formatNaira(order.total || 0)}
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
                      <td colSpan={7} className="border-t border-[#e3eaf4] bg-[#f8fafd] px-6 py-4">
                        {renderExpanded(order, ref)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <ul className="space-y-3 p-3 md:hidden">
        {visible.map((order) => {
          const ref = order.orderRef || order._id || order.id;
          const isOpen = expandedOrderId === ref;
          const items = Array.isArray(order.items) ? order.items : [];
          return (
            <li
              key={ref}
              className="rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(17,43,87,0.08)]"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggle(ref)}
                className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
              >
                <div>
                  <p className="font-mono text-[13px] font-semibold text-[#0D1A3D]">{ref}</p>
                  <p className="text-xs text-[#5d7087] tabular-nums">
                    {formatDate(order.createdAt || order.date)} · {items.length}{" "}
                    {items.length === 1 ? "product" : "products"}
                  </p>
                </div>
                <span
                  className={`inline-flex size-8 items-center justify-center rounded-full border ${
                    isOpen
                      ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <ChevronDown
                    className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge status={order.paymentStatus || "Awaiting Verification"} />
                  <StatusBadge status={order.status || "Pending"} />
                </div>
                <span className="font-sans text-sm font-bold text-[#0D1A3D] tabular-nums">
                  {formatNaira(order.total || 0)}
                </span>
              </div>
              {isOpen && (
                <div className="mt-3 border-t border-[#e3eaf4] pt-3">
                  {renderExpanded(order, ref)}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Pagination Footer */}
      {sortedOrders.length > pageSize && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eaf4] bg-[#f8fafd]/90 px-5 py-3 text-xs">
          <p className="text-[#526379] tabular-nums">
            Showing{" "}
            <strong className="font-semibold text-[#0D1A3D]">
              {(safePage - 1) * pageSize + 1}–
              {Math.min(sortedOrders.length, safePage * pageSize)}
            </strong>{" "}
            of <strong className="font-semibold text-[#0D1A3D]">{sortedOrders.length}</strong>{" "}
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

export default function WholesaleDashboardPage() {
  const router = useRouter();
  const liveApi = isApiConfigured();

  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setUser = useSessionStore((state) => state.setUser);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const logout = useSessionStore((state) => state.logout);
  const localAddresses = useSessionStore((state) => state.addresses || []);
  const setLocalAddresses = useSessionStore((state) => state.setAddresses);

  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(liveApi);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [catalog, setCatalog] = useState(() => (liveApi ? [] : catalogService.getProducts()));
  const [ordersError, setOrdersError] = useState("");
  const [expandedOrderId, setExpandedOrderId] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("all");
  const [downloadingPdfId, setDownloadingPdfId] = useState("");
  const [openingReceiptId, setOpeningReceiptId] = useState("");

  // Quick Order Sheet state
  const [quickQuery, setQuickQuery] = useState("");
  const [quickCategory, setQuickCategory] = useState("All");
  const [quickQty, setQuickQty] = useState({});

  // Profile & Addresses state
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    businessName: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: "Boutique / Warehouse",
    recipient: "",
    phone: "",
    street: "",
    city: "",
    state: "Lagos",
    isDefault: false,
  });

  // Alerts state
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribedDone, setSubscribedDone] = useState(false);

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
      router.replace("/login?next=/wholesale/dashboard");
    }
  }, [mounted, role, router]);

  useEffect(() => {
    if (!mounted || role === "guest") return;
    if (!liveApi) {
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) {
          if (active) router.replace("/login?next=/wholesale/dashboard");
          return;
        }
        const [meRes, wsRes, ordersRes, prodRes] = await Promise.all([
          commerceApi.getMe(token).catch(() => null),
          commerceApi.getMyWholesaleSummary(token).catch(() => null),
          commerceApi.getMyOrders(token),
          adminApi.getProducts().catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        if (meRes?.user) setUser(meRes.user);
        if (wsRes?.data) setSummary(wsRes.data);
        setOrders(ordersRes?.data || []);
        setCatalog(prodRes?.data || []);
      } catch (err) {
        if (active) setOrdersError(err.message || "Could not load your wholesale dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mounted, role, liveApi, getValidAccessToken, router, setUser]);

  const effectiveRole = summary?.role || role || "retail";
  const isApproved =
    summary?.isApproved ??
    ["wholesale", "premium_wholesale", "admin"].includes(effectiveRole);
  const isPremium = effectiveRole === "premium_wholesale";
  const tierLabel =
    summary?.tierLabel ||
    CUSTOMER_ROLES.find((r) => r.id === effectiveRole)?.label ||
    "Standard Buyer";
  const application = summary?.application || null;
  const businessName =
    summary?.businessName || user?.businessName || application?.businessName || "";
  const memberCode = getMemberCode(user);

  const savedAddresses = useMemo(() => {
    if (liveApi && Array.isArray(user?.addresses)) return user.addresses;
    return localAddresses || [];
  }, [liveApi, user, localAddresses]);

  const cartItemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [cartItems]
  );

  // Compute fallback stats if summary isn't loaded (demo mode)
  const stats = useMemo(() => {
    if (summary?.stats) return summary.stats;
    const nonCancelled = orders.filter((o) => o.status !== "Cancelled");
    const totalSpent = nonCancelled.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalPieces = nonCancelled.reduce((s, o) => s + (Number(o.totalPieces) || 0), 0);
    return {
      totalOrders: orders.length,
      activeOrders: orders.filter((o) =>
        ["Pending", "Confirmed", "Processing", "Dispatched"].includes(o.status)
      ).length,
      deliveredOrders: orders.filter((o) => o.status === "Delivered").length,
      awaitingVerification: orders.filter(
        (o) => o.paymentStatus === "Awaiting Verification"
      ).length,
      confirmedPayments: orders.filter((o) => o.paymentStatus === "Paid").length,
      totalPieces,
      totalSpent,
      totalDiscount: nonCancelled.reduce((s, o) => s + (Number(o.discount) || 0), 0),
      avgOrderValue: nonCancelled.length ? Math.round(totalSpent / nonCancelled.length) : 0,
    };
  }, [summary, orders]);

  const monthlySpend = useMemo(() => {
    if (Array.isArray(summary?.monthlySpend) && summary.monthlySpend.length > 0) {
      return summary.monthlySpend;
    }
    const now = new Date();
    return Array.from({ length: 6 }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
      return {
        label: d.toLocaleDateString("en-NG", { month: "short" }),
        spend: 0,
        orders: 0,
        pieces: 0,
      };
    });
  }, [summary]);

  const maxMonthlySpend = Math.max(1, ...monthlySpend.map((m) => m.spend || 0));
  const activePromos = summary?.activePromos || [];

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === "paid" && o.paymentStatus !== "Paid") return false;
      if (
        orderFilter === "pending" &&
        o.status !== "Pending" &&
        o.paymentStatus !== "Awaiting Verification"
      ) {
        return false;
      }
      if (orderFilter === "delivered" && o.status !== "Delivered") return false;
      if (orderFilter === "cancelled" && o.status !== "Cancelled") return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        const ref = String(o.orderRef || o.id || "").toLowerCase();
        const itemsText = Array.isArray(o.items)
          ? o.items.map((i) => String(i.name || "")).join(" ").toLowerCase()
          : "";
        const dest = [
          o.shippingAddress?.city,
          o.shippingAddress?.state,
          o.shippingAddress?.preferredPark,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!ref.includes(q) && !itemsText.includes(q) && !dest.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  // Quick Order Sheet derivations
  const quickCategories = useMemo(() => {
    const set = new Set();
    catalog.forEach((p) => {
      const name = p.categoryName || p.category?.name || p.category;
      if (typeof name === "string" && name.trim()) set.add(name.trim());
    });
    return ["All", ...Array.from(set).sort()];
  }, [catalog]);

  const quickProducts = useMemo(() => {
    return catalog.filter((p) => {
      const cat = p.categoryName || p.category?.name || p.category || "";
      if (quickCategory !== "All" && cat !== quickCategory) return false;
      if (quickQuery.trim()) {
        const q = quickQuery.trim().toLowerCase();
        if (
          !String(p.name || "").toLowerCase().includes(q) &&
          !String(p.sku || "").toLowerCase().includes(q) &&
          !String(cat).toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [catalog, quickCategory, quickQuery]);

  const quickSelection = useMemo(() => {
    let lines = 0;
    let totalUnits = 0;
    let totalPieces = 0;
    let estimatedTotal = 0;
    for (const p of catalog) {
      const id = p.id || p._id;
      const qty = Number(quickQty[id] || 0);
      if (qty > 0) {
        const unitPrice = getUnitPriceForRole(p, qty, effectiveRole);
        const pcsPerPack = getBundleSize(p);
        lines += 1;
        totalUnits += qty;
        totalPieces += qty * pcsPerPack;
        estimatedTotal += unitPrice * qty;
      }
    }
    return { lines, totalUnits, totalPieces, estimatedTotal };
  }, [catalog, quickQty, effectiveRole]);

  async function handleDownloadPdf(order, kind) {
    const ref = order.orderRef || order._id || order.id;
    const key = `${ref}:${kind}`;
    setDownloadingPdfId(key);
    try {
      if (kind === "invoice") {
        await downloadOrderInvoicePdf(order, {
          memberCode,
          customerEmail: user?.email || order.customer?.email || "",
        });
      } else {
        await downloadOrderReceiptPdf(order, {
          memberCode,
          customerEmail: user?.email || order.customer?.email || "",
        });
      }
      toast.success(`${kind === "invoice" ? "Invoice" : "Receipt"} PDF downloaded`);
    } catch {
      toast.error("Could not generate PDF right now.");
    } finally {
      setDownloadingPdfId("");
    }
  }

  async function handleViewReceipt(order) {
    const ref = order.orderRef || order._id || order.id;
    setOpeningReceiptId(ref);
    try {
      const token = await getValidAccessToken();
      const res = await commerceApi.getMyOrderReceiptUrl(ref, token);
      if (res?.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Receipt proof URL unavailable.");
      }
    } catch (err) {
      toast.error(err.message || "Could not open receipt proof.");
    } finally {
      setOpeningReceiptId("");
    }
  }

  function handleReorder(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    if (!items.length) {
      toast.info("No items found in this order.");
      return;
    }
    items.forEach((item) => {
      addItem(
        {
          productId: item.productId || item.sku,
          slug: item.slug || "",
          name: item.name || "Product",
          sku: item.sku || "",
          image: item.image || "/images/cat-kids-wear.jpg",
          size: item.size || "",
          color: item.color || "",
          retailPrice: item.unitPrice || 0,
          wholesalePrice: item.unitPrice || 0,
          moq: 1,
          bundleSize: item.bundleSize || 10,
          tiers: [],
          quantity: item.quantity || 1,
        },
        { openDrawer: false }
      );
    });
    toast.success(`Added ${items.length} item(s) from ${order.orderRef || order.id} to cart`);
    router.push("/cart");
  }

  function handleAddQuickOrderToCart(goCheckout = false) {
    if (quickSelection.lines === 0) {
      toast.info("Select at least one product quantity first.");
      return;
    }
    let addedCount = 0;
    for (const p of catalog) {
      const id = p.id || p._id;
      const qty = Number(quickQty[id] || 0);
      if (qty > 0) {
        addItem(
          {
            productId: id,
            slug: p.slug || "",
            name: p.name,
            sku: p.sku || "",
            image: p.images?.[0] || "/images/cat-kids-wear.jpg",
            retailPrice: p.retailPrice,
            wholesalePrice: p.wholesalePrice || p.retailPrice,
            moq: p.moq || 1,
            bundleSize: getBundleSize(p),
            tiers: p.tiers || [],
            quantity: qty,
          },
          { openDrawer: false }
        );
        addedCount += 1;
      }
    }
    setQuickQty({});
    toast.success(`Added ${addedCount} product(s) to your cart`);
    router.push(goCheckout ? "/checkout" : "/cart");
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileError("");
    const fullName = `${profileForm.firstName.trim()} ${profileForm.lastName.trim()}`.trim();
    if (!fullName) {
      setProfileError("First name is required.");
      return;
    }
    const payload = {
      name: fullName,
      phone: profileForm.phone.trim(),
      businessName: profileForm.businessName.trim(),
    };
    if (!liveApi) {
      setUser({ ...(user || {}), ...payload });
      toast.success("Profile updated");
      return;
    }
    setSavingProfile(true);
    try {
      const token = await getValidAccessToken();
      const res = await commerceApi.updateMyProfile(payload, token);
      if (res?.user) setUser(res.user);
      toast.success("Business profile saved");
    } catch (err) {
      setProfileError(err.message || "Could not save profile changes.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function persistAddresses(nextAddresses, successMsg) {
    if (!liveApi) {
      setLocalAddresses?.(nextAddresses);
      toast.success(successMsg);
      return;
    }
    setSavingAddress(true);
    try {
      const token = await getValidAccessToken();
      const res = await commerceApi.updateMyAddresses(nextAddresses, token);
      if (res?.user) setUser(res.user);
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.message || "Could not update addresses.");
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleAddAddress(e) {
    e.preventDefault();
    if (!addressForm.recipient.trim() || !addressForm.street.trim() || !addressForm.city.trim()) {
      toast.error("Please fill in recipient, street address, and city.");
      return;
    }
    const shouldBeDefault = addressForm.isDefault || savedAddresses.length === 0;
    const cleaned = savedAddresses.map((a) => ({
      ...a,
      isDefault: shouldBeDefault ? false : Boolean(a.isDefault),
    }));
    cleaned.push({ ...addressForm, isDefault: shouldBeDefault });
    await persistAddresses(cleaned, "Address saved");
    setShowAddressForm(false);
    setAddressForm({
      label: "Boutique / Warehouse",
      recipient: user?.name || "",
      phone: user?.phone || "",
      street: "",
      city: "",
      state: "Lagos",
      isDefault: false,
    });
  }

  async function handleSubscribeNewsletter(e) {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      if (liveApi) {
        await commerceApi.subscribeNewsletter(newsletterEmail.trim(), "wholesale-dashboard");
      }
      setSubscribedDone(true);
      toast.success("Subscribed to wholesale restock alerts");
    } catch (err) {
      toast.error(err.message || "Could not subscribe right now.");
    } finally {
      setSubscribing(false);
    }
  }

  async function handleSignOut() {
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  async function handleLogoutAll() {
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        if (token) await commerceApi.logoutAllSessions(token);
      }
      await logout();
      toast.success("Signed out of all devices");
      router.replace("/login");
    } catch (err) {
      toast.error(err.message || "Could not revoke active sessions.");
    }
  }

  async function copyPromoCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Copied promo code: ${code}`);
    } catch {
      toast.error("Could not copy code");
    }
  }

  const navGroups = [
    {
      label: "Wholesale Workspace",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "quick-order", label: "Quick Order Sheet", icon: ShoppingCart },
        { id: "orders", label: "Orders & Reorder", icon: Package, badge: stats.totalOrders || null },
        { id: "receipts", label: "Invoices & Receipts", icon: Receipt },
      ],
    },
    {
      label: "Partner Account",
      items: [
        {
          id: "application",
          label: "Application Status",
          icon: BadgeCheck,
          badge: application?.status === "Pending" ? "Pending" : null,
        },
        {
          id: "promos",
          label: "Promos & Alerts",
          icon: Tag,
          badge: activePromos.length > 0 ? activePromos.length : null,
        },
        { id: "profile", label: "Account & Addresses", icon: User },
      ],
    },
  ];

  if (!mounted || role === "guest") {
    return (
      <div className="min-h-[60vh] bg-[#F5F6F8] px-4 py-20 text-center text-sm text-gray-500">
        Loading your wholesale workspace…
      </div>
    );
  }

  const greetingName = businessName || splitName(user?.name || "Partner").firstName || "Partner";

  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#F5F6F8] py-6 sm:py-8">
      <div className="mx-auto grid max-w-[1520px] items-start gap-6 px-4 sm:px-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8 lg:px-8">
        {/* Sticky Sidebar Card */}
        <aside className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:sticky lg:top-24">
          {/* Midnight Navy Identity Header */}
          <div className="bg-[#0D1A3D] px-5 py-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-xs font-bold text-[#EAD08B] ring-1 ring-white/20">
                {getInitials(businessName || user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-white">
                  {businessName || user?.name || "Wholesale Partner"}
                </p>
                <p className="truncate font-mono text-[10.5px] tracking-[0.06em] text-white/65">
                  {memberCode}
                </p>
              </div>
            </div>
            <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/12 pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAD08B]/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#EAD08B] ring-1 ring-[#EAD08B]/30">
                <BadgeCheck className="size-3" />
                <span>{tierLabel}</span>
              </span>
              <Link
                href="/dashboard"
                className="text-[11px] font-medium text-white/70 hover:text-white underline-offset-4 hover:underline"
              >
                Buyer view
              </Link>
            </div>
          </div>

          <nav aria-label="Wholesale dashboard navigation" className="space-y-5 p-3.5">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map(({ id, label, icon: Icon, badge }) => {
                    const isActive = activeTab === id;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => setActiveTab(id)}
                          aria-current={isActive ? "page" : undefined}
                          className={`relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                            isActive
                              ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                              : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#C9A24B]"
                            />
                          )}
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`size-4 shrink-0 ${
                                isActive ? "text-[#0D1A3D]" : "text-gray-400"
                              }`}
                              strokeWidth={1.8}
                            />
                            <span className="truncate">{label}</span>
                          </span>
                          {badge !== null && badge !== undefined && (
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                                badge === "Pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : isActive
                                    ? "bg-[#0D1A3D] text-white"
                                    : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            <div className="border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
              >
                <LogOut className="size-4 shrink-0" />
                <span>Sign out</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 space-y-6">
          {/* Top Warning Banner if Cart has Ready Items */}
          {cartItemCount > 0 && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-5 py-3.5 shadow-[0_1px_3px_rgba(180,83,9,0.08)]"
            >
              <div className="flex items-center gap-3 text-[13.5px] text-amber-950">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-amber-300/70">
                  <ShoppingBag className="size-4" strokeWidth={1.9} />
                </span>
                <p>
                  <span className="font-bold">
                    {cartItemCount} {cartItemCount === 1 ? "item" : "items"}
                  </span>{" "}
                  ready for checkout in your cart.
                </p>
              </div>
              <Button
                asChild
                size="sm"
                shape="rounded"
                className="bg-amber-700 text-white hover:bg-amber-800"
              >
                <Link href="/checkout">
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          )}

          {/* Non-approved Applicant / Standard Buyer Notice */}
          {!isApproved && activeTab === "overview" && (
            <div
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 ${
                application?.status === "Pending" || effectiveRole === "wholesale_applicant"
                  ? "border-amber-200 bg-amber-50/75 text-amber-950"
                  : "border-[#DCE2EE] bg-[#F0F3F9] text-[#0D1A3D]"
              }`}
            >
              <div className="space-y-0.5">
                <p className="font-display text-sm font-semibold">
                  {application?.status === "Pending" || effectiveRole === "wholesale_applicant"
                    ? "Your wholesale application is under review"
                    : "Unlock wholesale tier pricing for your boutique"}
                </p>
                <p className="text-xs opacity-80">
                  {application?.status === "Pending" || effectiveRole === "wholesale_applicant"
                    ? "Our team typically reviews wholesale applications within 1–2 business days."
                    : "Apply once to unlock bulk pricing, premium trade discounts, and priority restock alerts."}
                </p>
              </div>
              {application?.status === "Pending" || effectiveRole === "wholesale_applicant" ? (
                <Button
                  type="button"
                  size="sm"
                  shape="rounded"
                  onClick={() => setActiveTab("application")}
                  className="bg-amber-700 text-white hover:bg-amber-800"
                >
                  View Application Status
                </Button>
              ) : (
                <Button
                  asChild
                  size="sm"
                  shape="rounded"
                  className="bg-[#0D1A3D] text-white hover:bg-[#162857]"
                >
                  <Link href="/distributor/apply">
                    <span>Upgrade to Distributor</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          )}

          {/* ========================== OVERVIEW ========================== */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
                      Welcome, {greetingName}
                    </h1>
                    <span className="rounded-full bg-[#EEF1F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-[#0D1A3D]/10">
                      {tierLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-gray-500">
                    {summary?.discountSummary ||
                      "Manage bulk reorders, invoices, delivery addresses, and partner perks."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    shape="rounded"
                    onClick={() => setActiveTab("quick-order")}
                    className="border-[#D5DAE3] bg-white text-[#0D1A3D] hover:bg-gray-50"
                  >
                    <ShoppingCart className="size-4" />
                    <span>Quick Order Sheet</span>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    shape="rounded"
                    className="bg-[#0D1A3D] text-white hover:bg-[#162857]"
                  >
                    <Link href="/shop">
                      <span>Browse Products</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Unified 4-KPI Strip */}
              <div className="grid grid-cols-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                {[
                  {
                    label: "Total Spend",
                    value: loading ? "-" : formatNaira(stats.totalSpent),
                    sub: `${stats.confirmedPayments} confirmed payment${stats.confirmedPayments === 1 ? "" : "s"}`,
                    icon: Wallet,
                    iconBox: "bg-amber-50 text-amber-700",
                    onClick: () => setActiveTab("receipts"),
                  },
                  {
                    label: "Units Ordered",
                    value: loading ? "-" : `${stats.totalPieces.toLocaleString()} pcs`,
                    sub: `${stats.totalOrders} total order${stats.totalOrders === 1 ? "" : "s"}`,
                    icon: Package,
                    iconBox: "bg-[#EEF1F7] text-[#0D1A3D]",
                    onClick: () => setActiveTab("orders"),
                  },
                  {
                    label: "Avg. Order Value",
                    value: loading ? "-" : formatNaira(stats.avgOrderValue),
                    sub: isPremium ? "Extra 8% trade tier" : "Partner benchmark",
                    icon: TrendingUp,
                    iconBox: "bg-sky-50 text-sky-700",
                    onClick: () => setActiveTab("orders"),
                  },
                  {
                    label: "Delivered",
                    value: loading ? "-" : stats.deliveredOrders,
                    sub: `${stats.activeOrders} active in transit`,
                    icon: Truck,
                    iconBox: "bg-emerald-50 text-emerald-700",
                    onClick: () => {
                      setOrderFilter("delivered");
                      setActiveTab("orders");
                    },
                  },
                ].map(({ label, value, sub, icon: Icon, iconBox, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className="flex cursor-pointer flex-col justify-between p-5 text-left transition-colors hover:bg-gray-50/70 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-medium text-gray-500">{label}</span>
                      <span className={`flex size-8 items-center justify-center rounded-lg ${iconBox}`}>
                        <Icon className="size-4" strokeWidth={1.7} />
                      </span>
                    </div>
                    <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-[1.8rem]">
                      {value}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">{sub}</p>
                  </button>
                ))}
              </div>

              {/* 12-Column Grid */}
              <div className="grid items-start gap-6 xl:grid-cols-12">
                {/* Left 8 Columns: Spend Chart + Recent Orders */}
                <div className="space-y-6 xl:col-span-8">
                  {/* 6-Month Purchasing Trend (lightweight CSS bars) */}
                  <section className="rounded-2xl border border-[#e3eaf4] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,38,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                          6-Month Purchasing Trend
                        </h2>
                        <p className="mt-0.5 text-xs text-gray-500">
                          Confirmed and active wholesale order spend by month.
                        </p>
                      </div>
                      <span className="rounded-full bg-[#f4f7fc] px-3 py-1 text-[11px] font-semibold text-[#0D1A3D] tabular-nums">
                        Total: {formatNaira(stats.totalSpent)}
                      </span>
                    </div>

                    <div className="mt-6 grid h-40 grid-cols-6 items-end gap-3 border-b border-gray-100 pb-2 sm:gap-5">
                      {monthlySpend.map((m) => {
                        const pct = m.spend > 0 ? Math.max(8, Math.round((m.spend / maxMonthlySpend) * 100)) : 4;
                        return (
                          <div key={m.label} className="group flex h-full flex-col items-center justify-end gap-2">
                            <span className="hidden text-[10.5px] font-semibold text-[#0D1A3D] opacity-0 transition-opacity group-hover:opacity-100 sm:block tabular-nums">
                              {m.spend > 0 ? formatNaira(m.spend) : "₦0"}
                            </span>
                            <div
                              title={`${m.label}: ${formatNaira(m.spend)} (${m.orders} orders)`}
                              style={{ height: `${pct}%` }}
                              className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                                m.spend > 0
                                  ? "bg-[#0D1A3D] group-hover:bg-[#C9A24B]"
                                  : "bg-[#EEF1F7]"
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 grid grid-cols-6 gap-3 text-center text-[11px] font-medium text-gray-500 sm:gap-5">
                      {monthlySpend.map((m) => (
                        <span key={m.label}>{m.label}</span>
                      ))}
                    </div>
                  </section>

                  {/* Recent Orders Table */}
                  <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                    <div className="flex items-center justify-between gap-3 border-b border-[#e3eaf4] px-6 py-4">
                      <div>
                        <h2 className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                          Recent Wholesale Orders
                        </h2>
                        <p className="mt-0.5 text-xs text-gray-500">
                          Click any row to inspect items, download PDFs, or reorder.
                        </p>
                      </div>
                      {orders.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("orders")}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
                        >
                          <span>View all</span>
                          <ArrowRight className="size-3.5" />
                        </button>
                      )}
                    </div>
                    {loading ? (
                      <p className="px-5 py-12 text-center text-sm text-gray-500">
                        Loading your orders…
                      </p>
                    ) : orders.length === 0 ? (
                      <EmptyBlock
                        icon={Package}
                        title="No wholesale orders yet"
                        description="Use the Quick Order Sheet to stock multiple items at once and check out in minutes."
                        actionLabel="Open Quick Order Sheet"
                        onAction={() => setActiveTab("quick-order")}
                      />
                    ) : (
                      <OrdersTable
                        orders={orders.slice(0, 5)}
                        expandedOrderId={expandedOrderId}
                        onToggle={(ref) =>
                          setExpandedOrderId((prev) => (prev === ref ? "" : ref))
                        }
                        onDownloadPdf={handleDownloadPdf}
                        onViewReceipt={handleViewReceipt}
                        onReorder={handleReorder}
                        downloadingPdfId={downloadingPdfId}
                        openingReceiptId={openingReceiptId}
                        sortable={false}
                      />
                    )}
                  </section>
                </div>

                {/* Right 4 Columns: Partner Account Snapshot + Active Promos */}
                <div className="space-y-4 xl:col-span-4">
                  <section className="overflow-hidden rounded-2xl border border-[#DCE2EE] bg-[#F0F3F9] shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <div className="flex items-center justify-between border-b border-[#DCE2EE] px-5 py-4">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Your Partner Account
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("profile")}
                        className="cursor-pointer text-xs font-semibold text-[#0D1A3D]/70 hover:text-[#0D1A3D] hover:underline underline-offset-4"
                      >
                        Edit
                      </button>
                    </div>
                    <dl className="divide-y divide-[#DCE2EE] px-5 text-[13px]">
                      <div className="py-3.5">
                        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#0D1A3D]/55">
                          Business
                        </dt>
                        <dd className="mt-1 font-medium text-gray-900">
                          {businessName || "Not set yet"}
                        </dd>
                        <dd className="mt-0.5 text-xs text-gray-600">{user?.name || "-"}</dd>
                      </div>
                      <div className="py-3.5">
                        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#0D1A3D]/55">
                          Contact
                        </dt>
                        <dd className="mt-1 truncate text-xs text-gray-700">
                          {user?.email || "-"}
                        </dd>
                        {user?.phone && (
                          <dd className="mt-0.5 text-xs text-gray-600 tabular-nums">
                            {user.phone}
                          </dd>
                        )}
                      </div>
                      <div className="py-3.5">
                        <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#0D1A3D]/55">
                          Dispatch Schedule
                        </dt>
                        <dd className="mt-1 text-xs leading-relaxed text-gray-700">
                          Abulegba pickup Mon–Fri · Interstate park delivery Tue &amp; Fri only.
                        </dd>
                      </div>
                    </dl>
                    <div className="flex items-center justify-between gap-2 border-t border-[#DCE2EE] bg-white/60 px-5 py-3 text-[11.5px] text-gray-600">
                      <span>Wholesale Desk</span>
                      <a
                        href={STORE_INFO.whatsapp}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#126B36] hover:underline underline-offset-4"
                      >
                        <WhatsAppIcon className="size-3.5" />
                        <span>WhatsApp Support</span>
                      </a>
                    </div>
                  </section>

                  {/* Active Wholesale Promos */}
                  <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Active Offers
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("promos")}
                        className="cursor-pointer text-xs font-medium text-gray-500 hover:text-[#0D1A3D]"
                      >
                        See all
                      </button>
                    </div>
                    {activePromos.length === 0 ? (
                      <p className="mt-3 text-xs text-gray-500">
                        No active promo codes right now. Your wholesale tier pricing applies automatically at checkout.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-2.5">
                        {activePromos.slice(0, 2).map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#C9A24B]/60 bg-amber-50/50 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-bold text-[#0D1A3D]">
                                {p.code}
                              </p>
                              <p className="truncate text-[11px] text-gray-600">
                                {p.type === "Percentage"
                                  ? `${p.value}% off`
                                  : p.type === "Fixed"
                                    ? `${formatNaira(p.value)} off`
                                    : p.title}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyPromoCode(p.code)}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-gray-200 hover:bg-gray-50"
                            >
                              <Copy className="size-3" />
                              <span>Copy</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* ======================= QUICK ORDER SHEET ==================== */}
          {activeTab === "quick-order" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Quick Order Sheet
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Enter quantities across multiple products in one table and add everything to your cart at once.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="Search product name or SKU…"
                    className="h-10 rounded-xl border-[#e3eaf4] bg-white pl-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {quickCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setQuickCategory(cat)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      quickCategory === cat
                        ? "bg-[#0D1A3D] text-white"
                        : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] border-collapse text-left text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc] text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                        <th className="py-3.5 pl-5 pr-3.5">Product</th>
                        <th className="px-3.5 py-3.5">Pack Size</th>
                        <th className="px-3.5 py-3.5 text-right">Your Unit Price</th>
                        <th className="px-3.5 py-3.5 text-center">Qty</th>
                        <th className="py-3.5 pl-3.5 pr-5 text-right">Line Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef2f8]">
                      {quickProducts.map((p) => {
                        const id = p.id || p._id;
                        const qty = Number(quickQty[id] || 0);
                        const effectiveQty = qty > 0 ? qty : 1;
                        const unitPrice = getUnitPriceForRole(p, effectiveQty, effectiveRole);
                        const retailPrice = Number(p.retailPrice || unitPrice);
                        const hasDiscount = unitPrice < retailPrice;
                        const pcsPerPack = getBundleSize(p);
                        const img = p.images?.[0];

                        return (
                          <tr
                            key={id}
                            className={`transition-colors ${
                              qty > 0 ? "bg-[#EEF1F7]/50" : "hover:bg-[#f4f7fc]/85"
                            }`}
                          >
                            <td className="py-3 pl-5 pr-3.5">
                              <div className="flex items-center gap-3">
                                {img ? (
                                  <div className="relative aspect-[4/5] w-9 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-[#e3eaf4]">
                                    <Image
                                      src={img}
                                      alt={p.name}
                                      fill
                                      sizes="36px"
                                      className="object-cover object-[50%_18%]"
                                    />
                                  </div>
                                ) : (
                                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f7fc] text-[#4a607a]">
                                    <Package className="size-4" />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                                    {p.name}
                                  </p>
                                  <p className="font-mono text-[11px] text-[#5d7087]">
                                    {p.sku || p.categoryName || ""}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-xs text-[#526379]">
                              {pcsPerPack} pcs / pack
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-3 text-right">
                              <span className="font-semibold text-[#0D1A3D]">
                                {formatNaira(unitPrice)}
                              </span>
                              {hasDiscount && (
                                <span className="ml-1.5 text-[11px] text-gray-400 line-through">
                                  {formatNaira(retailPrice)}
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="mx-auto flex w-fit items-center gap-1 rounded-lg border border-[#e3eaf4] bg-white p-0.5">
                                <button
                                  type="button"
                                  aria-label={`Decrease ${p.name}`}
                                  onClick={() =>
                                    setQuickQty((prev) => ({
                                      ...prev,
                                      [id]: Math.max(0, (prev[id] || 0) - 1),
                                    }))
                                  }
                                  disabled={qty <= 0}
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-[#0D1A3D] hover:bg-gray-100 disabled:opacity-30"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={99}
                                  aria-label={`${p.name} quantity`}
                                  value={qty}
                                  onChange={(e) => {
                                    const next = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                                    setQuickQty((prev) => ({ ...prev, [id]: next }));
                                  }}
                                  className="w-10 bg-transparent text-center text-xs font-bold text-[#0D1A3D] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`Increase ${p.name}`}
                                  onClick={() =>
                                    setQuickQty((prev) => ({
                                      ...prev,
                                      [id]: Math.min(99, (prev[id] || 0) + 1),
                                    }))
                                  }
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-[#0D1A3D] hover:bg-gray-100"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="whitespace-nowrap py-3 pl-3.5 pr-5 text-right font-semibold text-[#0D1A3D]">
                              {qty > 0 ? formatNaira(unitPrice * qty) : "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Sticky Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e3eaf4] bg-[#0D1A3D] px-5 py-4 text-white">
                  <div className="text-xs tabular-nums">
                    <span className="font-bold text-[#EAD08B]">
                      {quickSelection.lines} product{quickSelection.lines === 1 ? "" : "s"}
                    </span>{" "}
                    · {quickSelection.totalUnits} unit{quickSelection.totalUnits === 1 ? "" : "s"} (
                    {quickSelection.totalPieces} pcs) · Estimated{" "}
                    <strong className="text-sm text-white">
                      {formatNaira(quickSelection.estimatedTotal)}
                    </strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      shape="rounded"
                      disabled={quickSelection.lines === 0}
                      onClick={() => handleAddQuickOrderToCart(false)}
                      className="border-white/25 bg-transparent text-white hover:bg-white/10"
                    >
                      Add to Cart
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      shape="rounded"
                      disabled={quickSelection.lines === 0}
                      onClick={() => handleAddQuickOrderToCart(true)}
                      className="bg-[#EAD08B] text-[#0D1A3D] hover:bg-[#f0dba0]"
                    >
                      <span>Add &amp; Checkout</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================== ORDERS & REORDER ==================== */}
          {activeTab === "orders" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Orders &amp; Reorder
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Click any column header to sort, inspect items, download PDFs, or reorder in one tap.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, product, or city…"
                    className="h-10 rounded-xl border-[#e3eaf4] bg-white pl-9 text-xs"
                  />
                </div>
              </div>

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
                    { id: "paid", label: "Paid", count: stats.confirmedPayments },
                    { id: "delivered", label: "Delivered", count: stats.deliveredOrders },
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
                          : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc]"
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
                {loading ? (
                  <p className="py-12 text-center text-sm text-[#5d7087]">Loading orders…</p>
                ) : filteredOrders.length === 0 ? (
                  <EmptyBlock
                    icon={Package}
                    title={orders.length === 0 ? "No orders yet" : "No matching orders"}
                    description={
                      orders.length === 0
                        ? "Start your first wholesale order from the Quick Order Sheet."
                        : "Try clearing your search or switching filters."
                    }
                    actionLabel={orders.length === 0 ? "Open Quick Order Sheet" : undefined}
                    onAction={orders.length === 0 ? () => setActiveTab("quick-order") : undefined}
                  />
                ) : (
                  <OrdersTable
                    orders={filteredOrders}
                    expandedOrderId={expandedOrderId}
                    onToggle={(ref) =>
                      setExpandedOrderId((prev) => (prev === ref ? "" : ref))
                    }
                    onDownloadPdf={handleDownloadPdf}
                    onViewReceipt={handleViewReceipt}
                    onReorder={handleReorder}
                    downloadingPdfId={downloadingPdfId}
                    openingReceiptId={openingReceiptId}
                  />
                )}
              </div>
            </div>
          )}

          {/* ====================== INVOICES & RECEIPTS =================== */}
          {activeTab === "receipts" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                    Invoices &amp; Receipts
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Download PDF receipts, tax-ready invoices, or export your full order ledger as CSV.
                  </p>
                </div>
                {orders.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    shape="rounded"
                    onClick={() => {
                      buildCsvAndDownload(orders);
                      toast.success("Exported wholesale orders CSV");
                    }}
                    className="border-[#e3eaf4] bg-white text-[#0D1A3D]"
                  >
                    <Download className="size-4" />
                    <span>Export CSV</span>
                  </Button>
                )}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                {loading ? (
                  <p className="py-12 text-center text-sm text-[#5d7087]">
                    Loading billing documents…
                  </p>
                ) : orders.length === 0 ? (
                  <EmptyBlock
                    icon={FileText}
                    title="No billing documents yet"
                    description="PDF receipts and invoices appear automatically as soon as you place an order."
                    actionLabel="Browse Products"
                    actionHref="/shop"
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] border-collapse text-left text-sm tabular-nums">
                      <thead>
                        <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc] text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                          <th className="py-3.5 pl-5 pr-3.5">Reference</th>
                          <th className="px-3.5 py-3.5">Date</th>
                          <th className="px-3.5 py-3.5">Payment Status</th>
                          <th className="px-3.5 py-3.5">Proof</th>
                          <th className="px-3.5 py-3.5 text-right">Amount</th>
                          <th className="py-3.5 pl-3.5 pr-5 text-right">Download</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef2f8]">
                        {orders.map((order) => {
                          const ref = order.orderRef || order._id || order.id;
                          return (
                            <tr key={ref} className="transition-colors hover:bg-[#f4f7fc]/85">
                              <td className="py-3.5 pl-5 pr-3.5 font-mono text-[13px] font-semibold text-[#0D1A3D]">
                                {ref}
                              </td>
                              <td className="px-3.5 py-3.5 text-xs text-[#526379]">
                                {formatDate(order.createdAt)}
                              </td>
                              <td className="px-3.5 py-3.5">
                                <StatusBadge status={order.paymentStatus || "Awaiting Verification"} />
                              </td>
                              <td className="px-3.5 py-3.5 text-xs">
                                {order.receipt?.publicId ? (
                                  <button
                                    type="button"
                                    disabled={openingReceiptId === ref}
                                    onClick={() => handleViewReceipt(order)}
                                    className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
                                  >
                                    <ExternalLink className="size-3.5" />
                                    <span>{openingReceiptId === ref ? "Opening…" : "View proof"}</span>
                                  </button>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="px-3.5 py-3.5 text-right font-semibold text-[#0D1A3D]">
                                {formatNaira(order.total || 0)}
                              </td>
                              <td className="space-x-2 py-3.5 pl-3.5 pr-5 text-right">
                                <Button
                                  type="button"
                                  size="sm"
                                  shape="rounded"
                                  disabled={downloadingPdfId === `${ref}:receipt`}
                                  onClick={() => handleDownloadPdf(order, "receipt")}
                                  className="h-8 bg-[#0D1A3D] text-xs text-white"
                                >
                                  <Download className="size-3.5" />
                                  <span>Receipt</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  shape="rounded"
                                  disabled={downloadingPdfId === `${ref}:invoice`}
                                  onClick={() => handleDownloadPdf(order, "invoice")}
                                  className="h-8 border-[#e3eaf4] bg-white text-xs text-[#0D1A3D]"
                                >
                                  <FileText className="size-3.5" />
                                  <span>Invoice</span>
                                </Button>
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

          {/* ====================== APPLICATION STATUS ==================== */}
          {activeTab === "application" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                  Wholesale Application Status
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Track your partner approval status and submitted business details.
                </p>
              </div>

              {!application && !isApproved ? (
                <div className="rounded-2xl border border-[#e3eaf4] bg-white">
                  <EmptyBlock
                    icon={BadgeCheck}
                    title="No distributor application found"
                    description="Submit your business details once to upgrade from standard wholesale pricing to a distributor tier across Humaiddan Stores."
                    actionLabel="Upgrade to Distributor"
                    actionHref="/distributor/apply"
                  />
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7A2E]">
                          Current Status
                        </p>
                        <h2 className="mt-1 font-display text-xl font-semibold text-[#0D1A3D]">
                          {application?.businessName || businessName || tierLabel}
                        </h2>
                      </div>
                      <StatusBadge
                        status={isApproved ? "Approved" : application?.status || "Pending"}
                      />
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-3">
                      {[
                        { label: "Submitted", done: true },
                        { label: "Under Review", done: Boolean(application || isApproved) },
                        {
                          label: application?.status === "Rejected" ? "Rejected" : "Approved",
                          done: isApproved || application?.status === "Rejected",
                        },
                      ].map((step, i) => (
                        <div
                          key={step.label}
                          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                            step.done
                              ? "border-[#0D1A3D]/20 bg-[#EEF1F7] text-[#0D1A3D]"
                              : "border-gray-200 bg-gray-50 text-gray-400"
                          }`}
                        >
                          <span className="font-mono text-[10px] text-[#9A7A2E]">0{i + 1}</span>{" "}
                          · {step.label}
                        </div>
                      ))}
                    </div>

                    {application?.reviewerNote && (
                      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-xs text-amber-950">
                        <strong>Reviewer note:</strong> {application.reviewerNote}
                      </div>
                    )}

                    {application && (
                      <dl className="mt-6 grid gap-4 border-t border-gray-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Contact</dt>
                          <dd className="mt-0.5 font-medium text-[#0D1A3D]">{application.contactName}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Email</dt>
                          <dd className="mt-0.5 text-gray-700">{application.email}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Phone</dt>
                          <dd className="mt-0.5 text-gray-700 tabular-nums">{application.phone}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Location</dt>
                          <dd className="mt-0.5 text-gray-700">
                            {[application.city, application.state].filter(Boolean).join(", ")}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Sales Channel</dt>
                          <dd className="mt-0.5 text-gray-700">{application.channel || "-"}</dd>
                        </div>
                        <div>
                          <dt className="text-[11px] uppercase tracking-[0.06em] text-gray-400">Monthly Volume</dt>
                          <dd className="mt-0.5 text-gray-700">{application.monthlyBudget || "-"}</dd>
                        </div>
                      </dl>
                    )}

                    {application?.status === "Rejected" && (
                      <div className="mt-6 border-t border-gray-100 pt-5">
                        <Button asChild size="sm" shape="rounded" className="bg-[#0D1A3D] text-white">
                          <Link href="/distributor/apply">Reapply with Updated Details</Link>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================== PROMOS & ALERTS ===================== */}
          {activeTab === "promos" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                  Wholesale Promos &amp; Restock Alerts
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Copy eligible promo codes to apply at checkout and stay ahead of new stock drops.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {activePromos.length === 0 ? (
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white p-6 md:col-span-2">
                    <p className="text-sm text-gray-600">
                      No active promotional codes right now. Approved wholesale partners automatically receive tier pricing in the Quick Order Sheet and checkout.
                    </p>
                  </div>
                ) : (
                  activePromos.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between rounded-2xl border border-dashed border-[#C9A24B]/70 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-base font-bold text-[#0D1A3D]">
                            {p.code}
                          </span>
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#9A7A2E] ring-1 ring-amber-200">
                            {p.audience}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-medium text-gray-800">{p.title}</p>
                        <p className="mt-1 text-xs text-gray-500 tabular-nums">
                          {p.type === "Percentage"
                            ? `${p.value}% discount`
                            : p.type === "Fixed"
                              ? `${formatNaira(p.value)} off`
                              : p.type}
                          {p.minSpend > 0 ? ` · Min spend ${formatNaira(p.minSpend)}` : ""}
                          {p.endsAt ? ` · Ends ${p.endsAt}` : ""}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        shape="rounded"
                        onClick={() => copyPromoCode(p.code)}
                        className="mt-4 w-fit border-[#e3eaf4] text-[#0D1A3D]"
                      >
                        <Copy className="size-3.5" />
                        <span>Copy code</span>
                      </Button>
                    </div>
                  ))
                )}
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="space-y-4 rounded-2xl border border-[#e3eaf4] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Bell className="size-4 text-[#0D1A3D]" />
                    <h2 className="font-display text-sm font-bold text-[#0D1A3D]">
                      Restock Email Alerts
                    </h2>
                  </div>
                  {subscribedDone && (
                    <FormAlert variant="success" title="Subscribed">
                      You&apos;re on our wholesale alert list for {newsletterEmail}.
                    </FormAlert>
                  )}
                  <form onSubmit={handleSubscribeNewsletter} className="space-y-3">
                    <FormField id="ws-nl-email" label="Email address" required>
                      <Input
                        id="ws-nl-email"
                        type="email"
                        value={newsletterEmail}
                        onChange={(e) => {
                          setNewsletterEmail(e.target.value);
                          setSubscribedDone(false);
                        }}
                        required
                      />
                    </FormField>
                    <Button type="submit" shape="rounded" disabled={subscribing}>
                      {subscribing ? "Saving…" : "Subscribe to Alerts"}
                    </Button>
                  </form>
                </section>

                <section className="rounded-2xl border border-[#e3eaf4] bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Truck className="size-4 text-[#0D1A3D]" />
                    <h2 className="font-display text-sm font-bold text-[#0D1A3D]">
                      Dispatch Schedule
                    </h2>
                  </div>
                  <ul className="mt-4 space-y-3 text-sm text-gray-600">
                    <li className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 size-4 shrink-0 text-[#9A7A2E]" />
                      <span>
                        <strong className="text-[#0D1A3D]">Warehouse Pickup:</strong> Mon–Fri, 9:00 AM–6:00 PM at Abulegba, Lagos (Free).
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Truck className="mt-0.5 size-4 shrink-0 text-[#9A7A2E]" />
                      <span>
                        <strong className="text-[#0D1A3D]">Interstate Park Delivery:</strong> Tuesdays &amp; Fridays only nationwide.
                      </span>
                    </li>
                  </ul>
                </section>
              </div>
            </div>
          )}

          {/* ===================== ACCOUNT & ADDRESSES ==================== */}
          {activeTab === "profile" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#0D1A3D]">
                  Account &amp; Addresses
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your business profile, saved delivery addresses, and account security.
                </p>
              </div>

              <div className="grid items-start gap-6 xl:grid-cols-12">
                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-5 rounded-2xl border border-[#e3eaf4] bg-white p-6 xl:col-span-8"
                >
                  <h2 className="font-display text-sm font-bold text-[#0D1A3D]">
                    Business &amp; Contact Information
                  </h2>
                  {profileError && (
                    <FormAlert
                      variant="error"
                      message={profileError}
                      onClose={() => setProfileError("")}
                    />
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField id="wp-first" label="First Name" required>
                      <Input
                        id="wp-first"
                        value={profileForm.firstName}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, firstName: e.target.value }))
                        }
                        required
                      />
                    </FormField>
                    <FormField id="wp-last" label="Last Name">
                      <Input
                        id="wp-last"
                        value={profileForm.lastName}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, lastName: e.target.value }))
                        }
                      />
                    </FormField>
                    <FormField id="wp-biz" label="Business / Boutique Name">
                      <Input
                        id="wp-biz"
                        leftIcon={Building2}
                        value={profileForm.businessName}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, businessName: e.target.value }))
                        }
                        placeholder="e.g. Zainab Style Hub"
                      />
                    </FormField>
                    <FormField id="wp-phone" label="Phone Number">
                      <PhoneInput
                        id="wp-phone"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                      />
                    </FormField>
                    <FormField id="wp-email" label="Email Address">
                      <Input id="wp-email" value={user?.email || ""} readOnly disabled />
                    </FormField>
                    <FormField id="wp-tier" label="Partner Tier">
                      <Input id="wp-tier" value={tierLabel} readOnly disabled />
                    </FormField>
                  </div>
                  <Button type="submit" shape="rounded" disabled={savingProfile}>
                    {savingProfile ? "Saving…" : "Save Changes"}
                  </Button>
                </form>

                <section className="space-y-3 rounded-2xl border border-[#e3eaf4] bg-white p-5 xl:col-span-4">
                  <h2 className="font-display text-sm font-bold text-[#0D1A3D]">
                    Security &amp; Sessions
                  </h2>
                  <Button asChild variant="outline" size="sm" shape="rounded" className="w-full justify-start">
                    <Link href="/set-password?next=/wholesale/dashboard">
                      <KeyRound className="size-4" />
                      <span>Set / Update Password</span>
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    shape="rounded"
                    onClick={handleLogoutAll}
                    className="w-full justify-start"
                  >
                    <ShieldCheck className="size-4" />
                    <span>Sign out of all devices</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    shape="rounded"
                    onClick={handleSignOut}
                    className="w-full justify-start border-rose-200 text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="size-4" />
                    <span>Log out</span>
                  </Button>
                </section>
              </div>

              {/* Saved Addresses */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-[#0D1A3D]">
                    Saved Delivery Addresses
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    shape="rounded"
                    onClick={() => setShowAddressForm((p) => !p)}
                  >
                    <Plus className="size-4" />
                    <span>{showAddressForm ? "Close form" : "Add Address"}</span>
                  </Button>
                </div>

                {showAddressForm && (
                  <form
                    onSubmit={handleAddAddress}
                    className="space-y-4 rounded-2xl border border-[#e3eaf4] bg-white p-6"
                  >
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <FormField id="wa-label" label="Label">
                        <Input
                          id="wa-label"
                          value={addressForm.label}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, label: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="wa-recipient" label="Recipient" required>
                        <Input
                          id="wa-recipient"
                          value={addressForm.recipient}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, recipient: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="wa-phone" label="Phone" required>
                        <PhoneInput
                          id="wa-phone"
                          value={addressForm.phone}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, phone: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="wa-state" label="State" required>
                        <Select
                          id="wa-state"
                          value={addressForm.state}
                          onValueChange={(v) => setAddressForm((p) => ({ ...p, state: v }))}
                          options={NIGERIAN_STATES}
                        />
                      </FormField>
                      <FormField id="wa-city" label="City / Area" required>
                        <Input
                          id="wa-city"
                          value={addressForm.city}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, city: e.target.value }))
                          }
                        />
                      </FormField>
                      <FormField id="wa-street" label="Street & Landmark" required>
                        <Input
                          id="wa-street"
                          value={addressForm.street}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, street: e.target.value }))
                          }
                        />
                      </FormField>
                    </div>
                    <Button type="submit" size="sm" shape="rounded" disabled={savingAddress}>
                      {savingAddress ? "Saving…" : "Save Address"}
                    </Button>
                  </form>
                )}

                {savedAddresses.length === 0 ? (
                  <div className="rounded-2xl border border-[#e3eaf4] bg-white">
                    <EmptyBlock
                      icon={MapPin}
                      title="No saved addresses yet"
                      description="Save your shop or warehouse address to speed up wholesale checkout."
                    />
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {savedAddresses.map((addr, index) => (
                      <div
                        key={addr._id || addr.id || `${addr.street}-${index}`}
                        className="flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#0D1A3D]">
                              {addr.label || "Address"}
                            </span>
                            {addr.isDefault && (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm font-medium text-gray-900">
                            {addr.recipient}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-600">
                            {addr.street}, {addr.city}, {addr.state}
                          </p>
                          <p className="mt-1 text-xs text-gray-500 tabular-nums">{addr.phone}</p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                          {!addr.isDefault ? (
                            <button
                              type="button"
                              disabled={savingAddress}
                              onClick={() =>
                                persistAddresses(
                                  savedAddresses.map((a, i) => ({
                                    ...a,
                                    isDefault: i === index,
                                  })),
                                  "Default address updated"
                                )
                              }
                              className="cursor-pointer text-xs font-semibold text-[#0D1A3D] hover:underline underline-offset-4"
                            >
                              Set default
                            </button>
                          ) : (
                            <span className="text-[11px] text-gray-400">Default</span>
                          )}
                          <button
                            type="button"
                            disabled={savingAddress}
                            onClick={() =>
                              persistAddresses(
                                savedAddresses.filter((_, i) => i !== index),
                                "Address removed"
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-gray-400 hover:text-rose-600"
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
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
