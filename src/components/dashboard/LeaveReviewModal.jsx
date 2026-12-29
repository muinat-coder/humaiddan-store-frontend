"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { MailWarning, Send, Star, X } from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export function LeaveReviewModal({
  open,
  product,
  onClose,
  onSubmitted,
  onRequestVerify,
}) {
  const user = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isVerified = user?.emailVerified === true;

  useEffect(() => {
    if (!open) return;
    setRating(5);
    setHoverRating(0);
    setTitle("");
    setComment("");
    setError("");
    const defaultAddr = Array.isArray(user?.addresses)
      ? user.addresses.find((a) => a.isDefault) || user.addresses[0]
      : null;
    const inferred = [
      user?.businessProfile?.businessCity || defaultAddr?.city,
      user?.businessProfile?.businessState || defaultAddr?.state,
    ]
      .filter(Boolean)
      .join(", ");
    setLocation(inferred);
  }, [open, product, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!product) return;
    setError("");

    const trimmedTitle = title.trim();
    const trimmedComment = comment.trim();
    if (trimmedTitle.length < 2) {
      setError("Add a short headline for your review.");
      return;
    }
    if (trimmedComment.length < 5) {
      setError("Please share at least a few words about this product.");
      return;
    }

    if (!liveApi) {
      toast.success("Review submitted for approval (preview mode).");
      onSubmitted?.(product.productId || product.id || product.slug);
      onClose?.();
      return;
    }

    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again to submit your review.");
      const res = await commerceApi.submitReview(
        {
          productId: product.productId || product.id || product._id || "",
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
      onSubmitted?.(product.productId || product.id || product.slug);
      onClose?.();
    } catch (err) {
      if (err?.code === "EMAIL_NOT_VERIFIED") {
        setError("Please verify your email address before leaving a review.");
      } else {
        setError(err?.message || "Could not submit your review. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const displayRating = hoverRating || rating;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-[#071129]/60 backdrop-blur-[3px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-[70] max-h-[93dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE2EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_60px_-16px_rgba(7,17,41,0.45)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,520px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-[0_32px_90px_-20px_rgba(7,17,41,0.5)]">
          <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
            <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
              Leave a review
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 truncate pr-8 text-xs text-white/70">
              {product?.name || "Product"} - published once approved by our team.
            </DialogPrimitive.Description>
            <DialogPrimitive.Close
              aria-label="Close review modal"
              className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {!isVerified ? (
            <div className="space-y-4 p-6">
              <div className="flex items-start gap-3 rounded-2xl border border-[#E6CFA0] bg-[#FEFBF3] p-4 text-xs text-[#6B5D42]">
                <MailWarning className="mt-0.5 size-4 shrink-0 text-[#8E6514]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0D1A3D]">Verify your email first</p>
                  <p className="mt-1 leading-relaxed">
                    To keep reviews authentic, please verify your email address ({user?.email}) before submitting a review.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outlineWhite"
                  size="sm"
                  shape="pill"
                  onClick={onClose}
                >
                  Close
                </Button>
                {onRequestVerify && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onRequestVerify();
                    }}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857]"
                  >
                    Verify email
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {/* Rating picker */}
              <div>
                <p className="text-xs font-semibold text-[#0D1A3D]">Your rating</p>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} out of 5`}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                        className="cursor-pointer rounded-md p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`size-6 ${
                            star <= displayRating
                              ? "fill-accent-500 text-accent-500"
                              : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-[#8E6514]">
                    {RATING_LABELS[displayRating]}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="lr-title" className="block text-xs font-semibold text-[#0D1A3D]">
                  Headline
                </label>
                <input
                  id="lr-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Fast-moving bundle, great finishing"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lr-comment" className="block text-xs font-semibold text-[#0D1A3D]">
                  Your review
                </label>
                <textarea
                  id="lr-comment"
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share fabric quality, sizing, delivery experience, or how well it sold..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="lr-location" className="block text-xs font-semibold text-[#0D1A3D]">
                  Location <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  id="lr-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Ikeja, Lagos"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outlineWhite"
                  size="sm"
                  shape="pill"
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:opacity-60"
                >
                  <Send className="size-3.5" aria-hidden="true" />
                  <span>{submitting ? "Submitting..." : "Submit review"}</span>
                </button>
              </div>
            </form>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
