"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Lock,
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
import { formatRelativeTime } from "@/lib/format";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const ACTION_LABELS = {
  USER_ROLE_CHANGED: "Role changed",
  USER_DEACTIVATED: "Account deactivated",
  USER_REACTIVATED: "Account reactivated",
  PRODUCT_DELETED: "Product deleted",
  PAYMENT_MARKED_PAID: "Payment marked paid",
  PAYMENT_REJECTED: "Transfer rejected",
  PAYMENT_REFUNDED: "Payment refunded",
  PAYMENT_PARTIALLY_REFUNDED: "Partial refund issued",
  ORDER_CANCELLED: "Order cancelled",
  WHOLESALE_APP_APPROVED: "Distributor approved",
  WHOLESALE_APP_REJECTED: "Distributor rejected",
  MANUAL_ORDER_CREATED: "Manual order created",
  WALK_IN_CUSTOMER_CREATED: "Customer added",
  CUSTOMER_MERGED: "Customer accounts merged",
  GUEST_ORDERS_ASSIGNED: "Guest orders assigned",
  CUSTOM_PAYMENT_RECORDED: "Custom payment recorded",
  PAYMENT_ATTACHED_TO_ORDER: "Payment attached to order",
  DATABASE_EXPORTED: "Database exported",
  IMPERSONATION_STARTED: "Impersonation started",
  IMPERSONATION_ENDED: "Impersonation ended",
  IMPERSONATED_ORDER_PLACED: "Order placed as user",
  IMPERSONATED_PROFILE_UPDATED: "Profile updated as user",
  IMPERSONATED_ADDRESS_UPDATED: "Addresses updated as user",
  IMPERSONATED_BUSINESS_UPDATED: "Business profile updated as user",
};

const SEVERITY_STYLE = {
  critical: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  high: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]",
};

const DATE_FILTER_OPTIONS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "3m", label: "Last 3 Months" },
];

function getDateFilterStart(filterId) {
  if (filterId === "all") return null;
  const now = new Date();
  if (filterId === "today") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  if (filterId === "week") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - 6);
    return start.getTime();
  }
  if (filterId === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }
  if (filterId === "3m") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setMonth(start.getMonth() - 3);
    return start.getTime();
  }
  return null;
}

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
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function exportAuditCsv(rows) {
  const headers = [
    "Timestamp",
    "Severity",
    "Action",
    "Actor Name",
    "Actor Email",
    "Actor Role",
    "Target Type",
    "Target",
    "Summary",
    "IP",
    "Device",
  ];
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
        r.target?.type || "",
        r.target?.label || r.target?.id || "",
        r.summary || "",
        r.ip || "",
        describeBrowser(r.userAgent),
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
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const isAdmin = role === "admin" || !liveApi;

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [query, setQuery] = useState("");

  const loadLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi || !isAdmin) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError("");
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getAuditLogs(token, { limit: 200 });
        setLogs(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        const msg = err.message || "Could not load audit log.";
        setLoadError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, isAdmin, getValidAccessToken]
  );

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const dateScoped = useMemo(() => {
    const startMs = getDateFilterStart(dateFilter);
    if (!startMs) return logs;
    return logs.filter((l) => {
      const ts = l.createdAt ? new Date(l.createdAt).getTime() : 0;
      return ts >= startMs;
    });
  }, [logs, dateFilter]);

  const metrics = useMemo(() => {
    const total = dateScoped.length;
    const critical = dateScoped.filter((l) => l.severity === "critical").length;
    const high = dateScoped.filter((l) => l.severity === "high").length;
    const actors = new Set(
      dateScoped.map((l) => l.actor?.email || l.actor?.name).filter(Boolean)
    ).size;
    return { total, critical, high, actors };
  }, [dateScoped]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dateScoped.filter((l) => {
      if (severityFilter !== "all" && l.severity !== severityFilter) return false;
      if (actionFilter !== "all" && l.action !== actionFilter) return false;
      if (q) {
        const hay = [
          l.action,
          ACTION_LABELS[l.action],
          l.summary,
          l.actor?.name,
          l.actor?.email,
          l.impersonatedUser?.name,
          l.impersonatedUser?.email,
          l.target?.type,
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
  }, [dateScoped, severityFilter, actionFilter, query]);

  const hasFilters =
    dateFilter !== "all" ||
    severityFilter !== "all" ||
    actionFilter !== "all" ||
    Boolean(query.trim());

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#E3EAF4] bg-white p-8 text-center shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200">
          <Lock className="size-5" strokeWidth={1.9} />
        </span>
        <h1 className="mt-4 font-display text-lg font-semibold text-[#0D1A3D]">
          Admin access required
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
          Audit logs contain sensitive security and role history and are restricted to administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Audit Log"
        description="Admin-only security trail of high-risk actions: role changes, deletions, refunds, rejected transfers, cancellations, manual orders, and distributor approvals."
        actions={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={refreshing || !liveApi}
              onClick={() => void loadLogs({ silent: true })}
              className="h-10 flex-1 px-3.5 text-xs font-semibold normal-case tracking-normal sm:h-9 sm:flex-none"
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
              className="h-10 flex-1 px-3.5 text-xs font-semibold normal-case tracking-normal sm:h-9 sm:flex-none"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
            <span>{loadError}</span>
          </span>
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="cursor-pointer rounded-full border border-rose-300 bg-white px-3 py-1 font-semibold text-rose-700 hover:bg-rose-100"
          >
            Try again
          </button>
        </div>
      )}

      {/* 4 Unified Clickable KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setSeverityFilter("all")}
          className="cursor-pointer text-left"
        >
          <KpiCard
            label="Total Events"
            value={metrics.total}
            hint="Sensitive actions"
            icon={ShieldCheck}
            tone="navy"
            loading={loading}
            className={
              severityFilter === "all"
                ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/12"
                : "hover:border-[#0D1A3D]/35"
            }
          />
        </button>

        <button
          type="button"
          onClick={() =>
            setSeverityFilter(severityFilter === "critical" ? "all" : "critical")
          }
          className="cursor-pointer text-left"
        >
          <KpiCard
            label="Critical"
            value={metrics.critical}
            hint="Roles, deletes, refunds"
            icon={ShieldAlert}
            tone="rose"
            loading={loading}
            className={
              severityFilter === "critical"
                ? "border-rose-500 ring-2 ring-rose-500/20"
                : "hover:border-rose-300"
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setSeverityFilter(severityFilter === "high" ? "all" : "high")}
          className="cursor-pointer text-left"
        >
          <KpiCard
            label="High Severity"
            value={metrics.high}
            hint="Orders & approvals"
            icon={AlertTriangle}
            tone="gold"
            loading={loading}
            className={
              severityFilter === "high"
                ? "border-[#C9A24B] ring-2 ring-[#C9A24B]/30"
                : "hover:border-[#C9A24B]"
            }
          />
        </button>

        <KpiCard
          label="Unique Actors"
          value={metrics.actors}
          hint="Admins recorded"
          icon={Users}
          tone="sky"
          loading={loading}
        />
      </div>

      {/* Filters Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter logs by date range"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto overscroll-x-contain"
          >
            {DATE_FILTER_OPTIONS.map((opt) => {
              const active = dateFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDateFilter(opt.id)}
                  className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#0D1A3D] text-white"
                      : "bg-[#F4F7FC] text-[#526379] hover:bg-[#E7EEF8] hover:text-[#0D1A3D]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
            <Select
              value={actionFilter}
              onValueChange={setActionFilter}
              aria-label="Filter by event"
              size="sm"
              shape="pill"
              popoverWidth="auto"
              leftIcon={ShieldAlert}
              active={actionFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[200px]"
              options={[
                { value: "all", label: "All high-risk actions" },
                ...Object.entries(ACTION_LABELS).map(([key, label]) => ({
                  value: key,
                  label,
                })),
              ]}
            />

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                enterKeyHint="search"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search person, IP, target…"
                className="h-11 w-full rounded-full border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-8 text-base text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-9 sm:text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:text-[#0D1A3D]"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All severities", activeClass: "bg-[#0D1A3D] text-white" },
              { id: "critical", label: "Critical", activeClass: "bg-rose-700 text-white" },
              { id: "high", label: "High", activeClass: "bg-amber-600 text-white" },
            ].map((tab) => {
              const active = severityFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSeverityFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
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

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setDateFilter("all");
                setSeverityFilter("all");
                setActionFilter("all");
                setQuery("");
              }}
              className="cursor-pointer text-xs font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Audit Table (Desktop) + Rich Cards (Mobile) */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-5 sm:p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShieldCheck className="mx-auto size-8 text-emerald-500" strokeWidth={1.6} />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              {logs.length === 0 ? "No high-risk events recorded yet" : "No matching audit entries"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#64748B]">
              Role changes, product deletions, refunds, rejected transfers, cancellations, manual orders, and distributor approvals appear here automatically.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th className="w-[20%] py-3 pl-3.5 pr-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-6 xl:pr-3 xl:text-[11px] xl:tracking-[0.09em]">
                      Event
                    </th>
                    <th className="w-[21%] px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                      Person
                    </th>
                    <th className="w-[37%] px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]">
                      Details
                    </th>
                    <th className="hidden px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] xl:table-cell">
                      IP &amp; Device
                    </th>
                    <th className="w-[22%] py-3 pl-1.5 pr-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-3 xl:pr-6 xl:text-[11px] xl:tracking-[0.09em]">
                      When
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((entry) => {
                    const sevStyle = SEVERITY_STYLE[entry.severity] || SEVERITY_STYLE.high;
                    const device = describeBrowser(entry.userAgent);
                    return (
                      <tr key={entry.id || entry._id} className="odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]">
                        <td className="py-3 pl-3.5 pr-1.5 align-middle xl:whitespace-nowrap xl:py-4 xl:pl-6 xl:pr-3">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${sevStyle}`}
                            >
                              {entry.severity || "high"}
                            </span>
                            <span className="truncate max-w-full text-xs font-semibold text-[#0D1A3D]">
                              {ACTION_LABELS[entry.action] || entry.action}
                            </span>
                          </div>
                        </td>
                        <td className="px-1.5 py-3 align-middle text-xs xl:whitespace-nowrap xl:px-3 xl:py-4">
                          <p className="truncate font-semibold text-[#0D1A3D]">
                            {entry.actor?.name || "Admin"}
                          </p>
                          <p className="truncate text-[10.5px] text-[#64748B] xl:text-[11px]">
                            {entry.actor?.email || entry.actor?.role || "-"}
                          </p>
                          {entry.impersonatedUser?.email && (
                            <span className="mt-1 inline-flex max-w-full truncate rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-2 py-0.5 text-[10px] font-semibold text-[#6B572B]">
                              Acting as {entry.impersonatedUser.name || entry.impersonatedUser.email}
                            </span>
                          )}
                        </td>
                        <td className="px-1.5 py-3 align-middle text-xs xl:px-3 xl:py-4">
                          <p className="line-clamp-2 font-medium text-[#334155] xl:line-clamp-none">{entry.summary}</p>
                          {entry.target?.label && (
                            <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-[11px]">
                              {entry.target.type ? `${entry.target.type}: ` : ""}
                              {entry.target.label}
                            </p>
                          )}
                          {entry.ip && (
                            <p className="mt-0.5 truncate font-mono text-[10px] text-[#94A3B8] xl:hidden">
                              {entry.ip}{device ? ` · ${device}` : ""}
                            </p>
                          )}
                        </td>
                        <td className="hidden whitespace-nowrap px-3 py-3 align-middle text-xs xl:table-cell xl:py-4">
                          <p className="font-mono font-medium text-[#0D1A3D]">
                            {entry.ip || "-"}
                          </p>
                          {device && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">{device}</p>
                          )}
                        </td>
                        <td className="py-3 pl-1.5 pr-3 text-right align-middle text-xs xl:whitespace-nowrap xl:py-4 xl:pl-3 xl:pr-6">
                          <p className="font-medium text-[#0D1A3D]">
                            {formatDateTime(entry.createdAt)}
                          </p>
                          {entry.createdAt && (
                            <p className="mt-0.5 text-[11px] font-semibold text-[#8C6A1D]">
                              {formatRelativeTime(entry.createdAt)}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((entry) => {
                const sevStyle = SEVERITY_STYLE[entry.severity] || SEVERITY_STYLE.high;
                const device = describeBrowser(entry.userAgent);
                return (
                  <li key={entry.id || entry._id} className="space-y-2.5 bg-white p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${sevStyle}`}
                      >
                        {entry.severity || "high"}
                      </span>
                      <div className="text-right tabular-nums">
                        <p className="text-[11px] font-medium text-[#475569]">
                          {formatDateTime(entry.createdAt)}
                        </p>
                        {entry.createdAt && (
                          <p className="text-[10.5px] font-semibold text-[#8C6A1D]">
                            {formatRelativeTime(entry.createdAt)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                        {ACTION_LABELS[entry.action] || entry.action}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-[#475569]">{entry.summary}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#64748B]">
                      <span className="font-medium text-[#0D1A3D]">
                        {entry.actor?.name || entry.actor?.email || "Admin"}
                      </span>
                      <span className="font-mono">
                        {[entry.ip || "-", device].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3 text-xs text-[#5B6C84] tabular-nums sm:px-6">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{logs.length}</strong> events
              </span>
              <span className="text-[11px]">Admin-only · Up to 200 latest records</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
