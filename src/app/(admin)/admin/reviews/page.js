"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminReviewsPage() {
  const { reviews, updateReviewStatus } = useAdminStore();

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Reviews" description="Moderate customer product reviews before publishing." />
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
                {r.status !== "Published" && (
                  <Button size="sm" shape="rounded" onClick={() => { updateReviewStatus(r.id, "Published"); toast.success("Review published"); }}>
                    Publish
                  </Button>
                )}
                {r.status === "Published" && (
                  <Button size="sm" variant="outline" shape="rounded" onClick={() => { updateReviewStatus(r.id, "Hidden"); toast.success("Review hidden"); }}>
                    Hide
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
