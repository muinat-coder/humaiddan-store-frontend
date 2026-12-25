"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

const ACTION_LABELS = {
  USER_ROLE_CHANGED: "Role changed",
  PRODUCT_DELETED: "Product deleted",
  PAYMENT_MARKED_PAID: "Payment marked paid",
  PAYMENT_REJECTED: "Transfer rejected",
  PAYMENT_REFUNDED: "Payment refunded",
  ORDER_CANCELLED: "Order cancelled",
  WHOLESALE_APP_APPROVED: "Distributor approved",
  WHOLESALE_APP_REJECTED: "Distributor rejected",
};

const SEVERITY_STYLE = {
  critical: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  high: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]",
};

function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function describeBrowser(ua = "") {
  const s = String(ua || "");
  if (!s) return "";
  const os = /iPhone|iPad|iOS/i.test(s)
    ? "iOS"
    : /Android/i.test(s)
      ? "Android"
      : /Mac OS X|Macintosh/i.test(s)
        ? "macOS"
        : /Windows/i.test(s)
          ? "Windows"
          : /Linux/i.test(s)
            ? "Linux"
            : "";
  const browser = /Edg\//i.test(s)
    ? "Edge"
    : /Chrome\//i.test(s)
      ? "Chrome"
      : /Safari\//i.test(s)
        ? "Safari"
        : /Firefox\//i.test(s)
          ? "Firefox"
          : "";
  return [browser, os].filter(Boolean).join(" / ");
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportAuditCsv(rows) {
  const headers = ["Timestamp", "Severity", "Action", "Actor Name", "Actor Email", "Actor Role", "Target", "Summary", "IP"];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.createdAt ? new Date(r.createdAt).toISOString() : "",
        r.severity,
        ACTION_LABELS[r.action] || r.action,
        r.actor?.name || "",
        r.actor?.email || "",
        r.actor?.role || "",
        r.target?.label || r.target?.id || "",
        r.summary || "",
        r.ip || "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `humaiddan-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminAuditLogsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [severityFilter, setSeverityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [query, setQuery] = useState("");

  const loadLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getAuditLogs(token, { limit: 150 });
        setLogs(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        toast.error(err.message || "Could not load audit log.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, getValidAccessToken]
  );

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const metrics = useMemo(() => {
    const total = logs.length;
    const critical = logs.filter((l) => l.severity === "critical").length;
    const actors = new Set(logs.map((l) => l.actor?.email || l.actor?.name).filter(Boolean)).size;
    return { total, critical, actors };
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (severityFilter !== "all" && l.severity !== severityFilter) return false;
      if (actionFilter !== "all" && l.action !== actionFilter) return false;
      if (q) {
        const hay = [
          l.action,
          ACTION_LABELS[l.action],
          l.summary,
          l.actor?.name,
          l.actor?.email,
          l.target?.label,
          l.ip,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, severityFilter, actionFilter, query]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Audit Log"
        description="Strictly high-risk administrative actions: role changes, deletions, refunds, rejected transfers, cancellations, and distributor approvals."
        actions={
          <>
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={refreshing || !liveApi}
              onClick={() => loadLogs({ silent: true })}
              className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
            >
              <RefreshCw
                className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={filtered.length === 0}
              onClick={() => exportAuditCsv(filtered)}
              className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </>
        }
      />

      {/* 3 Simple KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#0D1A3D]" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">High-Risk Events</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <ShieldCheck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Recorded sensitive actions</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-rose-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Critical Events</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.critical}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Admin/staff roles & refunds</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Unique Actors</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Users className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.actors}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Admins who performed actions</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
            { id: "critical", label: "Critical", activeClass: "bg-rose-700 text-white" },
            { id: "high", label: "High", activeClass: "bg-amber-600 text-white" },
          ].map((tab) => {
            const active = severityFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSeverityFilter(tab.id)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? tab.activeClass
                    : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="Filter by event"
            className="h-9 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0D1A3D]"
          >
            <option value="all">All high-risk actions</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search person, IP, target…"
              className="h-9 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-8 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-[#0D1A3D]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Basic Unified Audit Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShieldCheck className="mx-auto size-8 text-emerald-500" strokeWidth={1.6} />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              {logs.length === 0 ? "No high-risk events recorded yet" : "No matching audit entries"}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Role changes, product deletions, refunds, rejected transfers, cancellations, and distributor approvals will appear here automatically.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                    <th className="py-3.5 pl-6 pr-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Event
                    </th>
                    <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Person
                    </th>
                    <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      Details
                    </th>
                    <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      IP & Device
                    </th>
                    <th className="py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                      When
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filtered.map((entry) => {
                    const sevStyle =
                      SEVERITY_STYLE[entry.severity] || SEVERITY_STYLE.high;
                    const device = describeBrowser(entry.userAgent);
                    return (
                      <tr key={entry.id || entry._id} className="bg-white hover:bg-[#F7FAFE]">
                        <td className="whitespace-nowrap py-4 pl-6 pr-3 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${sevStyle}`}>
                              {entry.severity || "high"}
                            </span>
                            <span className="text-xs font-semibold text-[#0D1A3D]">
                              {ACTION_LABELS[entry.action] || entry.action}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 align-middle text-xs">
                          <p className="font-semibold text-[#0D1A3D]">
                            {entry.actor?.name || "Admin"}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {entry.actor?.email || entry.actor?.role || "-"}
                          </p>
                        </td>
                        <td className="px-3 py-4 align-middle text-xs">
                          <p className="font-medium text-[#334155]">{entry.summary}</p>
                          {entry.target?.label && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {entry.target.type ? `${entry.target.type}: ` : ""}
                              {entry.target.label}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 align-middle text-xs">
                          <p className="font-mono font-medium text-[#0D1A3D]">
                            {entry.ip || "-"}
                          </p>
                          {device && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">{device}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle text-xs text-[#5B6C84]">
                          {formatDateTime(entry.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((entry) => {
                const sevStyle = SEVERITY_STYLE[entry.severity] || SEVERITY_STYLE.high;
                return (
                  <li key={entry.id || entry._id} className="space-y-2 p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${sevStyle}`}>
                        {entry.severity || "high"}
                      </span>
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="font-semibold text-[#0D1A3D]">
                      {ACTION_LABELS[entry.action] || entry.action}
                    </p>
                    <p className="text-[#475569]">{entry.summary}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <span>{entry.actor?.name || entry.actor?.email}</span>
                      <span className="font-mono">{entry.ip || "-"}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
