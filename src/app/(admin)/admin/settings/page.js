"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Archive,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock3,
  Cloud,
  Copy,
  Database,
  Download,
  Globe,
  KeyRound,
  Landmark,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Server,
  ShieldCheck,
  Store,
  UserRound,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import {
  AccountAvatar,
  PasswordSecurityPanel,
  ProfileSettingsPanel,
  RoleTierCard,
  getRoleVisual,
} from "@/components/shared/ProfileSettingsPanels";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isAdmin = role === "admin";
  const liveApi = isApiConfigured();
  const roleMeta = getRoleVisual(role);

  const [activeTab, setActiveTab] = useState("profile");
  const [freshUser, setFreshUser] = useState(user);

  const [healthData, setHealthData] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [checking, setChecking] = useState(false);
  const [apiError, setApiError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [revalResult, setRevalResult] = useState(null);
  const [testingReval, setTestingReval] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [lastBackup, setLastBackup] = useState(null);

  const effectiveUser = freshUser || user;
  const hasPassword = effectiveUser?.hasPassword !== false;

  // Keep fresh /api/auth/me synced so avatar, role & hasPassword are always accurate.
  useEffect(() => {
    setFreshUser((prev) => (prev ? { ...prev, ...user } : user));
  }, [user]);

  useEffect(() => {
    if (!liveApi) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token || cancelled) return;
        const res = await commerceApi.getMe(token);
        if (!cancelled && res?.user) {
          setFreshUser(res.user);
          useSessionStore.setState({ user: res.user });
        }
      } catch {
        // Non-blocking
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [liveApi, getValidAccessToken]);

  // Honor ?tab= deep link (e.g. /admin/settings?tab=health or ?tab=security).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("tab");
    const allowed = isAdmin
      ? ["profile", "security", "health", "store"]
      : ["profile", "security"];
    if (requested && allowed.includes(requested)) {
      setActiveTab(requested);
    }
  }, [isAdmin]);

  const runHealthCheck = useCallback(async () => {
    if (!liveApi || !isAdmin) {
      setChecking(false);
      return;
    }
    setChecking(true);
    setApiError("");
    const start = performance.now();
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again as admin.");
      const res = await adminApi.getSystemHealth(token);
      setHealthData(res?.data || null);
      setLatencyMs(Math.round(performance.now() - start));
    } catch (err) {
      setApiError(err?.message || "Could not reach backend health endpoint.");
      setHealthData(null);
      setLatencyMs(null);
    } finally {
      setChecking(false);
    }
  }, [liveApi, isAdmin, getValidAccessToken]);

  // Run health check only when an admin opens Settings (keeps System Health live & fresh without slowing Staff).
  useEffect(() => {
    if (isAdmin && !healthData && !checking && activeTab === "health") {
      void runHealthCheck();
    }
  }, [isAdmin, activeTab, healthData, checking, runHealthCheck]);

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

  async function handleDownloadBackup() {
    if (!liveApi) {
      toast.error("API URL is not configured.");
      return;
    }
    setDownloadingBackup(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again as admin.");
      const { blob, filename, documentsCount, collectionsCount } =
        await adminApi.downloadDatabaseBackup(token);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      const kb = (blob.size / 1024).toFixed(1);
      const sizeLabel = blob.size >= 1048576 ? `${(blob.size / 1048576).toFixed(2)} MB` : `${kb} KB`;
      setLastBackup({
        filename,
        sizeLabel,
        documentsCount,
        collectionsCount,
        at: new Date().toISOString(),
      });
      setBackupOpen(false);
      toast.success(
        documentsCount > 0
          ? `Backup downloaded (${documentsCount} records · ${sizeLabel})`
          : `Backup downloaded (${sizeLabel})`
      );
    } catch (err) {
      toast.error(err?.message || "Could not download database backup.");
    } finally {
      setDownloadingBackup(false);
    }
  }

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
      desc: "Signed product galleries, distributor logos, avatars, and private receipts.",
      icon: Cloud,
      iconBox: "bg-sky-50 text-sky-700",
      status: !liveApi
        ? "Not configured"
        : checking
          ? "Checking"
          : services.cloudinary?.status || "Not configured",
      detail: services.cloudinary?.active
        ? "Server-side signed uploads enabled"
        : "Add CLOUDINARY_URL on backend",
      envKey: "CLOUDINARY_URL",
    },
    {
      id: "email",
      name: "Zoho CPaaS Email",
      desc: "Transactional verification codes, order updates, and distributor approvals.",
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
      detail: services.googleAuth?.active
        ? "Server OAuth client ID active"
        : "Add GOOGLE_CLIENT_ID on backend",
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
      detail: services.revalidation?.active
        ? "Instant storefront refresh active"
        : "Add REVALIDATE_SECRET on backend",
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

  const tabs = [
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "security", label: "Security & Password", icon: KeyRound },
    ...(isAdmin
      ? [
          { id: "health", label: "System Health", icon: Activity },
          { id: "store", label: "Store & Bank", icon: Store },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Settings"
        description={
          isAdmin
            ? "Manage your profile, password, store details, and live system health."
            : "Manage your profile photo, personal details, and account password."
        }
        actions={
          isAdmin && activeTab === "health" ? (
            <Button
              type="button"
              variant="outlineWhite"
              size="sm"
              shape="pill"
              disabled={checking || !liveApi}
              onClick={() => void runHealthCheck()}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              <RefreshCw className={`size-3.5 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>{checking ? "Checking..." : "Re-check health"}</span>
            </Button>
          ) : null
        }
      />

      {/* Signed-in Identity Summary Card */}
      <div className="relative overflow-hidden rounded-2xl border border-[#0D1A3D]/10 bg-gradient-to-r from-[#0D1A3D] via-[#132556] to-[#0D1A3D] p-5 text-white shadow-[0_14px_34px_-22px_rgba(13,26,61,0.55)] sm:p-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#EAD08B]/12 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <AccountAvatar
              user={effectiveUser}
              role={role}
              size="lg"
              ring
              className="size-16 sm:size-20 ring-[#C9A24B]/70 ring-offset-[#0D1A3D]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-lg font-semibold text-white sm:text-xl">
                  {effectiveUser?.name || roleMeta.label}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C9A24B]/20 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/45">
                  {roleMeta.shortLabel}
                </span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75">
                <span className="truncate">{effectiveUser?.email || "No email"}</span>
                {effectiveUser?.emailVerified && (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <BadgeCheck className="size-3.5" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAdmin && activeTab !== "health" && (
              <button
                type="button"
                onClick={() => setActiveTab("health")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/18"
              >
                <Activity className="size-3.5 text-[#EAD08B]" aria-hidden="true" />
                <span>View System Health</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Responsive Pill Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="no-scrollbar flex gap-2 overflow-x-auto overscroll-x-contain pb-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex h-10 shrink-0 cursor-pointer touch-manipulation items-center gap-2 rounded-full px-4 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform]",
                active
                  ? "bg-[#0D1A3D] text-white shadow-sm"
                  : "border border-[#E3EAF4] bg-white text-[#475569] hover:border-[#0D1A3D]/30 hover:text-[#0D1A3D]"
              )}
            >
              <Icon
                className={cn("size-3.5", active ? "text-[#EAD08B]" : "text-[#64748B]")}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Profile */}
      {activeTab === "profile" && (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ProfileSettingsPanel
              user={effectiveUser}
              role={role}
              onUserUpdated={(next) => setFreshUser(next)}
            />
          </div>
          <div className="lg:col-span-4">
            <RoleTierCard role={role} user={effectiveUser} />
          </div>
        </div>
      )}

      {/* TAB 2: Security & Password */}
      {activeTab === "security" && (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PasswordSecurityPanel
              hasPassword={hasPassword}
              onPasswordChanged={(next) => setFreshUser(next)}
            />
          </div>
          <div className="lg:col-span-4">
            <RoleTierCard role={role} user={effectiveUser} />
          </div>
        </div>
      )}

      {/* TAB 3: System Health (Admin only) */}
      {isAdmin && activeTab === "health" && (
        <div className="space-y-6">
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

          {/* 4 KPI Cards */}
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
              <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Connected &amp; ready</p>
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

          {/* Database Backup (ZIP) Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                  <Archive className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Database Backup (.zip)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Download all MongoDB collections as clean JSON files inside a single compressed ZIP archive.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={downloadingBackup || !liveApi}
                onClick={() => setBackupOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:opacity-50"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>{downloadingBackup ? "Preparing ZIP..." : "Download Database (.zip)"}</span>
              </button>
            </div>

            <div className="space-y-4 p-4 sm:p-6">
              {backupOpen && (
                <div className="rounded-xl border border-[#E6CFA0] bg-[#FEFBF3] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#8E6514]" aria-hidden="true" />
                      <div className="text-xs text-[#5E5238]">
                        <p className="font-semibold text-[#0D1A3D]">
                          Confirm database backup download
                        </p>
                        <p className="mt-0.5">
                          This ZIP contains customer orders, payments, and contact records. Password hashes and active login sessions are automatically excluded, and this export is recorded in the Audit Log.
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={downloadingBackup}
                        onClick={() => setBackupOpen(false)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#475569] hover:text-[#0D1A3D] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={downloadingBackup}
                        onClick={() => void handleDownloadBackup()}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        <span>{downloadingBackup ? "Exporting..." : "Confirm & Download"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5">
                  <p className="font-semibold text-[#0D1A3D]">15 Collections Included</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    Products, categories, collections, orders, payments, users, reviews, promotions, shipping, enquiries, alerts &amp; logs.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5">
                  <p className="font-semibold text-[#0D1A3D]">Secrets Redacted</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    Password hashes, verification/reset tokens, and active login sessions are automatically stripped before export.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-3.5">
                  <p className="font-semibold text-[#0D1A3D]">Audit Logged</p>
                  <p className="mt-1 leading-relaxed text-[#64748B]">
                    {lastBackup
                      ? `Last export: ${lastBackup.filename} (${lastBackup.sizeLabel}).`
                      : "Admin-only (max 5 downloads / 15 min). Includes manifest.json for mongoimport."}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Site Config & Revalidation Match Check */}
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
              Integrations &amp; Health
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
        </div>
      )}

      {/* TAB 4: Store Profile & Official Bank Account (Admin only) */}
      {isAdmin && activeTab === "store" && (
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
                <dd className="font-semibold text-[#0D1A3D]">
                  {STORE_INFO.phones.map((p) => p.display).join(" · ")}
                </dd>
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
                  <span>Shop</span>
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
      )}
    </div>
  );
}
