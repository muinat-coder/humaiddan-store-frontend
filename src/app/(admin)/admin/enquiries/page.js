"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminEnquiriesPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(liveApi);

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
    try {
      const token = await getValidAccessToken();
      await adminApi.updateEnquiry(item._id, { status }, token);
      setEnquiries((prev) =>
        prev.map((e) => (e._id === item._id ? { ...e, status } : e))
      );
      toast.success(`Marked as ${status}`);
    } catch (err) {
      toast.error(err.message || "Could not update enquiry.");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Enquiries"
        description="Contact form messages submitted from the storefront."
      />
      {loading ? (
        <p className="text-sm text-gray-500">Loading enquiries…</p>
      ) : enquiries.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
          No enquiries yet.
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => (
            <article key={item._id} className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-primary-950">{item.name}</h2>
                    <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-medium text-primary-600">
                      {item.topic || "General Enquiry"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {[item.email, item.phone, item.createdAt ? String(item.createdAt).slice(0, 10) : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-700">
                    {item.message}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  {item.status !== "Replied" && (
                    <Button size="sm" variant="outline" shape="rounded" onClick={() => handleStatus(item, "Replied")}>
                      Mark Replied
                    </Button>
                  )}
                  {item.status !== "Closed" && (
                    <Button size="sm" variant="outline" shape="rounded" onClick={() => handleStatus(item, "Closed")}>
                      Close
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
