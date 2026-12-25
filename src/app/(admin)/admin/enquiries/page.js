"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "New", label: "New", activeClass: "bg-amber-600 text-white" },
  { id: "Replied", label: "Replied", activeClass: "bg-sky-700 text-white" },
  { id: "Closed", label: "Closed", activeClass: "bg-slate-700 text-white" },
];

const STATUS_BAR = {
  New: "bg-amber-500",
  Replied: "bg-sky-500",
  Closed: "bg-slate-300",
};

const TOPIC_STYLE = {
  "Bulk Order Quote": "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]",
  "International Delivery": "bg-violet-50 text-violet-700 ring-violet-200",
  "Distributorship": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Lagos Park Dispatch": "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]",
  "Product Sizing": "bg-sky-50 text-sky-700 ring-sky-200",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "E";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeWhatsAppUrl(phone, name, topic) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  let normalized = digits;
  if (normalized.startsWith("0") && normalized.length === 11) {
    normalized = `234${normalized.slice(1)}`;
  } else if (normalized.length === 10 && /^[789]/.test(normalized)) {
    normalized = `234${normalized}`;
  }
  const msg = encodeURIComponent(
    `Hello ${name || "there"}, this is Humaiddan Stores replying to your enquiry about "${topic || "our wholesale catalog"}".`
  );
  return `https://wa.me/${normalized}?text=${msg}`;
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminEnquiriesPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getEnquiries(token);
        if (active) setEnquiries(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load enquiries.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleStatus(item, status) {
    const id = item._id || item.id;
    setBusyId(id);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateEnquiry(id, { status }, token);
      setEnquiries((prev) =>
        prev.map((e) => ((e._id || e.id) === id ? { ...e, status } : e))
      );
      toast.success(`Enquiry marked as ${status}`);
    } catch (err) {
      toast.error(err.message || "Could not update enquiry.");
    } finally {
      setBusyId("");
    }
  }

  const topics = useMemo(() => {
    const set = new Set();
    for (const e of enquiries) {
      if (e.topic) set.add(e.topic);
    }
    return Array.from(set).sort();
  }, [enquiries]);

  const metrics = useMemo(() => {
    const total = enquiries.length;
    const newCount = enquiries.filter((e) => e.status === "New").length;
    const repliedCount = enquiries.filter((e) => e.status === "Replied").length;
    const closedCount = enquiries.filter((e) => e.status === "Closed").length;
    return { total, newCount, repliedCount, closedCount };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (topicFilter !== "all" && (item.topic || "General Enquiry") !== topicFilter) return false;
      if (q) {
        const hay = [item.name, item.email, item.phone, item.topic, item.message]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, topicFilter, query]);

  const hasFilters = statusFilter !== "all" || topicFilter !== "all" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AdminPageHeader
          title="Enquiries"
          description="Respond to storefront questions, bulk quotes, park dispatch, and international supply requests."
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, topic, message…"
            className="h-10 w-full rounded-full border border-[#E3EAF4] bg-white pl-10 pr-9 text-xs text-[#0D1A3D] placeholder:text-slate-400 shadow-2xs focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#0D1A3D]"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#0D1A3D]" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Total Enquiries</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <MessageSquareText className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">All received messages</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">New / Open</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.newCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Awaiting reply</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-sky-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Replied</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.repliedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Follow-up sent</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-slate-400" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Closed</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <XCircle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.closedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Resolved threads</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? enquiries.length
                : enquiries.filter((e) => e.status === tab.id).length;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? tab.activeClass
                    : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-[#F4F7FC] text-[#4A607A]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {topics.length > 0 && (
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by topic"
              className="h-9 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none"
            >
              <option value="all">All topics</option>
              {topics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setTopicFilter("all");
                setQuery("");
              }}
              className="cursor-pointer text-xs font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Enquiries Feed */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E3EAF4] bg-white px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
            <MessageSquareText className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
            {enquiries.length === 0 ? "No enquiries yet" : "No matching enquiries"}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Messages submitted from the Contact page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const id = item._id || item.id;
            const topic = item.topic || "General Enquiry";
            const topicCls =
              TOPIC_STYLE[topic] || "bg-[#F4F6FA] text-[#475569] ring-[#DCE3EE]";
            const barClass = STATUS_BAR[item.status] || STATUS_BAR.New;
            const waUrl = normalizeWhatsAppUrl(item.phone, item.name, topic);
            const isBusy = busyId === id;

            return (
              <article
                key={id}
                className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all hover:border-[#CFD8E6] hover:shadow-[0_10px_28px_-18px_rgba(13,26,61,0.16)]"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-4 left-0 w-[3px] rounded-r-full ${barClass}`}
                />
                <div className="flex flex-col justify-between gap-5 p-6 pl-7 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-xs font-bold text-[#EAD08B]">
                        {getInitials(item.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
                            {item.name}
                          </h2>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${topicCls}`}
                          >
                            {topic}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {[item.email, item.phone, formatDateTime(item.createdAt)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#EEF2F7] bg-[#F8FAFC] px-4 py-3.5 text-sm leading-relaxed text-[#334155] whitespace-pre-line">
                      {item.message}
                    </div>

                    {/* Quick Reply Links */}
                    <div className="flex flex-wrap items-center gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700"
                        >
                          <MessageCircle className="size-3.5" aria-hidden="true" />
                          <span>Reply on WhatsApp</span>
                        </a>
                      )}
                      {item.email && (
                        <a
                          href={`mailto:${item.email}?subject=${encodeURIComponent(
                            `Re: ${topic} - Humaiddan Stores`
                          )}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC]"
                        >
                          <Mail className="size-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>Email reply</span>
                        </a>
                      )}
                      {item.phone && (
                        <a
                          href={`tel:${String(item.phone).replace(/[^\d+]/g, "")}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC]"
                        >
                          <Phone className="size-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Status Controls */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:min-w-[140px] lg:flex-col lg:items-stretch">
                    {item.status !== "Replied" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatus(item, "Replied")}
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        <span>{isBusy ? "Saving..." : "Mark Replied"}</span>
                      </button>
                    )}
                    {item.status !== "Closed" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatus(item, "Closed")}
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC] disabled:opacity-50"
                      >
                        <XCircle className="size-3.5 text-[#64748B]" aria-hidden="true" />
                        <span>Close</span>
                      </button>
                    )}
                    {item.status !== "New" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatus(item, "New")}
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F7F9FC] disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>Reopen</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
