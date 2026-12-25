"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminReviewsPage() {
  const { reviews: mockReviews, updateReviewStatus } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [reviews, setReviews] = useState(liveApi ? [] : mockReviews);
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getReviews(token);
        if (active) setReviews(res?.data || []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleModerate(review, status) {
    if (!liveApi) {
      updateReviewStatus(review.id, status);
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, status } : r)));
      toast.success(`Review ${status.toLowerCase()}`);
      return;
    }

    try {
      const token = await getValidAccessToken();
      await adminApi.moderateReview(review.id, { status }, token);
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, status } : r)));
      toast.success(`Review ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update review.");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reviews"
        description="Moderate customer product reviews before publishing."
      />
      {loading ? (
        <p className="text-sm text-gray-500">Loading reviews…</p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-gray-300 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex text-accent-800">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-primary-500">{r.productName}</span>
                  </div>
                  <p className="mt-2 font-semibold text-gray-900">{r.title}</p>
                  <p className="mt-1 text-sm text-gray-600">{r.comment}</p>
                  <p className="mt-2 text-xs text-gray-600">{r.customerName} · {r.location} · {r.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status !== "Published" ? (
                    <Button size="sm" shape="rounded" onClick={() => handleModerate(r, "Published")}>
                      Publish
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" shape="rounded" onClick={() => handleModerate(r, "Hidden")}>
                      Hide
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
