"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Building2,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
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
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import { useCartStore } from "@/store/useCartStore";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useWishlistStore";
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
  if (!dateStr) return "—";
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
}) {
  const [page, setPage] = useState(1);
  const total = orders.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleOrders = useMemo(
    () => orders.slice((safePage - 1) * pageSize, safePage * pageSize),
    [orders, safePage, pageSize]
  );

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
      `Hello ${STORE_INFO.name}, I'd like an update on my order ${ref} (${formatNaira(order.total || 0)}).`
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
                      item.lineTotal ??
                        (item.unitPrice || 0) * (item.quantity || 1)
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
                {downloadingPdfId === `${ref}:receipt`
                  ? "Generating…"
                  : "Receipt PDF"}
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
                {downloadingPdfId === `${ref}:invoice`
                  ? "Generating…"
                  : "Invoice PDF"}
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
      {/* Desktop Table (Blissville v2 AdminDataTable aesthetic) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[740px] border-collapse text-left text-sm tabular-nums">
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
              <th className="w-12 py-3.5 pl-2 pr-5" aria-hidden="true" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef2f8]">
            {visibleOrders.map((order) => {
              const ref = order.orderRef || order._id || order.id;
              const isOpen = expandedOrderId === ref;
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
                        "—"}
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
                        colSpan={7}
                        className="border-t border-[#e3eaf4] bg-[#f8fafd] px-6 py-4"
                      >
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

      {/* Mobile Stacked Card Deck (Blissville v2 pattern) */}
      <ul className="space-y-3 p-3 md:hidden">
        {visibleOrders.map((order) => {
          const ref = order.orderRef || order._id || order.id;
          const isOpen = expandedOrderId === ref;
          const items = Array.isArray(order.items) ? order.items : [];
          const firstImg = items.find((i) => i.image)?.image;
          const itemCount = items.length;

          return (
            <li
              key={ref}
              className={`rounded-2xl border bg-white p-4 shadow-[0_2px_10px_-4px_rgba(17,43,87,0.08)] transition-all ${
                isOpen ? "border-[#0D1A3D]/25 bg-[#f8fafd]" : "border-[#e3eaf4]"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onToggle(ref)}
                className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
              >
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
                <span
                  className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isOpen
                      ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                      : "border-slate-200/80 bg-slate-50 text-slate-500"
                  }`}
                >
                  <ChevronDown
                    className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge
                    status={order.paymentStatus || "Awaiting Verification"}
                  />
                  <StatusBadge status={order.status || "Pending"} />
                </div>
                <span className="font-sans text-sm font-bold text-[#0D1A3D] tabular-nums">
                  {formatNaira(order.total || 0)}
                </span>
              </div>

              {isOpen && (
                <div className="mt-3.5 border-t border-[#e3eaf4] pt-3.5">
                  {renderExpanded(order, ref)}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Pagination Footer (Blissville v2 TablePagination style) */}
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
  const bundlePrice = product.wholesalePrice || product.retailPrice || 0;
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-sm">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100"
      >
        <Image
          src={image}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 50vw, 260px"
          className="object-cover object-[50%_18%] transition-transform duration-300 hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-3.5">
        <p className="text-[10.5px] font-medium text-gray-500">
          {product.categoryName || "Wholesale"} · {product.bundleSize || 10} pcs
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-1 text-sm font-semibold text-gray-900 hover:text-primary-600"
        >
          {product.name}
        </Link>
        <p className="mt-1 font-sans text-sm font-semibold text-primary-500 tabular-nums">
          {formatNaira(bundlePrice)}
        </p>
        <div className="mt-3 flex items-center gap-2 pt-0.5">
          <Button
            type="button"
            size="sm"
            shape="rounded"
            onClick={() => onAddToCart(product)}
            className="h-8 flex-1 text-xs"
          >
            Add to cart
          </Button>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(product)}
              aria-label={removeLabel}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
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
  const [orders, setOrders] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(liveApi);
  const [expandedOrderId, setExpandedOrderId] = useState("");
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

  const latestOrderAddress = useMemo(() => {
    const withAddr = orders.find(
      (o) => o.shippingAddress?.street || o.shippingAddress?.preferredPark
    );
    return withAddr?.shippingAddress || null;
  }, [orders]);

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
    () => orders.filter((o) => o.paymentStatus === "Paid").length,
    [orders]
  );

  const totalSpent = useMemo(
    () =>
      orders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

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

  async function handleDownloadPdf(order, docType = "receipt") {
    const orderId = order.orderRef || order._id || order.id;
    const busyKey = `${orderId}:${docType}`;
    setDownloadingPdfId(busyKey);
    try {
      if (docType === "invoice") {
        await downloadOrderInvoicePdf(order);
        toast.success(`Downloaded invoice for ${orderId}`);
      } else {
        await downloadOrderReceiptPdf(order);
        toast.success(`Downloaded receipt for ${orderId}`);
      }
    } catch (err) {
      toast.error(err.message || "Could not generate PDF document.");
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
    `Data Copy Request — ${memberCode}`
  )}&body=${encodeURIComponent(
    `Hello Humaiddan Stores,\n\nI would like to request a copy of the personal data held for my account.\nMember ID: ${memberCode}\nEmail: ${user?.email || ""}\n\nThank you.`
  )}`;

  const deleteRequestMailto = `mailto:${STORE_INFO.email}?subject=${encodeURIComponent(
    `Account Deletion Request — ${memberCode}`
  )}&body=${encodeURIComponent(
    `Hello Humaiddan Stores,\n\nI would like to request deletion of my account.\nMember ID: ${memberCode}\nEmail: ${user?.email || ""}\n\nThank you.`
  )}`;

  const navGroups = [
    {
      heading: "Workspace",
      items: [
        { id: "dashboard", label: "Overview", icon: LayoutDashboard },
        { id: "orders", label: "Orders", icon: Package, count: orders.length },
        { id: "receipts", label: "Receipts & Invoices", icon: Receipt, count: orders.length },
        { id: "wishlist", label: "Wishlist", icon: Heart, count: wishlistIds.length },
      ],
    },
    {
      heading: "Account",
      items: [
        { id: "addresses", label: "Addresses", icon: MapPin, count: savedAddresses.length },
        { id: "profile", label: "Profile & Security", icon: User },
        { id: "alerts", label: "Notifications", icon: Bell },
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

          {/* Navigation Groups — Soft Harmonized Active State (No Harsh Black) */}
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
              {/* Refined Editorial Page Header — Retains Both Buttons */}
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
                    Track orders, download PDF receipts &amp; invoices, and manage your account.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    shape="rounded"
                    className="border-[#D5DAE3] bg-white text-[#0D1A3D] hover:bg-gray-50"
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

              {/* Warning Action Banner — Ready for Checkout */}
              {cartBundleCount > 0 && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-5 py-3.5 shadow-[0_1px_3px_rgba(180,83,9,0.08)]"
                >
                  <div className="flex items-center gap-3 text-[13.5px] text-amber-950">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 ring-1 ring-amber-300/70">
                      <ShoppingBag className="size-4" strokeWidth={1.9} />
                    </span>
                    <p>
                      <span className="font-bold text-amber-950">
                        {cartBundleCount} {cartBundleCount === 1 ? "item" : "items"}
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

              {cartBundleCount === 0 && awaitingPaymentOrders.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-5 py-3.5">
                  <div className="flex items-center gap-3 text-sm text-amber-950">
                    <Clock className="size-4 shrink-0 text-amber-600" />
                    <p>
                      <strong>{awaitingPaymentOrders.length}</strong>{" "}
                      {awaitingPaymentOrders.length === 1 ? "order is" : "orders are"}{" "}
                      awaiting transfer verification.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter("pending");
                      setActiveTab("orders");
                    }}
                    className="cursor-pointer text-xs font-semibold text-amber-900 underline underline-offset-4 hover:text-amber-700"
                  >
                    View pending orders →
                  </button>
                </div>
              )}

              {/* Clean Subtle-Tinted KPI Strip — Streamlined Editorial Type */}
              <div className="grid grid-cols-2 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
                {[
                  {
                    label: "Orders",
                    value: loadingOrders ? "—" : orders.length,
                    sub: `${inProgressCount} in progress`,
                    icon: Package,
                    iconBox: "bg-[#EEF1F7] text-[#0D1A3D]",
                    onClick: () => setActiveTab("orders"),
                  },
                  {
                    label: "Delivered",
                    value: loadingOrders ? "—" : deliveredCount,
                    sub: "Items received",
                    icon: Truck,
                    iconBox: "bg-emerald-50 text-emerald-700",
                    onClick: () => {
                      setOrderFilter("delivered");
                      setActiveTab("orders");
                    },
                  },
                  {
                    label: "Total Spent",
                    value: loadingOrders ? "—" : formatNaira(totalSpent),
                    sub: `${confirmedPaymentsCount} confirmed ${confirmedPaymentsCount === 1 ? "payment" : "payments"}`,
                    icon: Wallet,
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

              {/* Expansive 12-Column Main Grid */}
              <div className="grid items-start gap-6 xl:grid-cols-12">
                {/* Left 8 Columns: Recent Orders Table */}
                <section className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)] xl:col-span-8">
                  <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
                    <div>
                      <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                        Recent Orders
                      </h2>
                      <p className="mt-0.5 text-[12.5px] text-gray-500">
                        Click any row to view items, download PDF receipt/invoice, or reorder.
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
                </section>

                {/* Right 4 Columns: Clean Consolidated Account Panel */}
                <div className="space-y-4 xl:col-span-4">
                  <section className="overflow-hidden rounded-2xl border border-[#DCE2EE] bg-[#F0F3F9] shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                    <div className="flex items-center justify-between border-b border-[#DCE2EE] px-5 py-4">
                      <h2 className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                        Your Account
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
                          Contact
                        </dt>
                        <dd className="mt-1 font-medium text-gray-900">
                          {user?.name || "—"}
                        </dd>
                        <dd className="mt-0.5 truncate text-[12.5px] text-gray-600">
                          {user?.email || "—"}
                          {user?.phone ? ` · ${user.phone}` : ""}
                        </dd>
                      </div>

                      <div className="py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#0D1A3D]/55">
                            Delivery Address
                          </dt>
                          <button
                            type="button"
                            onClick={() => setActiveTab("addresses")}
                            className="cursor-pointer text-[11.5px] font-semibold text-[#0D1A3D]/70 hover:text-[#0D1A3D] hover:underline underline-offset-4"
                          >
                            {defaultAddress ? "Change" : "Add"}
                          </button>
                        </div>
                        <dd className="mt-1 text-xs leading-relaxed text-gray-700">
                          {defaultAddress ? (
                            <>
                              {defaultAddress.street}, {defaultAddress.city}, {defaultAddress.state}
                            </>
                          ) : latestOrderAddress ? (
                            latestOrderAddress.preferredPark ? (
                              `Park: ${latestOrderAddress.preferredPark}, ${latestOrderAddress.city}, ${latestOrderAddress.state}`
                            ) : (
                              [
                                latestOrderAddress.street,
                                latestOrderAddress.city,
                                latestOrderAddress.state,
                              ]
                                .filter(Boolean)
                                .join(", ")
                            )
                          ) : (
                            "No default address saved yet."
                          )}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE2EE] bg-white/60 px-5 py-3 text-[11.5px] text-gray-600">
                      <span>Park delivery: Tue &amp; Fri only</span>
                      <a
                        href={STORE_INFO.whatsapp}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#126B36] hover:underline underline-offset-4"
                      >
                        <WhatsAppIcon className="size-3.5" />
                        <span>Support</span>
                      </a>
                    </div>
                  </section>

                  {role === "retail" && (
                    <section className="flex items-center justify-between gap-4 rounded-2xl bg-[#0D1A3D] px-5 py-4 text-white">
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-accent-300">
                          Wholesale Pricing
                        </p>
                        <p className="mt-0.5 text-xs text-white/80">
                          Stocking a boutique? Unlock bulk tiers.
                        </p>
                      </div>
                      <Link
                        href="/wholesale/apply"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-accent-300 transition-colors hover:bg-white/20"
                      >
                        <span>Apply</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </section>
                  )}
                </div>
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
                    Track deliveries, inspect purchased items, and download PDF receipts or invoices.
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

          {/* ---------------------- RECEIPTS & INVOICES ----------------------- */}
          {activeTab === "receipts" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                  Receipts &amp; Invoices
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Download instant PDF receipts and invoices generated from your live order records.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
                {loadingOrders ? (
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
                        <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc]">
                          <th className="py-3.5 pl-5 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Reference</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Date</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Payment Status</th>
                          <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Proof</th>
                          <th className="px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Amount</th>
                          <th className="py-3.5 pl-3.5 pr-5 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">Download</th>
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
                                    className="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary-600 hover:underline underline-offset-4"
                                  >
                                    <ExternalLink className="size-3.5" />
                                    <span>
                                      {openingReceiptId === ref ? "Opening…" : "View proof"}
                                    </span>
                                  </button>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-right font-sans text-[13.5px] font-semibold text-gray-900 tabular-nums">
                                {formatNaira(order.total || 0)}
                              </td>
                              <td className="space-x-2 px-5 py-3.5 text-right">
                                <Button
                                  type="button"
                                  size="sm"
                                  shape="rounded"
                                  disabled={downloadingPdfId === `${ref}:receipt`}
                                  onClick={() => handleDownloadPdf(order, "receipt")}
                                  className="h-8 text-xs"
                                >
                                  <Download className="size-3.5" />
                                  <span>
                                    {downloadingPdfId === `${ref}:receipt`
                                      ? "…"
                                      : "Receipt PDF"}
                                  </span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  shape="rounded"
                                  disabled={downloadingPdfId === `${ref}:invoice`}
                                  onClick={() => handleDownloadPdf(order, "invoice")}
                                  className="h-8 bg-white text-xs"
                                >
                                  <FileText className="size-3.5" />
                                  <span>
                                    {downloadingPdfId === `${ref}:invoice`
                                      ? "…"
                                      : "Invoice PDF"}
                                  </span>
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

          {/* ---------------------------- WISHLIST ---------------------------- */}
          {activeTab === "wishlist" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                    Wishlist
                  </h1>
                  <p className="mt-1 text-sm text-gray-500">
                    Products you saved for your next restock.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" shape="rounded" className="bg-white">
                  <Link href="/wishlist">Open Full Page</Link>
                </Button>
              </div>

              {wishlistProducts.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white">
                  <EmptyBlock
                    icon={Heart}
                    title="Your wishlist is empty"
                    description="Tap the heart icon on any product to save it here."
                    actionLabel="Explore Collections"
                    actionHref="/shop"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
              )}

              {recentProducts.length > 0 && (
                <div className="space-y-4 border-t border-gray-200 pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <History className="size-4 text-primary-500" />
                      <h2 className="font-display text-base font-bold text-gray-900">
                        Recently Viewed
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearRecentlyViewed();
                        toast.info("Cleared recently viewed history");
                      }}
                      className="cursor-pointer text-xs font-medium text-gray-500 hover:text-rose-600"
                    >
                      Clear history
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {recentProducts.map((product) => (
                      <ProductGridCard
                        key={product.id || product.slug}
                        product={product}
                        onAddToCart={handleAddProductToCart}
                      />
                    ))}
                  </div>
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
                    <Button type="submit" size="sm" shape="rounded" disabled={savingAddress}>
                      {savingAddress ? "Saving…" : "Save Address"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      shape="rounded"
                      onClick={() => setShowAddressForm(false)}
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
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                  Profile &amp; Security
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Update your details, manage your password, and control active sessions.
                </p>
              </div>

              <div className="grid items-start gap-6 xl:grid-cols-12">
                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 xl:col-span-8"
                >
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Personal Information
                  </h2>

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
                    <FormField
                      id="pf-email"
                      label="Email Address"
                      hint="Registered sign-in email"
                    >
                      <Input id="pf-email" value={user?.email || ""} readOnly disabled />
                    </FormField>
                    <FormField
                      id="pf-uid"
                      label="Member ID"
                      hint="Shown on receipts & invoices"
                    >
                      <Input id="pf-uid" value={memberCode} readOnly disabled />
                    </FormField>
                  </div>

                  <Button type="submit" shape="rounded" disabled={savingProfile}>
                    {savingProfile ? "Saving…" : "Save Changes"}
                  </Button>
                </form>

                <div className="space-y-5 xl:col-span-4">
                  <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <h2 className="font-display text-sm font-bold text-gray-900">
                      Password &amp; Sessions
                    </h2>
                    <div className="mt-4 space-y-2.5">
                      <Button asChild variant="outline" size="sm" shape="rounded" className="w-full justify-start">
                        <Link href="/set-password?next=/dashboard">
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
                    </div>
                  </section>

                  <section className="rounded-xl border border-primary-100 bg-primary-50 p-5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-primary-600">
                      Account Safety
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-primary-900/80">
                      Humaiddan Stores will never ask for your password by phone, WhatsApp, or email.
                    </p>
                    <Link
                      href="/contact"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline underline-offset-4"
                    >
                      <span>Contact Support</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* -------------------------- NOTIFICATIONS ------------------------- */}
          {activeTab === "alerts" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                  Notifications &amp; Delivery Days
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Get restock alerts first and check our weekly dispatch schedule.
                </p>
              </div>

              <div className="grid items-start gap-6 lg:grid-cols-2">
                <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Bell className="size-4 text-primary-500" />
                    <h2 className="font-display text-sm font-bold text-gray-900">
                      Restock Email Alerts
                    </h2>
                  </div>
                  <p className="text-sm text-gray-600">
                    Receive email notifications when fresh wholesale bales and seasonal edits land in stock.
                  </p>
                  {subscribedDone && (
                    <FormAlert variant="success" title="Subscribed">
                      You&apos;re on our restock alert list for {newsletterEmail}.
                    </FormAlert>
                  )}
                  <form onSubmit={handleSubscribeNewsletter} className="space-y-3">
                    <FormField id="nl-email" label="Email address" required>
                      <Input
                        id="nl-email"
                        type="email"
                        value={newsletterEmail}
                        onChange={(e) => {
                          setNewsletterEmail(e.target.value);
                          setSubscribedDone(false);
                        }}
                        placeholder="you@example.com"
                        required
                      />
                    </FormField>
                    <Button type="submit" shape="rounded" disabled={subscribing}>
                      <Bell className="size-4" />
                      <span>{subscribing ? "Saving…" : "Subscribe to Alerts"}</span>
                    </Button>
                  </form>
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Truck className="size-4 text-primary-500" />
                    <h2 className="font-display text-sm font-bold text-gray-900">
                      Weekly Dispatch Schedule
                    </h2>
                  </div>
                  <ul className="mt-4 space-y-3 text-sm text-gray-600">
                    <li className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 size-4 shrink-0 text-primary-500" />
                      <span>
                        <strong className="text-gray-900">Warehouse Pickup:</strong> Mon–Fri, 9:00 AM–5:00 PM at Abulegba, Lagos (Free).
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Truck className="mt-0.5 size-4 shrink-0 text-primary-500" />
                      <span>
                        <strong className="text-gray-900">Interstate Park Delivery:</strong> Tuesdays &amp; Fridays only nationwide.
                      </span>
                    </li>
                  </ul>
                  <a
                    href={STORE_INFO.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-[#25D366]/35 bg-[#EBFBF1] px-4 text-xs font-semibold text-[#126B36] transition-colors hover:border-[#1E9E50] hover:bg-[#1E9E50] hover:text-white"
                  >
                    <WhatsAppIcon className="size-4" />
                    <span>Chat with Sales Desk</span>
                  </a>
                </section>
              </div>
            </div>
          )}

          {/* ------------------------- PRIVACY & DATA ------------------------- */}
          {activeTab === "privacy" && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-primary-950">
                  Privacy &amp; Data
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your privacy requests, sessions, and store policies. We aim to respond within 30 days.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Request Your Data
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                    Ask for a copy of the personal information we hold about your account and orders.
                  </p>
                  <a
                    href={dataRequestMailto}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-800 hover:border-primary-500 hover:text-primary-600"
                  >
                    <Mail className="size-3.5" />
                    <span>Request a Copy</span>
                  </a>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Delete Your Account
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                    Request account closure and deletion of personal records not legally required for invoices.
                  </p>
                  <a
                    href={deleteRequestMailto}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-800 hover:border-rose-500 hover:text-rose-700"
                  >
                    <Mail className="size-3.5" />
                    <span>Request Deletion</span>
                  </a>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Messages &amp; Alerts
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                    Order updates and restock alerts are separate. Update your restock preferences anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("alerts")}
                    className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-800 hover:border-primary-500 hover:text-primary-600"
                  >
                    Notification Settings
                  </button>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Active Sessions
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
                    Sign out across every browser and device immediately if using a shared computer.
                  </p>
                  <button
                    type="button"
                    onClick={handleLogoutAll}
                    className="mt-4 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-xs font-semibold text-gray-800 hover:border-primary-500 hover:text-primary-600"
                  >
                    <LogOut className="size-3.5" />
                    <span>Sign out of all devices</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-6 py-4">
                <div>
                  <p className="font-display text-sm font-bold text-gray-900">
                    Read our full policies
                  </p>
                  <p className="text-xs text-gray-500">
                    How we protect your data and the rules that apply to orders.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <Link
                    href="/policies/privacy"
                    className="inline-flex h-9 items-center rounded-lg border border-gray-300 bg-white px-3.5 text-gray-800 hover:border-primary-500"
                  >
                    Privacy Policy
                  </Link>
                  <Link
                    href="/policies/terms"
                    className="inline-flex h-9 items-center rounded-lg border border-gray-300 bg-white px-3.5 text-gray-800 hover:border-primary-500"
                  >
                    Terms of Service
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex h-9 items-center px-2 text-primary-600 hover:underline"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                If you are not satisfied with how we handle a privacy request, you can contact the Nigeria Data Protection Commission at{" "}
                <a
                  href="https://ndpc.gov.ng"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary-600 underline underline-offset-2"
                >
                  ndpc.gov.ng
                </a>
                .
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
