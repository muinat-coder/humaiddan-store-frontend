"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/Eyebrow";
import {
  BadgeCheck,
  CheckCircle2,
  Lock,
  MailWarning,
  MessageSquarePlus,
  Send,
  Star,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { VerifyEmailModal } from "@/components/shared/EmailVerificationPanel";
import { Button } from "@/components/ui/button";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

function getInitials(name = "") {
  return String(name || "")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 2)
    .toUpperCase() || "HB";
}

function formatReviewDate(dateStr) {
  if (!dateStr) return "";
  const raw = String(dateStr).length === 10 ? `${dateStr}T00:00:00` : dateStr;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ProductReviewsSection({ product, productReviews = [] }) {
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const accessToken = useSessionStore((state) => state.accessToken);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const refreshSession = useSessionStore((state) => state.refreshSession);
  const liveApi = isApiConfigured();

  const [mounted, setMounted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");

  // Email verification modal state
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState("");
  const [verifyCooldown, setVerifyCooldown] = useState(0);

  useEffect(() => {
    setMounted(true);
    if (liveApi && role !== "guest" && !accessToken) {
      void refreshSession?.();
    }
  }, [liveApi, role, accessToken, refreshSession]);

  const isSignedIn = mounted && role !== "guest" && Boolean(user?.email || user?.name);
  const isVerified = isSignedIn && user?.emailVerified === true;

  // Check if the signed-in, verified user actually bought this product with confirmed payment
  const [eligibility, setEligibility] = useState({
    checked: false,
    eligible: false,
    paymentPending: false,
  });

  useEffect(() => {
    if (!isVerified || !liveApi) {
      setEligibility({
        checked: !liveApi,
        eligible: !liveApi,
        paymentPending: false,
      });
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token || !active) return;
        const res = await commerceApi.checkReviewEligibility(
          {
            productId: product?.id || product?._id || "",
            slug: product?.slug || "",
          },
          token
        );
        if (active && res?.data) {
          setEligibility({
            checked: true,
            eligible: Boolean(res.data.eligible),
            paymentPending: Boolean(res.data.paymentPending),
            deliveryPending: Boolean(res.data.deliveryPending),
          });
        }
      } catch {
        if (active) {
          setEligibility({
            checked: true,
            eligible: false,
            paymentPending: false,
            deliveryPending: false,
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isVerified, liveApi, product?.id, product?._id, product?.slug, getValidAccessToken]);

  useEffect(() => {
    if (!user || location) return;
    const defaultAddr = Array.isArray(user.addresses)
      ? user.addresses.find((a) => a.isDefault) || user.addresses[0]
      : null;
    const inferred = [
      user.businessProfile?.businessCity || defaultAddr?.city,
      user.businessProfile?.businessState || defaultAddr?.state,
    ]
      .filter(Boolean)
      .join(", ");
    if (inferred) setLocation(inferred);
  }, [user, location]);

  const stats = useMemo(() => {
    const total = productReviews.length;
    const breakdown = [5, 4, 3, 2, 1].map((stars) => {
      const count = productReviews.filter((r) => Math.round(r.rating) === stars).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { stars, count, pct };
    });
    const computedAvg =
      total > 0
        ? productReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total
        : Number(product?.rating || 0);
    const verifiedCount = productReviews.filter((r) => r.verified).length;
    const positivePct =
      total > 0
        ? Math.round(
            (productReviews.filter((r) => Number(r.rating) >= 4).length / total) * 100
          )
        : 0;
    return { total, breakdown, avg: computedAvg, verifiedCount, positivePct };
  }, [productReviews, product?.rating]);

  async function handleStartVerification() {
    if (!user) return;
    if (!liveApi) {
      setVerifyNotice("Enter any 4-digit code in preview mode.");
      setVerifyOpen(true);
      return;
    }
    setSendingCode(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again to verify your email.");
      const res = await commerceApi.sendEmailVerification(token);
      setVerifyNotice(res?.message || `We sent a 4-digit verification code to ${user.email}.`);
      setVerifyCooldown(res?.retryAfterSeconds || 45);
      setVerifyOpen(true);
    } catch (err) {
      if (err?.status === 429) {
        setVerifyNotice(err.message);
        setVerifyOpen(true);
      } else {
        toast.error(err?.message || "Could not send verification code.");
      }
    } finally {
      setSendingCode(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    const trimmedComment = comment.trim();
    if (trimmedTitle.length < 2) {
      setError("Add a short headline for your review.");
      return;
    }
    if (trimmedComment.length < 5) {
      setError("Please write at least a few words about this bundle.");
      return;
    }

    if (!liveApi) {
      setSubmitted(true);
      setFormOpen(false);
      toast.success("Review submitted for approval (preview mode).");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again before submitting your review.");
      const res = await commerceApi.submitReview(
        {
          productId: product.id || product._id,
          productSlug: product.slug || "",
          productName: product.name || "",
          location: location.trim(),
          rating,
          title: trimmedTitle,
          comment: trimmedComment,
        },
        token
      );
      toast.success(
        res?.message || "Thank you! Your review has been submitted for approval."
      );
      setSubmitted(true);
      setFormOpen(false);
      setTitle("");
      setComment("");
      setRating(5);
    } catch (err) {
      if (err?.code === "EMAIL_NOT_VERIFIED") {
        setError("Please verify your email address before writing a review.");
      } else {
        setError(err?.message || "Could not submit your review. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const displayRating = hoverRating || rating;

  return (
    <section
      id="reviews"
      className="border-t border-[#E6E4DF] bg-[#F7F6F3] py-16 md:py-24"
    >
      <div className="site-container">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#DEDBD4] pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <Eyebrow>Customer Feedback</Eyebrow>
            <h2 className="display-heading mt-2.5 text-[clamp(2rem,3.6vw,3.1rem)] text-[#0D1A3D]">
              BUYER{" "}
              <span className="display-italic text-secondary-500">REVIEWS.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#526071] sm:text-[15px]">
              Honest notes from boutique owners, resellers, and verified distributors
              who stocked this bundle.
            </p>
          </div>

          {/* Right Header Summary / Action */}
          <div className="flex flex-wrap items-center gap-3">
            {stats.total > 0 && (
              <div className="inline-flex items-center gap-3 rounded-full border border-[#E2DFD8] bg-white px-4 py-2 shadow-[0_1px_2px_rgba(13,26,61,0.04)]">
                <div className="flex gap-0.5 text-accent-500" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`size-4 ${
                        idx < Math.round(stats.avg)
                          ? "fill-current"
                          : "text-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="h-4 w-px bg-[#E5E3DD]" aria-hidden="true" />
                <span className="font-display text-sm font-bold text-[#0D1A3D] tabular-nums">
                  {stats.avg.toFixed(1)}
                  <span className="font-sans text-xs font-medium text-[#64748B]">
                    {" "}
                    / 5 · {stats.total} {stats.total === 1 ? "review" : "reviews"}
                  </span>
                </span>
              </div>
            )}

            {isVerified && eligibility.eligible && !submitted && (
              <Button
                type="button"
                shape="pill"
                onClick={() => setFormOpen((prev) => !prev)}
                className="h-10 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
              >
                <MessageSquarePlus className="size-3.5" aria-hidden="true" />
                <span>{formOpen ? "Close review form" : "Write a review"}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Auth & Verification Gate OR Verified Review Composer */}
        <div className="mt-8">
          {!mounted ? (
            <div className="h-20 animate-pulse rounded-2xl border border-[#E5E3DD] bg-white" />
          ) : !isSignedIn ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white p-6 shadow-[0_12px_32px_-24px_rgba(13,26,61,0.18)] sm:p-7">
              <span
                aria-hidden="true"
                className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-[#0D1A3D]"
              />
              <div className="flex flex-col justify-between gap-5 pl-2 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F0F3F8] text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]">
                    <Lock className="size-4" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0D1A3D]">
                      Sign in with a verified account to write a review
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#526071]">
                      Only registered Humaiddan Stores members whose email address is
                      verified can submit product reviews. Register for free and verify
                      your email to share your feedback.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2.5 pl-[60px] md:pl-0">
                  <Button
                    asChild
                    shape="pill"
                    className="h-10 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                  >
                    <Link href="/register">
                      <UserPlus className="size-3.5" aria-hidden="true" />
                      <span>Register & verify</span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outlineWhite"
                    shape="pill"
                    className="h-10 px-5 text-xs font-semibold normal-case tracking-normal"
                  >
                    <Link href="/login">Sign in</Link>
                  </Button>
                </div>
              </div>
            </div>
          ) : !isVerified ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#E7D8B4] bg-[#FEFBF3] p-6 shadow-[0_12px_32px_-24px_rgba(142,101,20,0.2)] sm:p-7">
              <span
                aria-hidden="true"
                className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-accent-500"
              />
              <div className="flex flex-col justify-between gap-5 pl-2 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF2D6] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                    <MailWarning className="size-4" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0D1A3D]">
                      Verify your email address to write a review
                    </h3>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#6B5D42]">
                      Your account is registered as <strong>{user.email}</strong>, but your
                      email is not verified yet. Confirm the 4-digit code sent to your inbox
                      to unlock product reviews.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2.5 pl-[60px] md:pl-0">
                  <button
                    type="button"
                    disabled={sendingCode}
                    onClick={handleStartVerification}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#8E6514] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#775410] disabled:opacity-60"
                  >
                    <span>{sendingCode ? "Sending code..." : "Verify email now"}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : !eligibility.checked ? (
            <div className="h-16 animate-pulse rounded-2xl border border-[#E5E3DD] bg-white" />
          ) : !eligibility.eligible ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-inset ring-[#DCE3EE]">
                  <Lock className="size-4" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    {eligibility.deliveryPending
                      ? "Delivery required to leave a review"
                      : eligibility.paymentPending
                        ? "Payment confirmation required to review"
                        : "Verified buyers only"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526071]">
                    {eligibility.deliveryPending
                      ? "We found your confirmed order for this product. You can share your review as soon as your item has been delivered."
                      : eligibility.paymentPending
                        ? "We found your order for this product, but payment has not been confirmed yet. Once paid and delivered, you can leave a review."
                        : "You can only leave a review for a product after purchasing it and having your order delivered."}
                  </p>
                </div>
              </div>
            </div>
          ) : submitted ? (
            <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6">
              <span
                aria-hidden="true"
                className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-emerald-500"
              />
              <div className="flex flex-col justify-between gap-4 pl-2 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                  <div>
                    <h3 className="font-display text-base font-semibold text-emerald-950">
                      Review submitted for approval
                    </h3>
                    <p className="mt-1 text-sm text-emerald-900/80">
                      Thank you, {user.name}. Our team will review and publish your feedback on{" "}
                      <strong>{product.name}</strong> shortly.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outlineWhite"
                  shape="pill"
                  size="sm"
                  onClick={() => {
                    setSubmitted(false);
                    setFormOpen(true);
                  }}
                  className="shrink-0"
                >
                  Write another
                </Button>
              </div>
            </div>
          ) : formOpen ? (
            <form
              onSubmit={handleSubmit}
              className="overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_18px_48px_-32px_rgba(13,26,61,0.2)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0D1A3D]">
                    Review {product.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Posting as <strong className="text-[#0D1A3D]">{user.name}</strong> (verified email)
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  Verified member
                </span>
              </div>

              <div className="space-y-5 p-6">
                {/* Interactive Star Selector */}
                <div>
                  <label className="block text-xs font-semibold text-[#0D1A3D]">
                    Your rating
                  </label>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div
                      className="flex items-center gap-1"
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((value) => {
                        const filled = value <= displayRating;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setRating(value)}
                            onMouseEnter={() => setHoverRating(value)}
                            aria-label={`Rate ${value} out of 5 stars`}
                            className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-accent-400"
                          >
                            <Star
                              className={`size-7 transition-colors ${
                                filled
                                  ? "fill-accent-500 text-accent-500"
                                  : "text-[#CBD5E1]"
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="rounded-full bg-[#FEF8EA] px-3 py-1 text-xs font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                      {displayRating}.0 - {RATING_LABELS[displayRating]}
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="review-title"
                      className="block text-xs font-semibold text-[#0D1A3D]"
                    >
                      Review headline
                    </label>
                    <input
                      id="review-title"
                      type="text"
                      required
                      maxLength={140}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Fast-selling denim quality"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="review-location"
                      className="block text-xs font-semibold text-[#0D1A3D]"
                    >
                      City / State <span className="font-normal text-[#64748B]">(optional)</span>
                    </label>
                    <input
                      id="review-location"
                      type="text"
                      maxLength={80}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Ikeja, Lagos"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="block text-xs font-semibold text-[#0D1A3D]"
                  >
                    Your review
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    required
                    maxLength={1200}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how the fabric quality, sizing, bundle count, or delivery speed worked for your store..."
                    className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-3 text-sm leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                  <p className="mt-1 text-right text-[11px] text-[#94A3B8] tabular-nums">
                    {comment.length} / 1200
                  </p>
                </div>

                {error && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F7] pt-4">
                  <p className="text-xs text-[#64748B]">
                    Reviews are moderated before appearing publicly on the storefront.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outlineWhite"
                      shape="pill"
                      size="sm"
                      disabled={submitting}
                      onClick={() => setFormOpen(false)}
                      className="h-10 px-4 text-xs font-semibold normal-case tracking-normal"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      shape="pill"
                      size="sm"
                      disabled={submitting}
                      className="h-10 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                    >
                      <Send className="size-3.5" aria-hidden="true" />
                      <span>{submitting ? "Submitting..." : "Submit review"}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          ) : null}
        </div>

        {/* Ratings Breakdown + Published Review Cards */}
        {stats.total === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#E5E3DD] bg-white px-6 py-12 text-center shadow-[0_12px_32px_-28px_rgba(13,26,61,0.16)] sm:px-10">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
              <Star className="size-6 fill-accent-400 text-accent-500" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#0D1A3D]">
              No published reviews yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#64748B]">
              Be the first verified buyer to share how this bundle performed in your store.
            </p>
            {isVerified && !formOpen && !submitted && (
              <Button
                type="button"
                shape="pill"
                onClick={() => setFormOpen(true)}
                className="mt-6 h-10 bg-[#0D1A3D] px-6 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
              >
                <MessageSquarePlus className="size-3.5" aria-hidden="true" />
                <span>Write the first review</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.72fr_1.48fr] lg:gap-8 xl:gap-10">
            {/* Rating Summary Card */}
            <aside className="overflow-hidden rounded-2xl border border-[#E5E3DD] bg-white shadow-[0_18px_48px_-34px_rgba(13,26,61,0.18)] lg:sticky lg:top-28">
              <div className="h-1 bg-gradient-to-r from-[#0D1A3D] via-accent-500 to-emerald-500" aria-hidden="true" />
              <div className="p-6 sm:p-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                  Overall Rating
                </p>

                <div className="mt-4 flex items-end gap-4">
                  <span className="font-display text-[3.5rem] font-bold leading-none tracking-[-0.04em] text-[#0D1A3D] tabular-nums">
                    {stats.avg.toFixed(1)}
                  </span>
                  <div className="pb-1.5">
                    <div className="flex gap-0.5 text-accent-500">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`size-4 ${
                            idx < Math.round(stats.avg)
                              ? "fill-current"
                              : "text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
                      {stats.positivePct}% rated 4 stars or higher
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5 border-t border-[#F0EEE9] pt-5">
                  {stats.breakdown.map(({ stars, count, pct }) => (
                    <div
                      key={stars}
                      className="flex items-center gap-3 text-xs tabular-nums"
                    >
                      <span className="flex w-8 shrink-0 items-center gap-1 font-semibold text-[#334155]">
                        <span>{stars}</span>
                        <Star className="size-3 fill-accent-500 text-accent-500" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1F0EC]">
                        <div
                          className="h-full rounded-full bg-accent-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-7 shrink-0 text-right font-medium text-[#64748B]">
                        {pct}%
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#F0EEE9] pt-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <BadgeCheck className="size-4 shrink-0" strokeWidth={2} />
                    <span>{stats.verifiedCount} verified buyers</span>
                  </span>
                  <span className="rounded-full bg-[#F4F6FA] px-2.5 py-0.5 font-semibold text-[#0D1A3D] tabular-nums">
                    {stats.total} total
                  </span>
                </div>
              </div>
            </aside>

            {/* Published Review Cards */}
            <div
              className={`grid gap-5 ${
                productReviews.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"
              }`}
            >
              {productReviews.map((review) => {
                const formattedDate = formatReviewDate(review.date || review.createdAt);
                return (
                  <figure
                    key={review.id}
                    className="group flex h-full flex-col rounded-2xl border border-[#E5E3DD] bg-white p-6 shadow-[0_18px_48px_-34px_rgba(18,42,107,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4C49A] hover:shadow-[0_24px_56px_-32px_rgba(18,42,107,0.24)] sm:p-7"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="font-display text-5xl font-bold leading-[0.6] text-accent-400/70 select-none"
                      >
                        &ldquo;
                      </span>
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1">
                          <div className="flex gap-0.5 text-accent-500">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={`size-3.5 ${
                                  idx < review.rating ? "fill-current" : "text-gray-200"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="ml-1 text-xs font-bold text-[#0D1A3D] tabular-nums">
                            {Number(review.rating).toFixed(1)}
                          </span>
                        </div>
                        {formattedDate && (
                          <span className="text-[11px] font-medium text-[#94A3B8] tabular-nums">
                            {formattedDate}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-4 font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-[#0D1A3D]">
                      {review.title}
                    </h3>
                    <blockquote className="mt-2.5 text-[14.5px] leading-[1.78] text-[#526071]">
                      {review.comment}
                    </blockquote>

                    <figcaption className="mt-auto pt-6">
                      <div className="flex items-center justify-between gap-3 border-t border-[#F0EEE9] pt-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-[11px] font-bold tracking-[0.04em] text-[#EAD08B]">
                            {getInitials(review.customerName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                              {review.customerName}
                            </p>
                            {review.location && (
                              <p className="truncate text-xs text-[#64748B]">
                                {review.location}
                              </p>
                            )}
                          </div>
                        </div>

                        {review.verified && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            <BadgeCheck className="size-3.5" strokeWidth={2} />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Inline 4-digit OTP Email Verification Modal */}
      {isSignedIn && user && (
        <VerifyEmailModal
          open={verifyOpen}
          onClose={() => setVerifyOpen(false)}
          email={user.email}
          initialNotice={verifyNotice}
          initialCooldown={verifyCooldown}
          onVerified={() => {
            setFormOpen(true);
          }}
        />
      )}
    </section>
  );
}
