"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Mail,
  RefreshCw,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatRelativeTime } from "@/lib/format";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { Button } from "@/components/ui/button";

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportSubscribersCsv(rows) {
  const headers = ["Email", "Status", "Source", "Subscribed At"];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.email || "",
        r.active ? "Active" : "Unsubscribed",
        r.source || "storefront",
        r.createdAt ? new Date(r.createdAt).toISOString() : "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `humaiddan-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminNewsletterPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadSubscribers = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getNewsletterSubscribers(token);
        setSubscribers(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        toast.error(err.message || "Could not load newsletter subscribers.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, getValidAccessToken]
  );

  useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  async function toggleSubscriber(sub) {
    const id = sub._id || sub.id;
    const nextActive = !sub.active;
    setBusyId(id);
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      await adminApi.updateNewsletterSubscriber(id, { active: nextActive }, token);
      setSubscribers((prev) =>
        prev.map((s) => ((s._id || s.id) === id ? { ...s, active: nextActive } : s))
      );
      toast.success(nextActive ? `${sub.email} reactivated` : `${sub.email} unsubscribed`);
    } catch (err) {
      toast.error(err.message || "Could not update subscriber.");
    } finally {
      setBusyId("");
    }
  }

  const activeCount = subscribers.filter((s) => s.active).length;
  const inactiveCount = subscribers.length - activeCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (statusFilter === "active" && !s.active) return false;
      if (statusFilter === "inactive" && s.active) return false;
      if (q && !`${s.email || ""} ${s.source || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subscribers, statusFilter, query]);

  return (
    <div className="min-w-0 max-w-full space-y-5 overflow-x-clip">
      <AdminPageHeader
        title="Newsletter Subscribers"
        description="Manage restock alert sign-ups and export your mailing list as CSV."
        actions={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={refreshing || !liveApi}
              onClick={() => void loadSubscribers({ silent: true })}
              className="h-10 flex-1 px-3.5 text-xs font-semibold normal-case tracking-normal sm:h-9 sm:flex-none"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </Button>
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={filtered.length === 0}
              onClick={() => exportSubscribersCsv(filtered)}
              className="h-10 flex-1 px-3.5 text-xs font-semibold normal-case tracking-normal sm:h-9 sm:flex-none"
            >
              <Download className="size-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <KpiCard label="Total" value={subscribers.length} hint="All sign-ups" icon={Mail} tone="navy" loading={loading} />
        <KpiCard label="Active" value={activeCount} hint="Ready for alerts" icon={CheckCircle2} tone="emerald" loading={loading} />
        <KpiCard label="Unsubscribed" value={inactiveCount} hint="Opted out" icon={UserX} tone="slate" loading={loading} className="col-span-2 sm:col-span-1" />
      </div>

      <AdminFilterPanel
        ariaLabel="Filter subscribers"
        tabAriaLabel="Subscriber status"
        loading={loading}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        tabs={[
          { id: "all", label: "All", count: subscribers.length, dot: null },
          { id: "active", label: "Active", count: activeCount, dot: "bg-emerald-500" },
          { id: "inactive", label: "Unsubscribed", count: inactiveCount, dot: "bg-slate-400" },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search email or source"
        searchAriaLabel="Search subscribers"
        summary={
          loading ? (
            "Loading subscribers…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "subscriber" : "subscribers"}
            </>
          )
        }
        chips={[
          statusFilter !== "all" && {
            key: "status",
            label: statusFilter === "active" ? "Active" : "Unsubscribed",
            clear: () => setStatusFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setStatusFilter("all");
          setQuery("");
        }}
      />

      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Mail className="mx-auto size-8 text-[#94A3B8]" />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">No subscribers found</p>
            <p className="mt-1 text-xs text-[#64748B]">Newsletter sign-ups from the storefront will appear here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EDF1F7]">
            {filtered.map((sub) => {
              const id = sub._id || sub.id;
              return (
                <li
                  key={id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#F8FAFD] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#0D1A3D]">{sub.email}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${
                          sub.active
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-slate-100 text-slate-600 ring-slate-200"
                        }`}
                      >
                        {sub.active ? "Active" : "Unsubscribed"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Source: {sub.source || "storefront"}
                      {sub.createdAt ? ` · Joined ${formatRelativeTime(sub.createdAt)}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === id}
                    onClick={() => void toggleSubscriber(sub)}
                    className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      sub.active
                        ? "border border-[#DCE3EE] bg-white text-[#5B6C84] hover:border-rose-300 hover:text-rose-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {sub.active ? "Unsubscribe" : "Reactivate"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
