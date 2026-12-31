"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Package,
  PencilLine,
  Phone,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Undo2,
  UserPlus,
  Users,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { formatShortDate, normalizeWhatsAppDigits } from "@/lib/format";
import { getUnitMeta } from "@/services";
import { AddToWaitlistModal } from "@/components/admin/AddToWaitlistModal";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

const AVATAR_TONES = [
  "bg-[#EEF2FA] text-[#0D1A3D] ring-[#D5DFEE]",
  "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "bg-sky-50 text-sky-800 ring-sky-200",
  "bg-amber-50 text-amber-800 ring-amber-200",
  "bg-indigo-50 text-indigo-800 ring-indigo-200",
  "bg-rose-50 text-rose-800 ring-rose-200",
];

const CHANNEL_LABELS = {
  whatsapp: "WhatsApp",
  email: "Email",
  phone: "Call",
  both: "Multiple channels",
};

const DEFAULT_TEMPLATE =
  "Hi {name}, good news! {product} is now available at Humaiddan Stores. View & order here: {link}";

function getInitials(label = "") {
  const cleaned = String(label || "").trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    const letters = parts[0].replace(/[^a-zA-Z]/g, "");
    if (letters.length >= 2) return letters.slice(0, 2).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getTone(seed = "") {
  const s = String(seed || "");
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function buildPersonalizedMessage(template, alert, product) {
  const productName = product?.name || "The item you requested";
  const url = product?.slug
    ? `https://www.humaiddanstore.com/products/${encodeURIComponent(product.slug)}`
    : "https://www.humaiddanstore.com/shop";
  const rawName = String(alert?.name || "").trim();
  const safeTemplate = String(template || DEFAULT_TEMPLATE);
  return safeTemplate
    .replaceAll("{name}", rawName || "there")
    .replaceAll("Hi there,", "Hi,")
    .replaceAll("{product}", productName)
    .replaceAll("{link}", url);
}

function buildWhatsAppHref(phone, message) {
  const digits = normalizeWhatsAppDigits(phone || "");
  if (!digits) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export default function AdminWaitlistDetailPage({ params }) {
  const resolvedParams = use(params);
  const productId = decodeURIComponent(resolvedParams?.productId || "");

  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [loading, setLoading] = useState(liveApi);
  const [error, setError] = useState("");
  const [product, setProduct] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    waiting: 0,
    notified: 0,
    emailSent: 0,
    emailPending: 0,
  });

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [templateOpen, setTemplateOpen] = useState(false);
  const [messageTemplate, setMessageTemplate] = useState(DEFAULT_TEMPLATE);

  const [busyId, setBusyId] = useState("");
  const [emailingId, setEmailingId] = useState("");
  const [sendingAllEmails, setSendingAllEmails] = useState(false);
  const [confirmSendAll, setConfirmSendAll] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [lastChannelById, setLastChannelById] = useState({});

  const loadAlerts = useCallback(async () => {
    if (!liveApi || !productId) {
      setLoading(false);
      return;
    }
    setError("");
    try {
      const token = await getValidAccessToken();
      if (!token) {
        setError("Your session expired. Sign in again.");
        return;
      }
      const res = await adminApi.getProductAlerts(productId, token);
      const data = res?.data || res;
      setProduct(data?.product || null);
      setAlerts(Array.isArray(data?.alerts) ? data.alerts : []);
      setCounts(
        data?.counts || {
          total: 0,
          waiting: 0,
          notified: 0,
          emailSent: 0,
          emailPending: 0,
        }
      );
    } catch (err) {
      setError(err?.message || "Could not load waitlist for this product.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, productId, getValidAccessToken]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  function rememberChannel(alertId, channel) {
    setLastChannelById((prev) => ({ ...prev, [alertId]: channel }));
  }

  async function handleCopyMessage(alert) {
    const msg = buildPersonalizedMessage(messageTemplate, alert, product);
    try {
      await navigator.clipboard.writeText(msg);
      rememberChannel(alert.id, "whatsapp");
      toast.success("Message copied to clipboard");
    } catch {
      toast.error("Could not copy automatically.");
    }
  }

  async function handleSendSingleEmail(alert) {
    if (!alert?.email || emailingId || alert.emailNotified) return;
    setEmailingId(alert.id);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.sendSingleProductAlertEmail(productId, alert.id, token);
      toast.success(res?.message || `Email sent to ${alert.email}`);
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not send email.");
    } finally {
      setEmailingId("");
    }
  }

  async function handleSendAllEmails() {
    if (sendingAllEmails || counts.emailPending === 0) return;
    setSendingAllEmails(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.sendProductAlertEmails(productId, token);
      toast.success(res?.message || "Email alerts processed.");
      setConfirmSendAll(false);
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not send email alerts.");
    } finally {
      setSendingAllEmails(false);
    }
  }

  async function handleToggleNotified(alert) {
    if (busyId) return;
    setBusyId(alert.id);
    const nextNotified = !alert.notified;
    const chosenChannel =
      lastChannelById[alert.id] ||
      (alert.emailNotified ? "email" : "whatsapp");
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProductAlert(
        productId,
        alert.id,
        {
          notified: nextNotified,
          channel: nextNotified ? chosenChannel : undefined,
        },
        token
      );
      toast.success(
        nextNotified ? "Marked as notified" : "Moved back to waiting"
      );
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not update status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(alert) {
    if (busyId) return;
    setBusyId(alert.id);
    try {
      const token = await getValidAccessToken();
      await adminApi.deleteProductAlert(productId, alert.id, token);
      setConfirmDeleteId("");
      toast.success("Removed from waitlist");
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not remove shopper.");
    } finally {
      setBusyId("");
    }
  }

  async function handleCopyPhones() {
    const waitingPhones = Array.from(
      new Set(
        alerts
          .filter((a) => !a.notified && a.phone)
          .map((a) => String(a.phone).trim())
      )
    );
    const target =
      waitingPhones.length > 0
        ? waitingPhones
        : Array.from(
            new Set(alerts.map((a) => String(a.phone).trim()).filter(Boolean))
          );
    if (target.length === 0) {
      toast.info("No phone numbers to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(target.join(", "));
      toast.success(
        `Copied ${target.length} phone ${target.length === 1 ? "number" : "numbers"}`
      );
    } catch {
      toast.error("Could not copy automatically.");
    }
  }

  function handleExportCsv() {
    if (alerts.length === 0) {
      toast.info("Nothing to export.");
      return;
    }
    const header = [
      "Name",
      "Phone",
      "Email",
      "Status",
      "Email Sent",
      "Channel",
      "Date Joined",
      "Notified At",
    ];
    const rows = alerts.map((a) => [
      a.name || "",
      a.phone || "",
      a.email || "",
      a.notified ? "Notified" : "Waiting",
      a.emailNotified ? "Yes" : "No",
      CHANNEL_LABELS[a.channel] || a.channel || "",
      a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : "",
      a.notifiedAt ? new Date(a.notifiedAt).toISOString().slice(0, 10) : "",
    ]);
    const csv = [header, ...rows]
      .map((line) =>
        line
          .map((cell) => {
            const s = String(cell ?? "");
            const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
            return `"${safe.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `waitlist-${product?.slug || productId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return alerts.filter((a) => {
      if (tab === "waiting" && a.notified) return false;
      if (tab === "notified" && !a.notified) return false;
      if (!q) return true;
      return [a.name, a.phone, a.email, CHANNEL_LABELS[a.channel] || a.channel]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [alerts, tab, query]);

  const unitMeta = product ? getUnitMeta(product) : { pluralLower: "units", labelLower: "unit" };
  const stockCount = product?.totalStock ?? null;
  const stockLabel =
    stockCount !== null && stockCount !== undefined
      ? `${stockCount} ${stockCount === 1 ? unitMeta.labelLower : unitMeta.pluralLower} on hand`
      : null;

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Utility Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/waitlist"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Waitlist</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              void loadAlerts();
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          {product && (
            <>
              {product.sku && (
                <Link
                  href={`/admin/inventory?search=${encodeURIComponent(product.sku)}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                >
                  <Warehouse className="size-3.5" />
                  <span className="hidden sm:inline">Inventory</span>
                </Link>
              )}
              <Link
                href={`/admin/products/${encodeURIComponent(product.slug || product.id)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
              >
                <ExternalLink className="size-3.5" />
                <span className="hidden sm:inline">Edit product</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Product Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-gradient-to-r from-[#F6F9FE] via-white to-[#F4FBF7] shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-2xs sm:size-18">
              {product?.image ? (
                <Image
                  src={getCloudinaryUrl(product.image, "thumb")}
                  alt={product.name || "Product"}
                  fill
                  sizes="72px"
                  className="object-cover object-[50%_18%]"
                />
              ) : (
                <Package className="size-6 text-[#94A3B8]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-lg font-semibold text-[#0D1A3D] sm:text-xl">
                  {loading && !product ? "Loading product…" : product?.name || "Product Waitlist"}
                </h1>
                {product?.readyToNotify ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <span className="size-1.5 rounded-full bg-emerald-600" />
                    Available · Notify now
                  </span>
                ) : product?.isAvailable ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    {product.stockStatus}
                  </span>
                ) : product ? (
                  <span className="inline-flex items-center rounded-full bg-[#F1F5FA] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                    {product.stockStatus}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                {product?.sku && (
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#475569] ring-1 ring-inset ring-[#DCE3EE]">
                    {product.sku}
                  </span>
                )}
                {product?.categoryName && <span>{product.categoryName}</span>}
                {stockLabel && (
                  <span className="font-semibold text-[#0D1A3D] tabular-nums">
                    · {stockLabel}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Bulk Action Plan Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-700"
            >
              <UserPlus className="size-3.5" />
              <span>Add customer</span>
            </button>
            <button
              type="button"
              disabled={alerts.length === 0}
              onClick={() => void handleCopyPhones()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] disabled:opacity-45"
            >
              <Copy className="size-3.5" />
              <span>Copy numbers</span>
            </button>
            <button
              type="button"
              disabled={alerts.length === 0}
              onClick={handleExportCsv}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] disabled:opacity-45"
            >
              <Download className="size-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              disabled={counts.emailPending === 0 || sendingAllEmails}
              onClick={() => setConfirmSendAll(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="size-3.5" />
              <span>
                Email all{counts.emailPending > 0 ? ` (${counts.emailPending})` : ""}
              </span>
            </button>
          </div>
        </div>

        {/* Confirm Bulk Email Strip */}
        {confirmSendAll && (
          <div className="flex flex-col gap-3 border-t border-amber-200 bg-amber-50/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-amber-950">
              Send a <strong className="font-semibold">&ldquo;Now Available&rdquo;</strong> email to{" "}
              <strong className="font-semibold">{counts.emailPending}</strong> waiting{" "}
              {counts.emailPending === 1 ? "customer" : "customers"} who haven&rsquo;t been emailed yet?
              Anyone already emailed is skipped automatically.
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={sendingAllEmails}
                onClick={() => setConfirmSendAll(false)}
                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingAllEmails}
                onClick={() => void handleSendAllEmails()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-55"
              >
                {sendingAllEmails && <Loader2 className="size-3 animate-spin" />}
                <span>Yes, send now</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4 Compact Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Waiting",
            value: counts.waiting,
            hint: "Need notification",
            icon: Bell,
            tone: "bg-amber-50 text-amber-700 ring-amber-200/80",
          },
          {
            label: "Emails Ready",
            value: counts.emailPending,
            hint: "Unsent waiting emails",
            icon: Mail,
            tone: "bg-sky-50 text-sky-700 ring-sky-200/80",
          },
          {
            label: "Emails Sent",
            value: counts.emailSent,
            hint: "Delivered via email",
            icon: Send,
            tone: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
          },
          {
            label: "Notified",
            value: counts.notified,
            hint: `Of ${counts.total} total requests`,
            icon: CheckCircle2,
            tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#E3EAF4] bg-white p-3.5 shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5B6C84]">
                  {stat.label}
                </p>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${stat.tone}`}
                >
                  <Icon className="size-4" strokeWidth={1.8} />
                </span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-[#0D1A3D] tabular-nums">
                {loading && !product ? "—" : stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">{stat.hint}</p>
            </div>
          );
        })}
      </div>

      {/* Filters, Search & Customizable Message Template */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-3.5 shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F1F5FA] p-1">
            {[
              { id: "all", label: "All", count: counts.total },
              { id: "waiting", label: "Waiting", count: counts.waiting },
              { id: "notified", label: "Notified", count: counts.notified },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="rounded-full bg-[#EEF2F7] px-1.5 py-0.5 text-[10px] font-bold text-[#475569] tabular-nums">
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 items-center gap-2 sm:max-w-sm">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, phone, or email…"
                className="h-9 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
              />
            </div>
            <button
              type="button"
              onClick={() => setTemplateOpen((v) => !v)}
              className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                templateOpen
                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                  : "border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
              }`}
            >
              <PencilLine className="size-3.5" />
              <span className="hidden sm:inline">Text message</span>
            </button>
          </div>
        </div>

        {templateOpen && (
          <div className="space-y-2 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0D1A3D]">
                Message used for WhatsApp &amp; Copy text
              </p>
              <button
                type="button"
                onClick={() => setMessageTemplate(DEFAULT_TEMPLATE)}
                className="cursor-pointer text-[11px] font-semibold text-[#526379] underline underline-offset-2 hover:text-[#0D1A3D]"
              >
                Reset default
              </button>
            </div>
            <textarea
              rows={2}
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              className="w-full resize-none rounded-xl border border-[#DCE3EE] bg-white px-3 py-2 text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
            />
            <p className="text-[11px] text-[#64748B]">
              Placeholders:{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[10.5px] ring-1 ring-inset ring-[#DCE3EE]">
                {"{name}"}
              </code>{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[10.5px] ring-1 ring-inset ring-[#DCE3EE]">
                {"{product}"}
              </code>{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[10.5px] ring-1 ring-inset ring-[#DCE3EE]">
                {"{link}"}
              </code>
            </p>
          </div>
        )}
      </div>

      {/* Customer Cards Grid */}
      {loading && alerts.length === 0 ? (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E3EAF4] bg-white px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F4F7FC] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
            <Users className="size-5" strokeWidth={1.7} />
          </span>
          <h2 className="mt-3 font-display text-base font-semibold text-[#0D1A3D]">
            {alerts.length === 0 ? "No shoppers waiting yet" : "No matching shoppers"}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#64748B]">
            {alerts.length === 0
              ? "When customers tap Notify me on this product, their contact cards will appear here."
              : "Try switching tabs or clearing your search."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {filtered.map((alert) => {
            const displayName = alert.name || "Shopper";
            const msg = buildPersonalizedMessage(messageTemplate, alert, product);
            const waUrl = buildWhatsAppHref(alert.phone, msg);
            const telHref = alert.phone
              ? `tel:${String(alert.phone).replace(/[^\d+]/g, "")}`
              : "";
            const isBusy = busyId === alert.id;
            const isEmailing = emailingId === alert.id;
            const confirmingDelete = confirmDeleteId === alert.id;
            const channelText = CHANNEL_LABELS[alert.channel] || "";

            return (
              <article
                key={alert.id}
                className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-colors ${
                  alert.notified
                    ? "border-emerald-200/80 bg-[#FAFDFB]"
                    : "border-[#E3EAF4] hover:border-[#C7D4E6]"
                }`}
              >
                {/* Left accent strip */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${
                    alert.notified ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />

                <div className="space-y-3.5 p-4 pl-5">
                  {/* Top Row: Avatar + Identity + Status Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold ring-1 ring-inset ${getTone(
                          alert.name || alert.phone || alert.email
                        )}`}
                      >
                        {getInitials(alert.name || alert.email || alert.phone)}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[14.5px] font-semibold text-[#0D1A3D]">
                          {displayName}
                        </h2>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          Joined {formatShortDate(alert.createdAt)}
                          {alert.notified && alert.notifiedAt
                            ? ` · Notified ${formatShortDate(alert.notifiedAt)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {alert.notified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="size-3" />
                          <span>Notified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                          <Bell className="size-3" />
                          <span>Waiting</span>
                        </span>
                      )}
                      {channelText && alert.notified && (
                        <span className="text-[10px] font-medium text-[#64748B]">
                          via {channelText}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contact Details Box */}
                  <div className="space-y-1.5 rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] px-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-[#0D1A3D]">
                      <Phone className="size-3.5 shrink-0 text-[#64748B]" />
                      <span className="font-semibold tabular-nums">
                        {alert.phone || "No phone number"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#475569]">
                      <span className="flex min-w-0 items-center gap-2">
                        <Mail className="size-3.5 shrink-0 text-[#64748B]" />
                        <span className="truncate">
                          {alert.email || "No email provided"}
                        </span>
                      </span>
                      {alert.emailNotified && (
                        <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-inset ring-sky-200">
                          Email sent
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Plan Row: WhatsApp · Copy · Email · Call */}
                  <div className="flex flex-wrap items-center gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => rememberChannel(alert.id, "whatsapp")}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-800 transition-colors hover:border-emerald-400 hover:bg-emerald-100"
                      >
                        <WhatsAppIcon className="size-3.5 text-emerald-600" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopyMessage(alert)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#334155] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                    >
                      <Copy className="size-3" />
                      <span>Copy text</span>
                    </button>
                    {alert.email && (
                      <button
                        type="button"
                        disabled={Boolean(alert.emailNotified) || isEmailing}
                        onClick={() => void handleSendSingleEmail(alert)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 text-[11px] font-semibold text-sky-800 transition-colors hover:border-sky-400 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        {isEmailing ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Mail className="size-3" />
                        )}
                        <span>{alert.emailNotified ? "Emailed" : "Send email"}</span>
                      </button>
                    )}
                    {telHref && (
                      <a
                        href={telHref}
                        onClick={() => rememberChannel(alert.id, "phone")}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                      >
                        <Phone className="size-3" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Card Footer: Mark as Notified / Undo + Remove */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF1F7] bg-[#FAFBFD] px-4 py-2.5 pl-5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleNotified(alert)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      alert.notified
                        ? "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : alert.notified ? (
                      <Undo2 className="size-3.5" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    <span>{alert.notified ? "Move back to waiting" : "Mark as notified"}</span>
                  </button>

                  {confirmingDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(alert)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-full bg-rose-600 px-3 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        Confirm remove
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId("")}
                        className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#526379]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(alert.id)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[#64748B] transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AddToWaitlistModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        fixedProduct={
          product
            ? {
                id: product.id || productId,
                name: product.name,
                sku: product.sku,
                image: product.image,
                stockStatus: product.stockStatus,
              }
            : { id: productId, name: "Product Waitlist" }
        }
        onAdded={() => {
          void loadAlerts();
        }}
      />
    </div>
  );
}
