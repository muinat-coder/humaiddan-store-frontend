"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  Cloud,
  Copy,
  Database,
  Globe,
  Landmark,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Server,
  ShieldCheck,
  Store,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

function formatUptime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h`;
}

function HealthBadge({ status }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === "Not configured") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FEF8EA] px-2.5 py-1 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
        <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        Not configured
      </span>
    );
  }
  if (status === "Checking") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
        Checking...
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
      <span className="size-1.5 rounded-full bg-rose-500" aria-hidden="true" />
      {status || "Degraded"}
    </span>
  );
}

export default function AdminSettingsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [healthData, setHealthData] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [checking, setChecking] = useState(liveApi);
  const [apiError, setApiError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [revalResult, setRevalResult] = useState(null);
  const [testingReval, setTestingReval] = useState(false);

  async function handleTestRevalidation() {
    if (!liveApi) {
      toast.error("API URL is not configured.");
      return;
    }
    setTestingReval(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again as admin.");
      const res = await adminApi.testRevalidation(token);
      const result = res?.data || null;
      setRevalResult(result);
      if (result?.matched) {
        toast.success("Revalidation secrets match!");
      } else {
        toast.error(result?.message || "Revalidation check failed.");
      }
    } catch (err) {
      const msg = err?.message || "Could not run revalidation check.";
      setRevalResult({
        matched: false,
        status: "Error",
        message: msg,
        checkedAt: new Date().toISOString(),
      });
      toast.error(msg);
    } finally {
      setTestingReval(false);
    }
  }

  const runHealthCheck = useCallback(async () => {
    if (!liveApi) {
      setChecking(false);
      return;
    }
    setChecking(true);
    setApiError("");
    const start = performance.now();
    try {
      const token = await getValidAccessToken();
      if (token) {
        const res = await adminApi.getSystemHealth(token);
        setHealthData(res?.data || null);
      } else {
        const readyRes = await fetch(`${API_BASE}/health/ready`).then((r) =>
          r.json().catch(() => ({}))
        );
        setHealthData({
          environment: "unknown",
          uptimeSeconds: 0,
          services: {
            api: { configured: true, active: Boolean(readyRes?.ok), status: readyRes?.ok ? "Active" : "Degraded" },
            database: {
              configured: true,
              active: readyRes?.db === "connected",
              status: readyRes?.db === "connected" ? "Active" : "Degraded",
            },
          },
        });
      }
      setLatencyMs(Math.round(performance.now() - start));
    } catch (err) {
      setApiError(err?.message || "Could not reach backend health endpoint.");
      setHealthData(null);
      setLatencyMs(null);
    } finally {
      setChecking(false);
    }
  }, [liveApi, getValidAccessToken]);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  async function copyText(value, key) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopiedKey((k) => (k === key ? "" : k)), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  }

  const services = healthData?.services || {};

  const integrations = [
    {
      id: "api",
      name: "Express API Server",
      desc: liveApi ? API_BASE : "NEXT_PUBLIC_API_URL is not set on frontend.",
      icon: Server,
      iconBox: "bg-[#EEF2FA] text-[#0D1A3D]",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : healthData
            ? "Active"
            : "Degraded",
      detail: latencyMs != null && healthData ? `${latencyMs} ms response` : "",
      envKey: "NEXT_PUBLIC_API_URL",
    },
    {
      id: "database",
      name: "MongoDB Database",
      desc: "Primary store for catalog, orders, distributors, reviews, and sessions.",
      icon: Database,
      iconBox: "bg-emerald-50 text-emerald-700",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.database?.status || "Degraded",
      detail: services.database?.detail ? `State: ${services.database.detail}` : "",
      envKey: "MONGODB_URI",
    },
    {
      id: "cloudinary",
      name: "Cloudinary Media",
      desc: "Signed product galleries, distributor logos, and private transfer receipts.",
      icon: Cloud,
      iconBox: "bg-sky-50 text-sky-700",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.cloudinary?.status || "Not configured",
      detail: services.cloudinary?.active ? "Server-side signed uploads enabled" : "Add CLOUDINARY_URL on backend",
      envKey: "CLOUDINARY_URL",
    },
    {
      id: "email",
      name: "Zoho CPaaS Email",
      desc: "Transactional verification codes, order updates, and distributor approval emails.",
      icon: Mail,
      iconBox: "bg-violet-50 text-violet-700",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.email?.status || "Not configured",
      detail: services.email?.active ? "Live email delivery configured" : "Add ZOHO_CPAAS_KEY on backend",
      envKey: "ZOHO_CPAAS_KEY",
    },
    {
      id: "google",
      name: "Google Sign-In",
      desc: "OAuth identity verification for instant verified Google accounts.",
      icon: ShieldCheck,
      iconBox: "bg-[#FEF8EA] text-[#8E6514]",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.googleAuth?.status || "Not configured",
      detail: services.googleAuth?.active ? "Server OAuth client ID active" : "Add GOOGLE_CLIENT_ID on backend",
      envKey: "GOOGLE_CLIENT_ID",
    },
    {
      id: "revalidation",
      name: "ISR Storefront Refresh",
      desc: "Automatic cache invalidation whenever products, reviews, or categories change.",
      icon: Zap,
      iconBox: "bg-amber-50 text-amber-700",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.revalidation?.status || "Not configured",
      detail: services.revalidation?.active ? "Instant storefront refresh active" : "Add REVALIDATE_SECRET on backend",
      envKey: "REVALIDATE_SECRET",
    },
  ];

  const activeCount = integrations.filter((i) => i.status === "Active").length;
  const unconfiguredCount = integrations.filter((i) => i.status === "Not configured").length;
  const degradedCount = integrations.filter((i) => i.status === "Degraded").length;

  const overallTone =
    degradedCount > 0
      ? "border-rose-200 bg-rose-50/80 text-rose-900"
      : unconfiguredCount > 0
        ? "border-[#E6CFA0] bg-[#FEFBF3] text-[#6B5D42]"
        : "border-emerald-200 bg-emerald-50/80 text-emerald-950";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings & System Health"
        description="Live backend integration checks, store profile, and bank transfer details for Humaiddan Stores."
        actions={
          <Button
            type="button"
            variant="outlineWhite"
            size="sm"
            shape="pill"
            disabled={checking || !liveApi}
            onClick={runHealthCheck}
            className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
          >
            <RefreshCw className={`size-3.5 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{checking ? "Checking..." : "Re-check health"}</span>
          </Button>
        }
      />

      {/* Overall System Banner */}
      <div className={`relative overflow-hidden rounded-2xl border p-5 ${overallTone}`}>
        <span
          aria-hidden="true"
          className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${
            degradedCount > 0 ? "bg-rose-500" : unconfiguredCount > 0 ? "bg-amber-500" : "bg-emerald-500"
          }`}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 pl-2">
          <div className="flex items-start gap-3">
            {degradedCount > 0 || unconfiguredCount > 0 ? (
              <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden="true" />
            )}
            <div>
              <p className="font-display text-base font-semibold">
                {checking
                  ? "Checking live integrations..."
                  : degradedCount > 0
                    ? `${degradedCount} service${degradedCount === 1 ? "" : "s"} need attention`
                    : unconfiguredCount > 0
                      ? `${activeCount} active, ${unconfiguredCount} not configured`
                      : "All systems operational"}
              </p>
              <p className="mt-0.5 text-xs opacity-80">
                {apiError
                  ? apiError
                  : healthData
                    ? `Backend verified at ${new Date(healthData.timestamp).toLocaleTimeString("en-NG")} (${healthData.nodeVersion || "Node"}).`
                    : "Connect NEXT_PUBLIC_API_URL to run live server-side checks."}
              </p>
            </div>
          </div>
          {latencyMs != null && (
            <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#0D1A3D] ring-1 ring-inset ring-black/10 tabular-nums">
              {latencyMs} ms ping
            </span>
          )}
        </div>
      </div>

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Active Services</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {activeCount}
            <span className="ml-1 font-sans text-xs font-medium text-[#64748B]">
              / {integrations.length}
            </span>
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Connected & ready</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Not Configured</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <AlertTriangle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {unconfiguredCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Missing env keys</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">API Uptime</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Clock3 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {healthData ? formatUptime(healthData.uptimeSeconds) : "-"}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Current dyno session</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Environment</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Globe className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-xl font-semibold capitalize leading-none tracking-[-0.02em] text-[#0D1A3D]">
            {healthData?.environment || (liveApi ? "Connecting" : "Offline")}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {healthData?.allowedOriginsCount
              ? `${healthData.allowedOriginsCount} CORS origin${healthData.allowedOriginsCount === 1 ? "" : "s"}`
              : "Runtime mode"}
          </p>
        </div>
      </div>

      {/* Integrations Grid */}
      <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
              Site Configuration &amp; Revalidation Match Check
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Verify that Heroku and Vercel share the exact same REVALIDATE_SECRET, CORS origins, and frontend keys.
            </p>
          </div>
          <Button
            type="button"
            variant="outlineWhite"
            size="sm"
            shape="pill"
            disabled={testingReval || !liveApi}
            onClick={() => void handleTestRevalidation()}
            className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
          >
            <Zap className={`size-3.5 ${testingReval ? "animate-pulse" : ""}`} aria-hidden="true" />
            <span>{testingReval ? "Testing..." : "Test Revalidate Match"}</span>
          </Button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {revalResult && (
            <div
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                revalResult.matched
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-950"
                  : "border-rose-200 bg-rose-50/80 text-rose-900"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {revalResult.matched ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold">
                    Revalidation check: {revalResult.status}
                    {revalResult.statusCode ? ` (HTTP ${revalResult.statusCode})` : ""}
                  </p>
                  <p className="mt-0.5 opacity-90">{revalResult.message}</p>
                </div>
              </div>
              {revalResult.checkedAt && (
                <span className="shrink-0 font-mono text-[10.5px] opacity-75">
                  {new Date(revalResult.checkedAt).toLocaleTimeString("en-NG")}
                </span>
              )}
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-4 text-xs">
              <p className="font-semibold text-[#0D1A3D]">Revalidation Webhook URL</p>
              <p className="mt-1 break-all font-mono text-[11px] text-[#475569]">
                {healthData?.revalidateUrl || "Not set (requires REVALIDATE_SECRET + CLIENT_URL)"}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-4 text-xs">
              <p className="font-semibold text-[#0D1A3D]">Session Cookies &amp; Sender</p>
              <p className="mt-1 text-[#475569]">
                SameSite:{" "}
                <span className="font-mono font-semibold text-[#0D1A3D]">
                  {healthData?.cookieSameSite || "-"}
                </span>{" "}
                · Secure:{" "}
                <span className="font-mono font-semibold text-[#0D1A3D]">
                  {healthData?.cookieSecure === undefined
                    ? "-"
                    : String(healthData.cookieSecure)}
                </span>{" "}
                · From:{" "}
                <span className="font-mono text-[#0D1A3D]">
                  {healthData?.emailFromAddress || STORE_INFO.email}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-4 text-xs md:col-span-2">
              <p className="font-semibold text-[#0D1A3D]">Allowed CORS Origins (Backend)</p>
              {Array.isArray(healthData?.allowedOrigins) && healthData.allowedOrigins.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {healthData.allowedOrigins.map((origin) => (
                    <span
                      key={origin}
                      className="rounded-full border border-[#DCE3EE] bg-white px-2.5 py-1 font-mono text-[11px] text-[#0D1A3D]"
                    >
                      {origin}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[#64748B]">Connect backend to inspect allowed origins.</p>
              )}
            </div>
          </div>

          {/* Frontend Public Env Flags */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                key: "NEXT_PUBLIC_API_URL",
                ok: Boolean(process.env.NEXT_PUBLIC_API_URL),
                value: process.env.NEXT_PUBLIC_API_URL || "Unset",
              },
              {
                key: "NEXT_PUBLIC_SITE_URL",
                ok: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
                value: process.env.NEXT_PUBLIC_SITE_URL || "Unset",
              },
              {
                key: "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME",
                ok: Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME),
                value: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "Unset",
              },
              {
                key: "NEXT_PUBLIC_GA_MEASUREMENT_ID",
                ok: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
                value: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "Unset",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex flex-col justify-between gap-1.5 rounded-xl border border-[#E5EBF3] bg-white p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[10px] font-semibold text-[#5B6C84]">
                    {item.key.replace("NEXT_PUBLIC_", "")}
                  </span>
                  <span
                    className={`size-2 shrink-0 rounded-full ${
                      item.ok ? "bg-emerald-500" : "bg-amber-400"
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p className="truncate text-[11px] font-medium text-[#0D1A3D]" title={item.value}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
          Integrations & Health
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {integrations.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.iconBox}`}
                    >
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <HealthBadge status={item.status} />
                  </div>
                  <h3 className="mt-4 font-display text-sm font-semibold text-[#0D1A3D]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EEF2F7] pt-3 text-[11px]">
                  <span className="truncate font-mono text-[#64748B]">{item.envKey}</span>
                  {item.detail && (
                    <span className="shrink-0 font-semibold text-[#334155]">
                      {item.detail}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Store Profile & Bank Details */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <Store className="size-4 text-[#0D1A3D]" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">Store Profile</h2>
          </div>
          <dl className="divide-y divide-[#F0F4F9] text-xs">
            <div className="flex items-center justify-between gap-3 px-6 py-3.5">
              <dt className="text-[#64748B]">Store Name</dt>
              <dd className="font-semibold text-[#0D1A3D]">{STORE_INFO.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-6 py-3.5">
              <dt className="flex items-center gap-1.5 text-[#64748B]">
                <Mail className="size-3.5" aria-hidden="true" />
                <span>Support Email</span>
              </dt>
              <dd className="font-semibold text-[#0D1A3D]">{STORE_INFO.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-6 py-3.5">
              <dt className="flex items-center gap-1.5 text-[#64748B]">
                <Phone className="size-3.5" aria-hidden="true" />
                <span>Phone / WhatsApp</span>
              </dt>
              <dd className="font-semibold text-[#0D1A3D]">{STORE_INFO.phone}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-6 py-3.5">
              <dt className="flex items-center gap-1.5 text-[#64748B]">
                <Clock3 className="size-3.5" aria-hidden="true" />
                <span>Business Hours</span>
              </dt>
              <dd className="font-semibold text-[#0D1A3D]">Mon-Fri, 9:00 AM-6:00 PM WAT</dd>
            </div>
            <div className="flex items-start justify-between gap-3 px-6 py-3.5">
              <dt className="flex shrink-0 items-center gap-1.5 text-[#64748B]">
                <MapPin className="size-3.5" aria-hidden="true" />
                <span>Warehouse</span>
              </dt>
              <dd className="text-right font-semibold text-[#0D1A3D]">{STORE_INFO.address}</dd>
            </div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
            <Landmark className="size-4 text-[#8E6514]" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
              Official Bank Account
            </h2>
          </div>
          <div className="space-y-4 p-4 sm:p-6">
            <div className="rounded-xl border border-[#E6CFA0] bg-[#FEFBF3] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8E6514]">
                {STORE_INFO.bankAccount.bankName}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="font-mono text-2xl font-bold tracking-[0.04em] text-[#0D1A3D] tabular-nums">
                  {STORE_INFO.bankAccount.accountNumber}
                </p>
                <button
                  type="button"
                  onClick={() => copyText(STORE_INFO.bankAccount.accountNumber, "bank")}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#E6CFA0] bg-white px-3 text-xs font-semibold text-[#8E6514] hover:bg-[#FDF2D6]"
                >
                  {copiedKey === "bank" ? (
                    <>
                      <Check className="size-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-xs font-semibold text-[#334155]">
                Account Name: {STORE_INFO.bankAccount.accountName}
              </p>
            </div>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Store contact and bank account details are sourced from{" "}
              <code className="rounded bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[#0D1A3D]">
                src/lib/constants.js
              </code>{" "}
              so Checkout, Contact, and WhatsApp links stay strictly consistent.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
