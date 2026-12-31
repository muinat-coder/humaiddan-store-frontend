"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Award,
  Bike,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  Instagram,
  KeyRound,
  Mail,
  MailWarning,
  MapPin,
  MessageCircle,
  MessageSquare,
  MonitorSmartphone,
  Package,
  Phone,
  GitMerge,
  Receipt,
  ShieldCheck,
  ShieldOff,
  ShoppingBag,
  Star,
  Truck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { resolveStockStatus } from "@/services";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, normalizeWhatsAppDigits } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { StatusBadge } from "@/components/admin/AdminWidgets";
import { ConfirmRoleChangeModal } from "@/components/admin/ConfirmRoleChangeModal";
import { ConfirmUserStatusModal } from "@/components/admin/ConfirmUserStatusModal";
import { ImpersonateUserModal } from "@/components/admin/ImpersonateUserModal";
import { CustomerMergeModal } from "@/components/admin/CustomerMergeModal";
import { OrderThumbStack } from "@/components/shared/OrderThumbStack";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const ROLE_DOT = {
  retail: "bg-slate-400",
  wholesale: "bg-sky-500",
  premium_wholesale: "bg-emerald-500",
  staff: "bg-[#C99A35]",
  admin: "bg-[#0D1A3D]",
  wholesale_applicant: "bg-[#9A7218]",
};

const ROLE_OPTIONS = [
  { value: "retail", label: "Standard Buyer" },
  { value: "wholesale", label: "Distributor" },
  { value: "premium_wholesale", label: "Premium Distributor" },
  { value: "staff", label: "Staff" },
  { value: "admin", label: "Admin" },
];

const ROLE_META = {
  retail: {
    label: "Standard Buyer",
    accent: "bg-[#0D1A3D]",
    pill: "border-[#DCE3EE] bg-[#F7F9FC] text-[#0D1A3D]",
    avatar: "bg-[#EEF2F7] text-[#0D1A3D] ring-[#DCE3EE]",
  },
  wholesale_applicant: {
    label: "Distributor Applicant",
    accent: "bg-[#C8A44D]",
    pill: "border-[#E2D4B0] bg-[#FAF6EC] text-[#7A6126]",
    avatar: "bg-[#FAF6EC] text-[#7A6126] ring-[#E2D4B0]",
  },
  wholesale: {
    label: "Distributor",
    accent: "bg-sky-500",
    pill: "border-sky-200 bg-sky-50 text-sky-800",
    avatar: "bg-sky-50 text-sky-800 ring-sky-200",
  },
  premium_wholesale: {
    label: "Premium Distributor",
    accent: "bg-emerald-500",
    pill: "border-emerald-300 bg-emerald-50 text-emerald-800",
    avatar: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  },
  staff: {
    label: "Staff",
    accent: "bg-accent-500",
    pill: "border-[#E6CFA0] bg-[#FEF8EA] text-[#8E6514]",
    avatar: "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]",
  },
  admin: {
    label: "Admin",
    accent: "bg-[#0D1A3D]",
    pill: "border-[#0D1A3D] bg-[#0D1A3D] text-[#EAD08B]",
    avatar: "bg-[#0D1A3D] text-[#EAD08B] ring-[#0D1A3D]",
  },
};

const PAYMENT_PILL = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  verified: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  "awaiting verification":
    "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30",
  pending: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30",
  rejected: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
  refunded: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15",
};

const PAYMENT_DOT = {
  paid: "bg-emerald-500",
  confirmed: "bg-emerald-500",
  verified: "bg-emerald-500",
  "awaiting verification": "bg-amber-500",
  pending: "bg-amber-500",
  rejected: "bg-rose-500",
  refunded: "bg-rose-500",
};

const FULFILLMENT_STEPS = [
  { key: "Order Placed", step: 1, color: "bg-amber-500", text: "text-[#8E6514]" },
  { key: "Confirmed", step: 2, color: "bg-[#0D1A3D]", text: "text-[#0D1A3D]" },
  { key: "Packing", step: 3, color: "bg-[#3B5BA9]", text: "text-[#22417E]" },
  { key: "Dispatched", step: 4, color: "bg-sky-500", text: "text-sky-700" },
  { key: "Delivered", step: 5, color: "bg-emerald-500", text: "text-emerald-700" },
];

const ACTIVITY_STYLES = {
  order_placed: { Icon: ShoppingBag, box: "bg-sky-50 text-sky-700 ring-sky-200/80" },
  order_delivered: { Icon: Truck, box: "bg-emerald-50 text-emerald-700 ring-emerald-200/80" },
  order_cancelled: { Icon: XCircle, box: "bg-rose-50 text-rose-700 ring-rose-200/80" },
  application_submitted: { Icon: Briefcase, box: "bg-violet-50 text-violet-700 ring-violet-200/80" },
  enquiry_sent: { Icon: MessageSquare, box: "bg-indigo-50 text-indigo-700 ring-indigo-200/80" },
  review_submitted: { Icon: Star, box: "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]" },
  account_created: { Icon: UserCheck, box: "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]" },
  login: { Icon: KeyRound, box: "bg-teal-50 text-teal-700 ring-teal-200/80" },
  session: { Icon: MonitorSmartphone, box: "bg-slate-100 text-slate-600 ring-slate-200" },
};

const ACTIVITY_FILTERS = [
  { id: "all", label: "All activity" },
  { id: "orders", label: "Orders" },
  { id: "account", label: "Account" },
  { id: "applications", label: "Applications" },
  { id: "messages", label: "Messages" },
  { id: "reviews", label: "Reviews" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(value, withTime = false) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  if (withTime) {
    return d.toLocaleString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function formatRelative(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

function normalizeWhatsAppUrl(raw) {
  const digits = normalizeWhatsAppDigits(raw);
  return digits ? `https://wa.me/${digits}` : "";
}

function normalizeInstagram(raw) {
  const handle = String(raw || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "");
  return handle ? { handle: `@${handle}`, url: `https://www.instagram.com/${encodeURIComponent(handle)}/` } : null;
}

function DeliveryCell({ order }) {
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

function PaymentPill({ status }) {
  const key = String(status || "Awaiting Verification").toLowerCase();
  const pill = PAYMENT_PILL[key] || "bg-[#F4F6FA] text-[#475569] ring-1 ring-inset ring-[#DCE3EE]";
  const dot = PAYMENT_DOT[key] || "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      <span>{status || "Awaiting Verification"}</span>
    </span>
  );
}

function FulfillmentCell({ status }) {
  const normalized = normalizeOrderStatus(status);
  if (normalized.toLowerCase() === "cancelled") {
    return (
      <div className="min-w-[110px]">
        <p className="text-[12.5px] font-semibold text-rose-600">Cancelled</p>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-rose-200/80" aria-hidden="true" />
      </div>
    );
  }
  const activeStep = FULFILLMENT_STEPS.find((s) => s.key === normalized) || FULFILLMENT_STEPS[0];
  return (
    <div className="min-w-[115px]">
      <div className="flex items-center justify-between gap-2">
        <p className={`text-[12.5px] font-semibold ${activeStep.text}`}>{activeStep.key}</p>
        <span className="text-[10.5px] font-medium text-[#94A3B8] tabular-nums">
          {activeStep.step}/5
        </span>
      </div>
      <div className="mt-1.5 flex gap-1" aria-hidden="true">
        {FULFILLMENT_STEPS.map((seg) => (
          <span
            key={seg.key}
            className={`h-1.5 flex-1 rounded-full ${
              seg.step <= activeStep.step ? activeStep.color : "bg-[#E5EBF3]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { customers: mockCustomers, orders: mockOrders } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const currentSessionUser = useSessionStore((state) => state.user);
  const currentSessionRole = useSessionStore((state) => state.role);
  const liveApi = isApiConfigured();

  const [customer, setCustomer] = useState(
    liveApi ? null : mockCustomers.find((c) => c.id === id) || null
  );
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState(
    liveApi ? [] : mockOrders.filter((o) => o.customerId === id)
  );
  const [customPayments, setCustomPayments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activity, setActivity] = useState([]);

  const [loading, setLoading] = useState(liveApi);
  const [activeTab, setActiveTab] = useState("overview");
  const [activityFilter, setActivityFilter] = useState("all");
  const [orderSort, setOrderSort] = useState({ key: "date", dir: "desc" });
  const [updatingRole, setUpdatingRole] = useState(false);
  const [pendingNextRole, setPendingNextRole] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [impersonateOpen, setImpersonateOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!liveApi || !id) return;
    setLoading(true);
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getCustomerById(id, token);
      const data = res?.data;
      if (data?.customer) {
        setCustomer(data.customer);
        setStats(data.stats || null);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setCustomPayments(Array.isArray(data.customPayments) ? data.customPayments : []);
        setApplications(Array.isArray(data.wholesaleApplications) ? data.wholesaleApplications : []);
        setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setWishlistProducts(Array.isArray(data.wishlistProducts) ? data.wishlistProducts : []);
        setSessions(Array.isArray(data.sessions) ? data.sessions : []);
        setActivity(Array.isArray(data.activity) ? data.activity : []);
      } else {
        setCustomer(null);
      }
    } catch (err) {
      toast.error(err.message || "Could not load user details.");
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, [liveApi, id, getValidAccessToken]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  function requestRoleChange(nextRole) {
    if (!customer || !nextRole || nextRole === customer.role) return;
    setPendingNextRole(nextRole);
  }

  async function confirmRoleChange() {
    if (!customer || !liveApi || !pendingNextRole) return;
    const nextRole = pendingNextRole;
    setUpdatingRole(true);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(customer.id || customer._id, nextRole, token);
      setCustomer((prev) => ({ ...prev, role: nextRole }));
      const label = ROLE_OPTIONS.find((r) => r.value === nextRole)?.label || nextRole;
      toast.success(`Updated ${customer.name} to ${label}`);
      setPendingNextRole(null);
    } catch (err) {
      toast.error(err.message || "Could not update role.");
    } finally {
      setUpdatingRole(false);
    }
  }

  async function confirmStatusChange(reason = "") {
    if (!customer || !liveApi || !pendingStatusChange) return;
    setUpdatingStatus(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.updateCustomerStatus(
        customer.id || customer._id,
        { isActive: pendingStatusChange.nextIsActive, reason },
        token
      );
      const updated = res?.data;
      setCustomer((prev) => ({
        ...prev,
        isActive: updated?.isActive ?? pendingStatusChange.nextIsActive,
        deactivatedAt: updated?.deactivatedAt ?? null,
        deactivatedBy: updated?.deactivatedBy ?? "",
        deactivationReason: updated?.deactivationReason ?? "",
      }));
      toast.success(
        pendingStatusChange.nextIsActive
          ? `Reactivated ${customer.name}`
          : `Deactivated ${customer.name}`
      );
      setPendingStatusChange(null);
      void loadDetail();
    } catch (err) {
      toast.error(err.message || "Could not update account status.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  const computedStats = useMemo(() => {
    if (stats) return stats;
    const totalSpend = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const confirmedSpend = orders
      .filter((o) => String(o.paymentStatus || "").toLowerCase() === "paid")
      .reduce((s, o) => s + (Number(o.total) || 0), 0);
    const deliveredOrdersCount = orders.filter(
      (o) => normalizeOrderStatus(o.status) === "Delivered"
    ).length;
    const awaitingOrdersCount = orders.filter(
      (o) => String(o.paymentStatus || "").toLowerCase() === "awaiting verification"
    ).length;
    return {
      ordersCount: orders.length,
      paidOrdersCount: orders.filter((o) => String(o.paymentStatus || "").toLowerCase() === "paid").length,
      deliveredOrdersCount,
      awaitingOrdersCount,
      totalSpend,
      confirmedSpend,
      averageOrderValue: orders.length ? totalSpend / orders.length : 0,
      totalBundles: orders.reduce((s, o) => s + (Number(o.totalBundles) || 0), 0),
      totalPieces: orders.reduce((s, o) => s + (Number(o.totalPieces) || 0), 0),
      wishlistCount: wishlistProducts.length,
      applicationsCount: applications.length,
      enquiriesCount: enquiries.length,
      reviewsCount: reviews.length,
      activeSessionsCount: sessions.filter((s) => s.active).length,
    };
  }, [stats, orders, wishlistProducts.length, applications.length, enquiries.length, reviews.length, sessions]);

  const sortedOrders = useMemo(() => {
    const copy = [...orders];
    copy.sort((a, b) => {
      let cmp = 0;
      if (orderSort.key === "ref") {
        cmp = String(a.orderRef || a.id || "").localeCompare(String(b.orderRef || b.id || ""));
      } else if (orderSort.key === "total") {
        cmp = (Number(a.total) || 0) - (Number(b.total) || 0);
      } else if (orderSort.key === "status") {
        cmp = normalizeOrderStatus(a.status).localeCompare(normalizeOrderStatus(b.status));
      } else {
        cmp = new Date(a.createdAt || a.date || 0).getTime() - new Date(b.createdAt || b.date || 0).getTime();
      }
      return orderSort.dir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [orders, orderSort]);

  const filteredActivity = useMemo(() => {
    if (activityFilter === "all") return activity;
    return activity.filter((item) => item.category === activityFilter);
  }, [activity, activityFilter]);

  function toggleOrderSort(key) {
    setOrderSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "ref" || key === "status" ? "asc" : "desc" }
    );
  }

  function SortIcon({ col }) {
    if (orderSort.key !== col) return <ArrowUpDown className="size-3 text-[#9AA8BC]" aria-hidden="true" />;
    return orderSort.dir === "asc" ? (
      <ArrowUp className="size-3 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-36 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="rounded-2xl border border-[#E3EAF4] bg-white p-10 text-center">
        <p className="font-display text-lg font-semibold text-[#0D1A3D]">User not found</p>
        <p className="mt-1 text-sm text-[#64748B]">This account may have been removed.</p>
        <Button asChild variant="outlineWhite" size="sm" shape="pill" className="mt-5">
          <Link href="/admin/customers">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Users & Roles</span>
          </Link>
        </Button>
      </div>
    );
  }

  const roleMeta = ROLE_META[customer.role] || ROLE_META.retail;
  const bp = customer.businessProfile || {};
  const hasBusinessProfile = Boolean(
    bp.logoUrl ||
      bp.businessAddress ||
      bp.businessCity ||
      bp.businessState ||
      bp.businessPhone ||
      bp.whatsapp ||
      bp.instagramHandle ||
      bp.bio
  );
  const addresses = Array.isArray(customer.addresses) ? customer.addresses : [];
  const avatarSrc = bp.logoUrl || customer.avatarUrl || "";
  const phoneNumber = customer.phone || bp.businessPhone || addresses[0]?.phone || "";
  const waUrl = normalizeWhatsAppUrl(bp.whatsapp || phoneNumber);
  const ig = normalizeInstagram(bp.instagramHandle);
  const isDistributor = ["wholesale", "premium_wholesale"].includes(customer.role);

  const tabs = [
    { id: "overview", label: "Overview & Activity", count: activity.length },
    { id: "orders", label: "Orders", count: orders.length },
    { id: "applications", label: "Applications", count: applications.length },
    { id: "messages", label: "Messages & Reviews", count: enquiries.length + reviews.length },
    { id: "profile", label: "Wishlist & Profile", count: wishlistProducts.length + addresses.length },
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Users & Roles</span>
        </Link>
        <span className="text-[11px] font-medium text-[#94A3B8] tabular-nums">
          ID: {String(customer.id || customer._id).slice(-8).toUpperCase()}
        </span>
      </div>

      {/* Read-only Merged Archive Banner */}
      {customer.mergedInto && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2.5">
            <GitMerge className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              This account was merged into{" "}
              <strong className="font-semibold">
                {customer.mergedIntoTarget?.name || "another account"}
              </strong>
              {customer.mergedAt
                ? ` on ${new Date(customer.mergedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`
                : ""}
              . All orders, payments, and uploads now live on the target profile.
              {customer.mergedEmail ? ` (Archived email: ${customer.mergedEmail})` : ""}
            </span>
          </div>
          <Link
            href={`/admin/customers/${encodeURIComponent(String(customer.mergedInto))}`}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-xs font-semibold text-[#0D1A3D] ring-1 ring-inset ring-amber-300 hover:bg-amber-100"
          >
            <span>Open Target Profile</span>
          </Link>
        </div>
      )}

      {/* Deactivated Account Banner */}
      {!customer.mergedInto && customer.isActive === false && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/85 px-4 py-3 text-xs text-rose-950"
        >
          <div className="flex items-start gap-2.5">
            <ShieldOff className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Account deactivated</strong>
              {customer.deactivatedAt
                ? ` on ${new Date(customer.deactivatedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`
                : ""}
              {customer.deactivatedBy ? ` by ${customer.deactivatedBy}` : ""}. Sign-in and new
              order/payment assignment are blocked.
              {customer.deactivationReason
                ? ` Reason: ${customer.deactivationReason}`
                : ""}
            </span>
          </div>
          {liveApi && currentSessionRole === "admin" && (
            <button
              type="button"
              onClick={() => setPendingStatusChange({ nextIsActive: true })}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              <span>Reactivate</span>
            </button>
          )}
        </div>
      )}

      {/* Colorful Identity Hero Card */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_1px_4px_rgba(13,26,61,0.05)]">
        <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 ${roleMeta.accent}`} />

        <div className="flex flex-col justify-between gap-6 p-6 pt-7 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={customer.name}
                className="size-16 shrink-0 rounded-2xl object-cover ring-2 ring-[#E5EBF3] sm:size-20"
              />
            ) : (
              <span
                className={`flex size-16 shrink-0 items-center justify-center rounded-2xl font-display text-xl font-bold ring-1 ring-inset sm:size-20 ${roleMeta.avatar}`}
              >
                {getInitials(customer.name)}
              </span>
            )}

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold leading-tight tracking-[-0.025em] text-[#0D1A3D]">
                  {customer.name}
                </h1>
                <StatusBadge status={customer.isActive === false ? "Inactive" : "Active"} />
                {liveApi && customer.emailVerified === true && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Verified
                  </span>
                )}
                {liveApi && customer.emailVerified === false && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                    <MailWarning className="size-3" aria-hidden="true" />
                    Unverified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6C84]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span className="font-medium text-[#334155]">{customer.email}</span>
                </span>
                {phoneNumber && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5 text-[#94A3B8]" aria-hidden="true" />
                    <span>{phoneNumber}</span>
                  </span>
                )}
                {customer.businessName && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="size-3.5 text-[#94A3B8]" aria-hidden="true" />
                    <span className="font-medium text-[#334155]">{customer.businessName}</span>
                  </span>
                )}
                {customer.createdAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-[#94A3B8]" aria-hidden="true" />
                    <span>Joined {formatDate(customer.createdAt)}</span>
                  </span>
                )}
              </div>

              {/* Quick contact actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <MessageCircle className="size-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {phoneNumber && (
                  <a
                    href={`tel:${phoneNumber.replace(/[^\d+]/g, "")}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC]"
                  >
                    <Phone className="size-3 text-[#64748B]" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                )}
                <a
                  href={`mailto:${customer.email}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC]"
                >
                  <Mail className="size-3 text-[#64748B]" aria-hidden="true" />
                  <span>Email</span>
                </a>
                {ig && (
                  <a
                    href={ig.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#475569] transition-colors hover:text-[#0D1A3D]"
                  >
                    <Instagram className="size-3" aria-hidden="true" />
                    <span>{ig.handle}</span>
                  </a>
                )}
                {liveApi &&
                  currentSessionRole === "admin" &&
                  !customer.mergedInto &&
                  customer.role !== "admin" &&
                  customer.role !== "staff" && (
                    <button
                      type="button"
                      onClick={() => setMergeOpen(true)}
                      className="inline-flex h-8 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                    >
                      <GitMerge className="size-3.5" aria-hidden="true" />
                      <span>Merge / Assign Orders</span>
                    </button>
                  )}
                {liveApi &&
                  currentSessionRole === "admin" &&
                  customer.isActive !== false &&
                  customer.role !== "admin" &&
                  String(customer.id || customer._id) !==
                    String(currentSessionUser?.id || currentSessionUser?._id || "") && (
                    <button
                      type="button"
                      onClick={() => setImpersonateOpen(true)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#0D1A3D]/20 bg-[#F4F6FC] px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>View as user</span>
                    </button>
                  )}
                {isDistributor && (
                  <Link
                    href="/distributors"
                    target="_blank"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 text-[11.5px] font-semibold text-sky-800 transition-colors hover:bg-sky-100"
                  >
                    <span>Public listing</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Role Switcher */}
          {liveApi && customer.role && (
            <div className="flex shrink-0 flex-col gap-1.5 rounded-2xl border border-[#E5EBF3] bg-[#F6F8FB] p-3.5 lg:min-w-[230px]">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                Assigned Role
              </span>
              <Select
                aria-label={`Change role for ${customer.name}`}
                value={customer.role}
                disabled={updatingRole}
                onValueChange={(nextRole) => requestRoleChange(nextRole)}
                size="sm"
                shape="pill"
                popoverWidth="auto"
                className={`w-full ${roleMeta.pill}`}
                chevronClassName={
                  customer.role === "admin"
                    ? "text-[#EAD08B] group-hover:text-[#EAD08B] group-data-[state=open]:text-[#EAD08B]"
                    : "text-current opacity-70 group-hover:text-current group-data-[state=open]:text-current"
                }
                options={[
                  ...(customer.role === "wholesale_applicant"
                    ? [
                        {
                          value: "wholesale_applicant",
                          label: "Distributor Applicant (Pending)",
                          dot: ROLE_DOT.wholesale_applicant,
                          disabled: true,
                        },
                      ]
                    : []),
                  ...ROLE_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                    dot: ROLE_DOT[opt.value],
                  })),
                ]}
              />
              <p className="text-[11px] text-[#64748B]">
                Last login: <strong className="font-semibold text-[#334155]">{formatRelative(customer.lastLoginAt) || "Never"}</strong>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 5 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Confirmed Paid</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Receipt className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-2xl">
            {formatNaira(computedStats.confirmedSpend || 0)}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {computedStats.paidOrdersCount} paid {computedStats.paidOrdersCount === 1 ? "order" : "orders"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Order Value</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF2FA] text-[#0D1A3D]">
              <ShoppingBag className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-2xl">
            {formatNaira(computedStats.totalSpend || 0)}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            Avg {formatNaira(computedStats.averageOrderValue || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Orders Placed</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-2xl">
            {computedStats.ordersCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {computedStats.totalBundles} {computedStats.totalBundles === 1 ? "item" : "items"}
            {computedStats.totalPieces > 0 ? ` · ${computedStats.totalPieces} pcs` : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Wishlist Saved</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <Heart className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-2xl">
            {computedStats.wishlistCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {addresses.length} saved {addresses.length === 1 ? "address" : "addresses"}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)] lg:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Engagement</p>
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#FEF8EA] text-[#8E6514]">
              <Activity className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-2xl">
            {computedStats.activeSessionsCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            Active {computedStats.activeSessionsCount === 1 ? "session" : "sessions"} · {computedStats.enquiriesCount} enquiries
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0D1A3D] text-white shadow-xs"
                  : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                  active ? "bg-white/20 text-white" : "bg-[#F1F5F9] text-[#475569]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Activity */}
      {activeTab === "overview" && (
        <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
          {/* All Activity Timeline */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
                  Activity Timeline
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Every recorded action across orders, sessions, applications, messages, and reviews.
                </p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                {filteredActivity.length} events
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-[#EEF2F7] px-6 py-3">
              {ACTIVITY_FILTERS.map((f) => {
                const count =
                  f.id === "all"
                    ? activity.length
                    : activity.filter((a) => a.category === f.id).length;
                if (f.id !== "all" && count === 0) return null;
                const active = activityFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActivityFilter(f.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? "bg-[#0D1A3D] text-white"
                        : "bg-[#F4F6FA] text-[#5B6C84] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {f.label} ({count})
                  </button>
                );
              })}
            </div>

            {filteredActivity.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#64748B]">
                No activity recorded in this category yet.
              </div>
            ) : (
              <ul className="divide-y divide-[#F0F4F9]">
                {filteredActivity.map((item) => {
                  const style = ACTIVITY_STYLES[item.type] || ACTIVITY_STYLES.account_created;
                  const Icon = style.Icon;
                  return (
                    <li
                      key={item.id}
                      className="flex items-start gap-3.5 px-6 py-4 transition-colors hover:bg-[#FAFBFD]"
                    >
                      <span
                        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${style.box}`}
                      >
                        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          {item.href ? (
                            <Link
                              href={item.href}
                              className="text-[13.5px] font-semibold text-[#0D1A3D] hover:underline"
                            >
                              {item.title}
                            </Link>
                          ) : (
                            <p className="text-[13.5px] font-semibold text-[#0D1A3D]">
                              {item.title}
                            </p>
                          )}
                          <span className="shrink-0 text-[11px] font-medium text-[#64748B] tabular-nums">
                            {formatDate(item.timestamp, true)}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Right Column: Account & Security + Sessions + Business Profile + Addresses */}
          <div className="space-y-5">
            {/* Account & Security */}
            <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3.5">
                <ShieldCheck className="size-4 text-[#0D1A3D]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Account & Security
                </h2>
              </div>
              <dl className="divide-y divide-[#F0F4F9] text-xs">
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-[#64748B]">Account status</dt>
                  <dd>
                    <StatusBadge status={customer.isActive === false ? "Inactive" : "Active"} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-[#64748B]">Email verification</dt>
                  <dd className="font-semibold text-[#0D1A3D]">
                    {customer.emailVerified ? (
                      <span className="text-emerald-700">Verified</span>
                    ) : (
                      <span className="text-[#8E6514]">Unverified (emails paused)</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-[#64748B]">Sign-in methods</dt>
                  <dd className="flex flex-wrap justify-end gap-1.5">
                    {customer.hasGoogle && (
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200">
                        Google
                      </span>
                    )}
                    {customer.hasPassword && (
                      <span className="rounded-full bg-[#F4F6FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]">
                        Password
                      </span>
                    )}
                    {!customer.hasGoogle && !customer.hasPassword && (
                      <span className="text-[#94A3B8]">-</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-[#64748B]">Last signed in</dt>
                  <dd className="font-medium text-[#0D1A3D] tabular-nums">
                    {customer.lastLoginAt ? formatDate(customer.lastLoginAt, true) : "Never"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3">
                  <dt className="text-[#64748B]">Member since</dt>
                  <dd className="font-medium text-[#0D1A3D] tabular-nums">
                    {formatDate(customer.createdAt)}
                  </dd>
                </div>
              </dl>
              {liveApi &&
                currentSessionRole === "admin" &&
                !customer.mergedInto &&
                customer.role !== "admin" &&
                String(customer.id || customer._id) !==
                  String(currentSessionUser?.id || currentSessionUser?._id || "") && (
                  <div className="border-t border-[#EDF1F7] bg-[#FAFBFD] px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingStatusChange({
                          nextIsActive: customer.isActive === false,
                        })
                      }
                      className={`inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors ${
                        customer.isActive === false
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white"
                      }`}
                    >
                      {customer.isActive === false ? (
                        <>
                          <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          <span>Reactivate Account</span>
                        </>
                      ) : (
                        <>
                          <ShieldOff className="size-3.5" aria-hidden="true" />
                          <span>Deactivate Account</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
            </section>

            {/* Recent Sessions */}
            <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <MonitorSmartphone className="size-4 text-sky-700" aria-hidden="true" />
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Login Sessions
                  </h2>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#475569] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                  {sessions.filter((s) => s.active).length} active
                </span>
              </div>
              {sessions.length === 0 ? (
                <p className="px-5 py-6 text-xs text-[#64748B]">No recent sessions recorded.</p>
              ) : (
                <ul className="divide-y divide-[#F0F4F9]">
                  {sessions.slice(0, 5).map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0D1A3D]">{s.device}</p>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B] tabular-nums">
                          {s.ip ? `IP ${s.ip} · ` : ""}
                          {formatRelative(s.lastActiveAt || s.startedAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          s.active
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {s.active ? "Active" : "Ended"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Primary Address Snapshot */}
            <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <MapPin className="size-4 text-[#8E6514]" aria-hidden="true" />
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Delivery Addresses
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                  {addresses.length}
                </span>
              </div>
              {addresses.length === 0 ? (
                <p className="px-5 py-6 text-xs text-[#64748B]">No saved addresses yet.</p>
              ) : (
                <ul className="divide-y divide-[#F0F4F9]">
                  {addresses.map((addr, idx) => (
                    <li key={addr._id || idx} className="px-5 py-3.5 text-xs">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-[#0D1A3D]">
                          {addr.label || addr.recipient || "Address"}
                        </p>
                        {addr.isDefault && (
                          <span className="rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[10px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[#475569]">
                        {[addr.street, addr.city, addr.state].filter(Boolean).join(", ")}
                      </p>
                      <p className="mt-0.5 text-[#64748B]">
                        {[addr.recipient, addr.phone].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Orders (Unified Admin Table Grammar) */}
      {activeTab === "orders" && (
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0D1A3D]">Order History</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                All orders linked to this account or email address.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5B6C84] tabular-nums">
              <span>{computedStats.ordersCount} orders</span>
              <span>·</span>
              <span className="font-semibold text-[#0D1A3D]">
                {formatNaira(computedStats.totalSpend || 0)}
              </span>
            </div>
          </div>

          {sortedOrders.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <Package className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
              <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                No orders yet
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Orders placed by this user will show up here with full delivery and payment status.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                  <thead>
                    <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                      <th className="w-[24%] py-3 pl-3.5 pr-1.5 xl:w-auto xl:pl-6 xl:pr-3">
                        <button
                          type="button"
                          onClick={() => toggleOrderSort("ref")}
                          className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                        >
                          <span>Order</span>
                          <SortIcon col="ref" />
                        </button>
                      </th>
                      <th className="hidden px-3 py-3 xl:table-cell">
                        <button
                          type="button"
                          onClick={() => toggleOrderSort("date")}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] hover:text-[#0D1A3D]"
                        >
                          <span>Date</span>
                          <SortIcon col="date" />
                        </button>
                      </th>
                      <th className="hidden px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] xl:table-cell">
                        Delivery
                      </th>
                      <th className="w-[18%] px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:text-[11px] xl:tracking-[0.09em]">
                        Payment
                      </th>
                      <th className="w-[18%] px-1.5 py-3 xl:w-auto xl:px-3">
                        <button
                          type="button"
                          onClick={() => toggleOrderSort("status")}
                          className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                        >
                          <span>Status</span>
                          <SortIcon col="status" />
                        </button>
                      </th>
                      <th className="w-[16%] px-1.5 py-3 text-right xl:w-auto xl:px-3">
                        <button
                          type="button"
                          onClick={() => toggleOrderSort("total")}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                        >
                          <span>Total</span>
                          <SortIcon col="total" />
                        </button>
                      </th>
                      <th className="w-[24%] py-3 pl-1 pr-3 text-right xl:w-auto xl:pl-3 xl:pr-6">
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EEF5]">
                    {sortedOrders.map((o) => {
                      const orderKey = o.orderRef || o.id || o._id;
                      return (
                        <tr
                          key={orderKey}
                          className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                        >
                          <td className="py-3 pl-3.5 pr-1.5 align-middle xl:py-4 xl:pl-6 xl:pr-3">
                            <Link
                              href={`/admin/orders/${encodeURIComponent(orderKey)}`}
                              className="flex min-w-0 items-center gap-3.5"
                            >
                              <div className="hidden xl:block">
                                <OrderThumbStack items={o.items} fixedWidth />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-display text-[12.5px] font-semibold text-[#0D1A3D] group-hover:underline xl:text-[13.5px]">
                                  {orderKey}
                                </p>
                                <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-xs">
                                  {o.items?.length || 0}{" "}
                                  {(o.items?.length || 0) === 1 ? "item" : "items"}
                                  <span className="xl:hidden"> · {formatDate(o.createdAt || o.date)}</span>
                                  <span className="hidden xl:inline"> · {o.totalPieces || 0} pcs</span>
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="hidden whitespace-nowrap px-3 py-3 align-middle text-[13px] text-[#475569] xl:table-cell xl:py-4">
                            {formatDate(o.createdAt || o.date)}
                          </td>
                          <td className="hidden whitespace-nowrap px-3 py-3 align-middle xl:table-cell xl:py-4">
                            <DeliveryCell order={o} />
                          </td>
                          <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3 xl:py-4">
                            <Link
                              href={`/admin/payments/${encodeURIComponent(orderKey)}`}
                              title={`Manage payment for ${orderKey}`}
                              className="inline-flex max-w-full rounded-full transition-opacity hover:opacity-85"
                            >
                              <PaymentPill status={o.paymentStatus} />
                            </Link>
                          </td>
                          <td className="px-1.5 py-3 align-middle xl:px-3 xl:py-4">
                            <FulfillmentCell status={o.status} />
                          </td>
                          <td className="whitespace-nowrap px-1.5 py-3 text-right align-middle font-display text-[13px] font-semibold text-[#0D1A3D] xl:px-3 xl:py-4 xl:text-[14.5px]">
                            {formatNaira(o.total || 0)}
                          </td>
                          <td className="whitespace-nowrap py-3 pl-1 pr-3 text-right align-middle xl:py-4 xl:pl-3 xl:pr-6">
                            <div className="inline-flex items-center justify-end gap-1 xl:gap-1.5">
                              <Link
                                href={`/admin/payments/${encodeURIComponent(orderKey)}`}
                                className="inline-flex h-8 items-center rounded-full border border-[#B7DEC9] bg-[#EFF7F2] px-2.5 text-[11px] font-semibold text-[#235E42] transition-colors hover:bg-[#DCF0E4] xl:px-3 xl:text-xs"
                              >
                                {String(o.paymentStatus || "").toLowerCase() === "paid"
                                  ? "Pay"
                                  : "Mark Paid"}
                              </Link>
                              <Link
                                href={`/admin/orders/${encodeURIComponent(orderKey)}`}
                                className="inline-flex h-8 items-center gap-0.5 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white xl:gap-1 xl:px-3 xl:text-xs"
                              >
                                <span>Order</span>
                                <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-[#EDF1F7] md:hidden">
                {sortedOrders.map((o) => {
                  const orderKey = o.orderRef || o.id || o._id;
                  return (
                    <li key={orderKey} className="space-y-3 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <OrderThumbStack items={o.items} />
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                              {orderKey}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {formatDate(o.createdAt || o.date)}
                            </p>
                          </div>
                        </div>
                        <p className="font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                          {formatNaira(o.total || 0)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/admin/payments/${encodeURIComponent(orderKey)}`}
                          className="inline-flex items-center gap-1.5"
                        >
                          <PaymentPill status={o.paymentStatus} />
                          <span className="text-[11px] font-semibold text-[#235E42]">
                            {String(o.paymentStatus || "").toLowerCase() === "paid"
                              ? "Details →"
                              : "Manage →"}
                          </span>
                        </Link>
                        <Link
                          href={`/admin/orders/${encodeURIComponent(orderKey)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D1A3D]"
                        >
                          <span>View order</span>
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
      )}

      {/* Custom Payments & Deposits under Orders tab */}
      {activeTab === "orders" && customPayments.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Custom Payments & Deposits ({customPayments.length})
              </h2>
              <p className="text-[11.5px] text-[#64748B]">
                Standalone deposits, balance settlements, and credits recorded for this buyer.
              </p>
            </div>
            <Link
              href="/admin/payments"
              className="text-xs font-semibold text-[#0D1A3D] underline underline-offset-4 hover:text-[#8E6514]"
            >
              Manage in Payments
            </Link>
          </div>
          <ul className="divide-y divide-[#EDF1F7]">
            {customPayments.map((cp) => (
              <li
                key={cp.id || cp.paymentRef}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[#0D1A3D]">
                      {cp.paymentRef}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                      {String(cp.type || "custom").replaceAll("_", " ")}
                    </span>
                    {cp.orderRef ? (
                      <Link
                        href={`/admin/orders/${encodeURIComponent(cp.orderRef)}`}
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        Linked: {cp.orderRef}
                      </Link>
                    ) : (
                      <span className="font-semibold text-amber-700">Unattached deposit</span>
                    )}
                  </div>
                  <p className="text-[#475569]">
                    {cp.title} · {cp.paymentMethod} · {formatDate(cp.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <PaymentPill status={cp.status} />
                  <span className="font-display text-sm font-bold text-[#0D1A3D] tabular-nums">
                    {formatNaira(cp.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* TAB 3: Distributor Applications */}
      {activeTab === "applications" && (
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
              Distributor Applications
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Applications submitted using {customer.email}.
            </p>
          </div>
          {applications.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
              <p className="mt-3 text-sm font-semibold text-[#0D1A3D]">No distributor applications</p>
              <p className="mt-1 text-xs text-[#64748B]">
                This user has not submitted a distributorship application.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF1F7]">
              {applications.map((app) => (
                <div key={app.id || app._id} className="space-y-3 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold text-[#0D1A3D]">
                          {app.businessName}
                        </h3>
                        <StatusBadge status={app.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {[app.city, app.state].filter(Boolean).join(", ")} · Submitted{" "}
                        {formatDate(app.createdAt)}
                      </p>
                    </div>
                    <Button asChild variant="outlineWhite" size="sm" shape="pill">
                      <Link href={`/admin/wholesale/${encodeURIComponent(app.id || app._id)}`}>
                        Open application
                      </Link>
                    </Button>
                  </div>
                  <div className="grid gap-3 rounded-xl border border-[#EEF2F7] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-3">
                    <div>
                      <p className="text-[#64748B]">Sales channel</p>
                      <p className="mt-0.5 font-semibold text-[#0D1A3D]">{app.channel || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Monthly budget</p>
                      <p className="mt-0.5 font-semibold text-[#0D1A3D]">{app.monthlyBudget || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Assigned tier</p>
                      <p className="mt-0.5 font-semibold text-[#0D1A3D]">
                        {app.assignedTier === "premium_wholesale"
                          ? "Premium Distributor"
                          : "Distributor"}
                      </p>
                    </div>
                  </div>
                  {app.categories?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {app.categories.map((cat) => (
                        <span
                          key={cat}
                          className="rounded-full bg-[#EEF2FA] px-2.5 py-0.5 text-[11px] font-medium text-[#0D1A3D]"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                  {(app.notes || app.reviewerNote) && (
                    <div className="space-y-1.5 text-xs text-[#475569]">
                      {app.notes && (
                        <p>
                          <strong className="text-[#0D1A3D]">Applicant note:</strong> {app.notes}
                        </p>
                      )}
                      {app.reviewerNote && (
                        <p>
                          <strong className="text-[#8E6514]">Reviewer note:</strong>{" "}
                          {app.reviewerNote}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Messages & Reviews */}
      {activeTab === "messages" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="size-4 text-indigo-700" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Enquiries ({enquiries.length})
                </h2>
              </div>
              <Link href="/admin/enquiries" className="text-xs font-semibold text-[#0D1A3D] hover:underline">
                Manage
              </Link>
            </div>
            {enquiries.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-[#64748B]">
                No contact enquiries from this user.
              </p>
            ) : (
              <ul className="divide-y divide-[#EDF1F7]">
                {enquiries.map((enq) => (
                  <li key={enq.id || enq._id} className="space-y-2 p-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#0D1A3D]">{enq.topic || "General Enquiry"}</span>
                      <StatusBadge status={enq.status} />
                    </div>
                    <p className="leading-relaxed text-[#475569]">{enq.message}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      {formatDate(enq.createdAt, true)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div className="flex items-center gap-2">
                <Star className="size-4 text-[#8E6514]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Reviews ({reviews.length})
                </h2>
              </div>
              <Link href="/admin/reviews" className="text-xs font-semibold text-[#0D1A3D] hover:underline">
                Moderate
              </Link>
            </div>
            {reviews.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-[#64748B]">
                No reviews matching this customer name.
              </p>
            ) : (
              <ul className="divide-y divide-[#EDF1F7]">
                {reviews.map((rev) => (
                  <li key={rev.id || rev._id} className="space-y-2 p-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`size-3.5 ${i < rev.rating ? "fill-amber-400 text-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                        <span className="ml-1.5 font-semibold text-[#0D1A3D]">
                          {rev.productName || "Product"}
                        </span>
                      </div>
                      <StatusBadge status={rev.status} />
                    </div>
                    {rev.title && <p className="font-semibold text-[#0D1A3D]">{rev.title}</p>}
                    <p className="leading-relaxed text-[#475569]">{rev.comment}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      Matched by name · {formatDate(rev.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: Wishlist & Business Profile */}
      {activeTab === "profile" && (
        <div className="space-y-5">
          {/* Business Profile Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div className="flex items-center gap-2">
                <Award className="size-4 text-[#8E6514]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
                  Distributor Business Profile
                </h2>
              </div>
              {isDistributor && (
                <Link
                  href="/distributors"
                  target="_blank"
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  View public directory
                </Link>
              )}
            </div>

            {!hasBusinessProfile && !customer.businessName ? (
              <p className="px-6 py-8 text-xs text-[#64748B]">
                No business profile details added by this user yet.
              </p>
            ) : (
              <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
                {bp.logoUrl && (
                  <img
                    src={getCloudinaryUrl(bp.logoUrl, "thumb")}
                    alt={customer.businessName || customer.name}
                    className="size-20 shrink-0 rounded-2xl border border-[#E5EBF3] bg-[#F7F9FC] object-cover"
                  />
                )}
                <dl className="grid flex-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-[#64748B]">Business name</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">
                      {customer.businessName || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">State & City</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">
                      {[bp.businessCity, bp.businessState].filter(Boolean).join(", ") || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business address</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">
                      {bp.businessAddress || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Business phone</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">
                      {bp.businessPhone || customer.phone || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">WhatsApp</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">{bp.whatsapp || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Instagram</dt>
                    <dd className="mt-1 font-semibold text-[#0D1A3D]">
                      {bp.instagramHandle ? (
                        <a
                          href={ig?.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-700 hover:underline"
                        >
                          {ig?.handle}
                        </a>
                      ) : (
                        "-"
                      )}
                    </dd>
                  </div>
                  {bp.bio && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <dt className="text-[#64748B]">Bio</dt>
                      <dd className="mt-1 leading-relaxed text-[#334155]">{bp.bio}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </section>

          {/* Saved Wishlist Grid */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div className="flex items-center gap-2">
                <Heart className="size-4 text-rose-500" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
                  Saved Wishlist ({wishlistProducts.length})
                </h2>
              </div>
            </div>
            {wishlistProducts.length === 0 ? (
              <p className="px-6 py-10 text-center text-xs text-[#64748B]">
                No wishlisted products found for this user.
              </p>
            ) : (
              <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                {wishlistProducts.map((p) => (
                  <Link
                    key={p.id || p._id}
                    href={`/products/${p.slug}`}
                    target="_blank"
                    className="group flex items-center gap-3.5 rounded-xl border border-[#E5EBF3] bg-white p-3 transition-colors hover:border-[#0D1A3D]/30 hover:bg-[#F8FAFC]"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-[#F4F6FA]">
                      {p.images?.[0] ? (
                        <Image
                          src={getCloudinaryUrl(p.images[0], "thumb")}
                          alt={p.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <Package className="m-auto size-5 text-[#94A3B8]" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#0D1A3D] group-hover:underline">
                        {p.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                        {p.categoryName || p.sku}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-semibold text-[#0D1A3D] tabular-nums">
                          {formatNaira(isDistributor ? p.wholesalePrice : p.retailPrice)}
                        </span>
                        <StatusBadge status={resolveStockStatus(p)} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmRoleChangeModal
        open={Boolean(pendingNextRole)}
        customer={customer}
        nextRole={pendingNextRole}
        submitting={updatingRole}
        onCancel={() => setPendingNextRole(null)}
        onConfirm={confirmRoleChange}
      />

      <ConfirmUserStatusModal
        open={Boolean(pendingStatusChange)}
        customer={customer}
        nextIsActive={pendingStatusChange?.nextIsActive}
        submitting={updatingStatus}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={confirmStatusChange}
      />

      <ImpersonateUserModal
        open={impersonateOpen}
        onOpenChange={setImpersonateOpen}
        customer={customer}
      />

      <CustomerMergeModal
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        initialTab="merge"
        initialSource={
          !customer.emailVerified || customer.isActive === false ? customer : null
        }
        initialTarget={
          customer.emailVerified && customer.isActive !== false ? customer : null
        }
        onCompleted={() => void loadDetail()}
      />
    </div>
  );
}
