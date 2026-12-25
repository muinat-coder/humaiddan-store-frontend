"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminNewsletterPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getNewsletter(token);
        if (active) setSubscribers(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load subscribers.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  function exportCsv() {
    const rows = [
      ["email", "source", "subscribed_at"],
      ...subscribers.map((s) => [
        s.email,
        s.source || "storefront",
        s.createdAt ? String(s.createdAt).slice(0, 10) : "",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "humaiddan-newsletter-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Newsletter"
        description={`${subscribers.length} active restock alert subscriber(s).`}
        actions={
          subscribers.length > 0 && (
            <Button size="sm" variant="outline" shape="rounded" onClick={exportCsv}>
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>
          )
        }
      />
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading subscribers…</p>
        ) : subscribers.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-600">No subscribers yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3">Subscribed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {subscribers.map((s) => (
                  <tr key={s._id}>
                    <td className="px-5 py-3.5 font-medium text-primary-950">{s.email}</td>
                    <td className="px-5 py-3.5 text-gray-600">{s.source || "storefront"}</td>
                    <td className="px-5 py-3.5 text-gray-600 tabular-nums">
                      {s.createdAt ? String(s.createdAt).slice(0, 10) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
