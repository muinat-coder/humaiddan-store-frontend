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
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiHintSkeleton, KpiValueSkeleton, StatusBadge } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";

const STATUS_TABS = [
  { id: "all", label: "All", dot: null },
  { id: "Pending", label: "Pending", dot: "bg-amber-500" },
  { id: "Published", label: "Published", dot: "bg-emerald-500" },
  { id: "Hidden", label: "Hidden", dot: "bg-slate-400" },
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
  const role = useSessionStore((state) => state.role);
  const isStaff = role === "staff";
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [reviews, setReviews] = useState(liveApi ? [] : mockReviews);
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("status");
    if (param && ["all", "Pending", "Published", "Hidden"].includes(param)) {
      setStatusFilter(param);
    }
  }, []);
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
    if (isStaff) return;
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
      <AdminPageHeader
        title="Reviews & Moderation"
        description={
          isStaff
            ? "View customer reviews across products. Only an administrator can publish, hide, or verify reviews."
            : "Approve verified customer reviews to publish them live on product pages, home, and about."
        }
      />

      {/* 4 KPI Cards (Total, Published, and Pending filter reviews) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4] hover:border-[#0D1A3D]/40"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Reviews</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <MessageSquareQuote className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? <KpiHintSkeleton /> : `${metrics.verified} verified buyers`}
          </p>
        </button>

        <button
          type="button"
          aria-pressed={statusFilter === "Published"}
          onClick={() => setStatusFilter(statusFilter === "Published" ? "all" : "Published")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "Published"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4] hover:border-emerald-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Published Live</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.published}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Visible on storefront</p>
        </button>

        <button
          type="button"
          aria-pressed={statusFilter === "Pending"}
          onClick={() => setStatusFilter(statusFilter === "Pending" ? "all" : "Pending")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "Pending"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4] hover:border-amber-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Pending Approval</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.pending}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Waiting to publish</p>
        </button>

        <div className="min-w-0 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-5">
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Average Rating</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <Star className="size-4 fill-accent-400 text-accent-600" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? (
              <KpiValueSkeleton />
            ) : (
              <>
                {metrics.total > 0 ? metrics.avg.toFixed(1) : "-"}
                <span className="ml-1 font-sans text-xs font-medium text-[#64748B]">/ 5.0</span>
              </>
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Across all submitted reviews</p>
        </div>
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter reviews"
        tabAriaLabel="Review status"
        loading={loading}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        tabs={STATUS_TABS.map((tab) => ({
          ...tab,
          count:
            tab.id === "all"
              ? reviews.length
              : reviews.filter((r) => r.status === tab.id).length,
        }))}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search product, author, or comment"
        searchAriaLabel="Search reviews"
        controls={
          <div
            role="radiogroup"
            aria-label="Filter by star rating"
            className="flex items-center gap-0.5 overflow-x-auto rounded-xl bg-[#F1F4F9] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {["all", "5", "4", "3", "2", "1"].map((st) => {
              const selected = ratingFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setRatingFilter(st)}
                  className={`inline-flex h-8 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-xs transition-colors ${
                    selected
                      ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08),0_0_0_1px_rgba(13,26,61,0.06)]"
                      : "font-medium text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  {st === "all" ? "All stars" : `${st}★`}
                </button>
              );
            })}
          </div>
        }
        summary={
          loading ? (
            "Loading reviews…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "review" : "reviews"}
            </>
          )
        }
        chips={[
          statusFilter !== "all" && {
            key: "status",
            label: statusFilter,
            clear: () => setStatusFilter("all"),
          },
          ratingFilter !== "all" && {
            key: "rating",
            label: `${ratingFilter}★`,
            clear: () => setRatingFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setStatusFilter("all");
          setRatingFilter("all");
          setQuery("");
        }}
      />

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
                className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#CFD8E6] hover:shadow-[0_10px_28px_-18px_rgba(13,26,61,0.16)]"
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

                      {isStaff ? (
                        r.verified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            <BadgeCheck className="size-3.5" aria-hidden="true" />
                            <span>Verified buyer</span>
                          </span>
                        ) : null
                      ) : (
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
                      )}
                    </div>
                  </div>

                  {/* Right: Moderation Actions (admin only) */}
                  {!isStaff && (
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
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
