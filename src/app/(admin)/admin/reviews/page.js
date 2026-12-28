"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  ExternalLink,
  EyeOff,
  MessageSquareQuote,
  RotateCcw,
  Search,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiHintSkeleton, KpiValueSkeleton, StatusBadge } from "@/components/admin/AdminWidgets";

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Pending", label: "Pending", activeClass: "bg-amber-600 text-white" },
  { id: "Published", label: "Published", activeClass: "bg-emerald-700 text-white" },
  { id: "Hidden", label: "Hidden", activeClass: "bg-slate-700 text-white" },
];

const STATUS_BAR = {
  Pending: "bg-amber-500",
  Published: "bg-emerald-500",
  Hidden: "bg-slate-300",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDate(value) {
  if (!value) return "-";
  const raw = String(value).length === 10 ? `${value}T00:00:00` : value;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminReviewsPage() {
  const { reviews: mockReviews, updateReviewStatus } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [reviews, setReviews] = useState(liveApi ? [] : mockReviews);
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getReviews(token);
        if (active) setReviews(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load reviews.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleModerate(review, patch, successMsg) {
    const targetId = review.id || review._id;
    setBusyId(targetId);
    try {
      if (!liveApi) {
        if (patch.status) updateReviewStatus(targetId, patch.status);
        setReviews((prev) =>
          prev.map((r) => ((r.id || r._id) === targetId ? { ...r, ...patch } : r))
        );
        toast.success(successMsg);
        return;
      }

      const token = await getValidAccessToken();
      const res = await adminApi.moderateReview(targetId, patch, token);
      const updated = res?.data || patch;
      setReviews((prev) =>
        prev.map((r) => ((r.id || r._id) === targetId ? { ...r, ...updated } : r))
      );
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.message || "Could not update review.");
    } finally {
      setBusyId("");
    }
  }

  const metrics = useMemo(() => {
    const total = reviews.length;
    const published = reviews.filter((r) => r.status === "Published").length;
    const pending = reviews.filter((r) => r.status === "Pending").length;
    const hidden = reviews.filter((r) => r.status === "Hidden").length;
    const verified = reviews.filter((r) => r.verified).length;
    const avg =
      total > 0
        ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total
        : 0;
    return { total, published, pending, hidden, verified, avg };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (ratingFilter !== "all" && Math.round(Number(r.rating)) !== Number(ratingFilter)) {
        return false;
      }
      if (q) {
        const hay = [
          r.productName,
          r.customerName,
          r.userEmail,
          r.location,
          r.title,
          r.comment,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reviews, statusFilter, ratingFilter, query]);

  const hasFilters = statusFilter !== "all" || ratingFilter !== "all" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AdminPageHeader
          title="Reviews & Moderation"
          description="Approve verified customer reviews to publish them live on product pages, home, and about."
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search product, author, comment…"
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
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Reviews</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <MessageSquareQuote className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {loading ? <KpiHintSkeleton /> : `${metrics.verified} verified buyers`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Published Live</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.published}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Visible on storefront</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Pending Approval</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.pending}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Waiting to publish</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Average Rating</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Star className="size-4 fill-accent-400 text-accent-600" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {loading ? (
              <KpiValueSkeleton />
            ) : (
              <>
                {metrics.total > 0 ? metrics.avg.toFixed(1) : "-"}
                <span className="ml-1 font-sans text-xs font-medium text-[#64748B]">/ 5.0</span>
              </>
            )}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Across all submitted reviews</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? reviews.length
                : reviews.filter((r) => r.status === tab.id).length;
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
          <div className="inline-flex items-center rounded-full border border-[#E3EAF4] bg-[#F8FAFC] p-0.5">
            {["all", "5", "4", "3", "2", "1"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setRatingFilter(st)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  ratingFilter === st
                    ? "bg-[#0D1A3D] text-white"
                    : "text-[#5B6C84] hover:text-[#0D1A3D]"
                }`}
              >
                {st === "all" ? "All stars" : `${st}★`}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setRatingFilter("all");
                setQuery("");
              }}
              className="cursor-pointer text-xs font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E3EAF4] bg-white px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
            <MessageSquareQuote className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
            No reviews match your filters
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            New reviews submitted by verified members will appear here under Pending.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => {
            const rid = r.id || r._id;
            const isBusy = busyId === rid;
            const barClass = STATUS_BAR[r.status] || STATUS_BAR.Pending;

            return (
              <article
                key={rid}
                className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all hover:border-[#CFD8E6] hover:shadow-[0_10px_28px_-18px_rgba(13,26,61,0.16)]"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-4 left-0 w-[3px] rounded-r-full ${barClass}`}
                />

                <div className="flex flex-col justify-between gap-4 p-4 pl-5 sm:gap-5 sm:p-6 sm:pl-7 lg:flex-row lg:items-start">
                  {/* Left: Review Content */}
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="inline-flex items-center gap-1 rounded-full bg-[#FEF8EA] px-2.5 py-1 ring-1 ring-inset ring-[#E6CFA0]">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`size-3.5 ${
                              idx < r.rating
                                ? "fill-accent-500 text-accent-500"
                                : "text-amber-200"
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[11px] font-bold text-[#8E6514] tabular-nums">
                          {Number(r.rating).toFixed(1)}
                        </span>
                      </div>

                      {r.productSlug ? (
                        <Link
                          href={`/products/${r.productSlug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FA] px-3 py-1 text-[11.5px] font-semibold text-[#0D1A3D] hover:bg-[#DCE4F5]"
                        >
                          <span>{r.productName || r.productSlug}</span>
                          <ExternalLink className="size-3 opacity-70" aria-hidden="true" />
                        </Link>
                      ) : r.productName ? (
                        <span className="rounded-full bg-[#EEF2FA] px-3 py-1 text-[11.5px] font-semibold text-[#0D1A3D]">
                          {r.productName}
                        </span>
                      ) : null}

                      <StatusBadge status={r.status} />
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-semibold leading-snug text-[#0D1A3D]">
                        {r.title}
                      </h3>
                      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#475569]">
                        &ldquo;{r.comment}&rdquo;
                      </p>
                    </div>

                    {/* Author Row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-[10.5px] font-bold text-[#EAD08B]">
                          {getInitials(r.customerName)}
                        </span>
                        <div>
                          <p className="font-semibold text-[#0D1A3D]">{r.customerName}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {[r.userEmail, r.location, formatDate(r.date || r.createdAt)]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleModerate(
                            r,
                            { status: r.status, verified: !r.verified },
                            !r.verified
                              ? "Marked as verified buyer"
                              : "Removed verified buyer badge"
                          )
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                          r.verified
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100"
                            : "border border-[#DCE3EE] bg-white text-[#64748B] hover:border-emerald-300 hover:text-emerald-700"
                        }`}
                      >
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                        <span>{r.verified ? "Verified buyer" : "Mark verified"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Moderation Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:min-w-[140px]">
                    {r.status !== "Published" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleModerate(
                            r,
                            { status: "Published" },
                            "Review published to storefront"
                          )
                        }
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        <span>{isBusy ? "Saving..." : "Publish"}</span>
                      </button>
                    )}

                    {r.status === "Published" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleModerate(
                            r,
                            { status: "Hidden" },
                            "Review hidden from storefront"
                          )
                        }
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#F7F9FC] disabled:opacity-50"
                      >
                        <EyeOff className="size-3.5 text-[#64748B]" aria-hidden="true" />
                        <span>{isBusy ? "Saving..." : "Hide"}</span>
                      </button>
                    )}

                    {r.status === "Hidden" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleModerate(
                            r,
                            { status: "Pending" },
                            "Review moved back to pending"
                          )
                        }
                        className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F7F9FC] disabled:opacity-50"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        <span>To pending</span>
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
