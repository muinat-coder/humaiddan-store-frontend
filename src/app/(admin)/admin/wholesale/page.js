"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  BadgeCheck,
  Building2,
  ChevronRight,
  Clock3,
  Crown,
  ExternalLink,
  EyeOff,
  Handshake,
  MapPin,
  Plus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { KpiHintSkeleton, KpiValueSkeleton } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { AddDistributorModal } from "@/components/admin/AddDistributorModal";
import { ConfirmRoleChangeModal } from "@/components/admin/ConfirmRoleChangeModal";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "D";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeWholesaleApp(app) {
  if (app._id) {
    return {
      id: app._id,
      businessName: app.businessName || "",
      applicantName: app.contactName || "",
      email: (app.email || "").toLowerCase(),
      phone: app.phone || app.whatsapp || "",
      businessType: app.channel || "Distributor",
      address: app.businessAddress || "",
      city: app.city || "",
      state: app.state || "",
      monthlyVolume: app.monthlyBudget || "",
      assignedGroup: app.status === "Approved" ? app.assignedTier : null,
      status: app.status || "Pending",
      requestType: app.requestType || "new_distributor",
      createdAt: app.createdAt || null,
    };
  }
  return {
    ...app,
    email: (app.email || "").toLowerCase(),
    phone: app.phone || "",
    address: app.address || "",
    monthlyVolume: app.monthlyVolume && app.monthlyVolume !== "-" ? app.monthlyVolume : "",
    createdAt: app.createdAt || null,
  };
}

function RowStatusBadge({ row }) {
  if (row.hasPendingUpgrade && row.kind === "distributor") {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FEF8EA] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#8E6514] ring-1 ring-inset ring-[#DFBE70]">
          <Crown className="size-3 shrink-0 text-[#8E6514]" strokeWidth={2.1} aria-hidden="true" />
          <span>Upgrade requested</span>
        </span>
        <span className="pl-1 text-[10.5px] font-medium text-[#8E6514]">
          Pending review · Approved
        </span>
      </div>
    );
  }
  if (row.kind === "application") {
    if (row.appStatus === "Pending") {
      const isUpgrade = row.requestType === "premium_upgrade";
      return (
        <div className="flex flex-col items-start gap-1">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none ring-1 ring-inset ${
              isUpgrade
                ? "bg-[#FEF8EA] text-[#8E6514] ring-[#DFBE70]"
                : "bg-sky-50 text-sky-800 ring-sky-200"
            }`}
          >
            {isUpgrade ? (
              <Crown className="size-3 shrink-0 text-[#8E6514]" strokeWidth={2.1} aria-hidden="true" />
            ) : (
              <Building2 className="size-3 shrink-0 text-sky-600" strokeWidth={2.1} aria-hidden="true" />
            )}
            <span>{isUpgrade ? "Upgrade request" : "Application"}</span>
          </span>
          <span
            className={`pl-1 text-[10.5px] font-medium ${
              isUpgrade ? "text-[#8E6514]" : "text-sky-700/90"
            }`}
          >
            Pending review
          </span>
        </div>
      );
    }
    if (row.appStatus === "Rejected") {
      return (
        <div className="flex flex-col items-start gap-1">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-rose-700 ring-1 ring-inset ring-rose-200/90">
            <XCircle className="size-3 shrink-0 text-rose-500" strokeWidth={2.1} aria-hidden="true" />
            <span>Rejected</span>
          </span>
          <span className="pl-1 text-[10.5px] font-medium text-rose-600/85">
            Application declined
          </span>
        </div>
      );
    }
    const isPrem = row.assignedTier === "premium_wholesale" || row.assignedTier === "Premium Distributor";
    if (isPrem) {
      return (
        <div className="flex flex-col items-start gap-1">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0D1A3D] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/45">
            <Crown className="size-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
            <span>Premium Wholesale</span>
          </span>
          <span className="pl-1 text-[10.5px] font-medium text-[#8E6514]">
            App approved
          </span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <BadgeCheck className="size-3 shrink-0 text-emerald-600" strokeWidth={2.1} aria-hidden="true" />
          <span>Approved</span>
        </span>
        <span className="pl-1 text-[10.5px] font-medium text-emerald-700/90">
          App approved
        </span>
      </div>
    );
  }

  if (row.role === "premium_wholesale") {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0D1A3D] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/45">
          <Crown className="size-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
          <span>Premium Wholesale</span>
        </span>
        <span className="pl-1 text-[10.5px] font-medium text-[#8E6514]">
          Live · Priority tier
        </span>
      </div>
    );
  }
  if (row.role === "wholesale") {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <BadgeCheck className="size-3 shrink-0 text-emerald-600" strokeWidth={2.1} aria-hidden="true" />
          <span>Approved</span>
        </span>
        <span className="pl-1 text-[10.5px] font-medium text-emerald-700/90">
          Live in directory
        </span>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-amber-800 ring-1 ring-inset ring-amber-200/90">
        <Clock3 className="size-3 shrink-0 text-amber-600" strokeWidth={2.1} aria-hidden="true" />
        <span>Unapproved</span>
      </span>
      <span className="pl-1 text-[10.5px] font-medium text-[#9A7A2E]">
        {row.hasPendingApp ? "Hidden · Pending app" : "Hidden · Applicant"}
      </span>
    </div>
  );
}

const SORT_PRIORITY = {
  application_pending: 0,
  premium: 1,
  approved: 2,
  unapproved: 3,
  application_rejected: 4,
};

export default function AdminDistributorManagementPage() {
  const { wholesaleApps: mockApps, updateWholesaleApplication } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [distributors, setDistributors] = useState([]);
  const [apps, setApps] = useState(liveApi ? [] : (mockApps || []).map(normalizeWholesaleApp));
  const [loading, setLoading] = useState(liveApi);
  const [filter, setFilter] = useState("all"); // "all" | "premium" | "approved" | "unapproved" | "applications"

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("filter");
    if (param && ["all", "premium", "approved", "unapproved", "applications", "upgrades"].includes(param)) {
      setFilter(param);
    }
  }, []);
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [pendingChange, setPendingChange] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const [distRes, appsRes] = await Promise.all([
          adminApi.getDistributors(token).catch(() => ({ data: [] })),
          adminApi.getWholesaleApps(token).catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        setDistributors(distRes?.data || []);
        setApps((appsRes?.data || []).map(normalizeWholesaleApp));
      } catch (err) {
        if (active) toast.error(err.message || "Could not load distributors.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function confirmRoleChange() {
    if (!pendingChange) return;
    const { distributor, nextRole } = pendingChange;
    setUpdatingId(distributor.id);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(distributor.id, nextRole, token);
      setDistributors((prev) =>
        prev.map((d) => (d.id === distributor.id ? { ...d, role: nextRole } : d))
      );
      const labels = {
        wholesale_applicant: "hidden from directory (moved to Unapproved / Applicant)",
        wholesale: "approved as Standard Distributor",
        premium_wholesale: "upgraded to Premium Wholesale Distributor",
      };
      toast.success(
        `${distributor.businessName || distributor.name} ${labels[nextRole] || "updated"}.`
      );
      setPendingChange(null);
    } catch (err) {
      toast.error(err.message || "Could not update distributor status.");
    } finally {
      setUpdatingId("");
    }
  }

  async function handleReviewApp(app, status, assignedTier = "wholesale") {
    const key = `app-${app.id}`;
    setUpdatingId(key);
    if (!liveApi) {
      updateWholesaleApplication(
        app.id,
        status,
        status === "Approved"
          ? assignedTier === "premium_wholesale"
            ? "Premium Distributor"
            : "Distributor"
          : null
      );
      setApps((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status,
                assignedGroup:
                  status === "Approved"
                    ? assignedTier === "premium_wholesale"
                      ? "Premium Distributor"
                      : "Distributor"
                    : null,
              }
            : a
        )
      );
      setUpdatingId("");
      toast.success(`${app.businessName || app.applicantName} ${status.toLowerCase()}`);
      return;
    }

    try {
      const token = await getValidAccessToken();
      await adminApi.reviewWholesaleApp(
        app.id,
        { status, ...(status === "Approved" ? { assignedTier } : {}) },
        token
      );
      setApps((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? { ...a, status, assignedGroup: status === "Approved" ? assignedTier : null }
            : a
        )
      );
      if (status === "Approved") {
        // Refresh distributors in case approving this app promoted an existing user account.
        const distRes = await adminApi.getDistributors(token).catch(() => null);
        if (distRes?.data) setDistributors(distRes.data);
      }
      toast.success(`${app.businessName || app.applicantName} ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update application.");
    } finally {
      setUpdatingId("");
    }
  }

  // Merge Distributors and WholesaleApplications into one de-duplicated list
  const unifiedRows = useMemo(() => {
    const appByEmail = new Map();
    for (const app of apps) {
      const emailKey = (app.email || "").trim().toLowerCase();
      if (!emailKey) continue;
      const existing = appByEmail.get(emailKey);
      // Prefer a Pending app over an older processed one, otherwise keep newest.
      if (!existing || (app.status === "Pending" && existing.status !== "Pending")) {
        appByEmail.set(emailKey, app);
      }
    }

    const matchedEmails = new Set();
    const rows = [];

    for (const d of distributors) {
      const emailKey = (d.email || "").trim().toLowerCase();
      const linkedApp = emailKey ? appByEmail.get(emailKey) || null : null;
      if (emailKey) matchedEmails.add(emailKey);

      const isPremium = d.role === "premium_wholesale";
      const isApproved = d.role === "wholesale" || isPremium;
      const sortKey = isPremium ? "premium" : isApproved ? "approved" : "unapproved";

      rows.push({
        rowKey: `dist-${d.id}`,
        kind: "distributor",
        id: d.id,
        role: d.role,
        isPremium,
        isApproved,
        sortKey,
        title: d.businessName || d.name,
        subtitle: [d.name, d.email].filter(Boolean).join(" · "),
        logoUrl: d.logoUrl || "",
        city: d.businessCity || linkedApp?.city || "",
        state: d.businessState || linkedApp?.state || "",
        address: d.businessAddress || linkedApp?.address || "",
        phone: d.phone || linkedApp?.phone || "",
        email: d.email || "",
        ordersCount: d.ordersCount || 0,
        totalSpend: d.totalSpend || 0,
        monthlyVolume: linkedApp?.monthlyVolume || "",
        channel: linkedApp?.businessType || "",
        hasPendingApp: linkedApp?.status === "Pending",
        hasPendingUpgrade:
          linkedApp?.status === "Pending" && linkedApp?.requestType === "premium_upgrade",
        hasPendingNewApp:
          linkedApp?.status === "Pending" && linkedApp?.requestType !== "premium_upgrade",
        linkedApp,
        href: `/admin/customers/${d.id}`,
        createdAt: d.createdAt || linkedApp?.createdAt || null,
        rawDistributor: d,
      });
    }

    for (const app of apps) {
      const emailKey = (app.email || "").trim().toLowerCase();
      if (emailKey && matchedEmails.has(emailKey)) continue;

      const isPending = app.status === "Pending";
      const isApprovedApp = app.status === "Approved";
      const isPremApp =
        isApprovedApp &&
        (app.assignedGroup === "premium_wholesale" ||
          app.assignedGroup === "Premium Distributor");

      let sortKey = "application_pending";
      if (isApprovedApp) sortKey = isPremApp ? "premium" : "approved";
      else if (app.status === "Rejected") sortKey = "application_rejected";

      rows.push({
        rowKey: `app-${app.id}`,
        kind: "application",
        id: app.id,
        appStatus: app.status,
        assignedTier: app.assignedGroup,
        isPremium: isPremApp,
        isApproved: isApprovedApp,
        sortKey,
        title: app.businessName || app.applicantName,
        subtitle: [app.applicantName, app.businessType, app.email].filter(Boolean).join(" · "),
        logoUrl: "",
        city: app.city || "",
        state: app.state || "",
        address: app.address || "",
        phone: app.phone || "",
        email: app.email || "",
        ordersCount: 0,
        totalSpend: 0,
        monthlyVolume: app.monthlyVolume || "",
        channel: app.businessType || "",
        hasPendingApp: isPending,
        hasPendingUpgrade: isPending && app.requestType === "premium_upgrade",
        hasPendingNewApp: isPending && app.requestType !== "premium_upgrade",
        requestType: app.requestType || "new_distributor",
        linkedApp: app,
        href: `/admin/wholesale/${app.id}`,
        createdAt: app.createdAt || null,
        rawApp: app,
      });
    }

    rows.sort((a, b) => {
      const pa = SORT_PRIORITY[a.sortKey] ?? 9;
      const pb = SORT_PRIORITY[b.sortKey] ?? 9;
      if (pa !== pb) return pa - pb;
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

    return rows;
  }, [distributors, apps]);

  const counts = useMemo(() => {
    let premium = 0;
    let approved = 0;
    let unapproved = 0;
    let pendingApps = 0;
    let pendingUpgrades = 0;
    let pendingNewApps = 0;

    for (const r of unifiedRows) {
      if (r.kind === "distributor") {
        if (r.role === "premium_wholesale") premium += 1;
        else if (r.role === "wholesale") approved += 1;
        else unapproved += 1;
      } else if (r.isApproved) {
        if (r.isPremium) premium += 1;
        else approved += 1;
      }
      if (r.hasPendingApp) pendingApps += 1;
      if (r.hasPendingUpgrade) pendingUpgrades += 1;
      if (r.hasPendingNewApp) pendingNewApps += 1;
    }

    return {
      all: unifiedRows.length,
      premium,
      approved,
      unapproved,
      pendingApps,
      pendingUpgrades,
      pendingNewApps,
      totalApps: apps.length,
    };
  }, [unifiedRows, apps.length]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unifiedRows.filter((r) => {
      if (filter === "premium" && !r.isPremium) return false;
      if (filter === "approved" && !(r.isApproved && !r.isPremium)) return false;
      if (filter === "unapproved" && !(r.kind === "distributor" && !r.isApproved)) return false;
      if (filter === "applications" && !r.hasPendingNewApp) return false;
      if (filter === "upgrades" && !r.hasPendingUpgrade) return false;

      if (q) {
        const hay = `${r.title} ${r.subtitle} ${r.phone} ${r.state} ${r.city} ${r.address} ${r.channel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unifiedRows, filter, query]);

  const hasFilters = filter !== "all" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
            Distributor Management
          </h1>
          <p className="mt-1 text-[13.5px] leading-relaxed text-gray-500">
            Review applications, approve distributors, upgrade to Premium Wholesale, or manage directory access in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/distributors"
            target="_blank"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
          >
            <span>View public directory</span>
            <ExternalLink className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-10 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors active:scale-[0.98] hover:bg-[#16285A]"
          >
            <Plus className="size-3.5" />
            <span>Add Distributor</span>
          </button>
        </div>
      </div>

      {/* Pending Alerts Strip for Upgrade Requests & New Applications */}
      {!loading && (counts.pendingUpgrades > 0 || counts.pendingNewApps > 0) && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-[#E6CFA0] bg-gradient-to-r from-[#FEFBF3] via-white to-[#F4F8FD] p-4 shadow-[0_1px_3px_rgba(142,101,20,0.05)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
              <Crown className="size-4" strokeWidth={2} />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-[#0D1A3D]">
                Action needed:{" "}
                {[
                  counts.pendingUpgrades > 0
                    ? `${counts.pendingUpgrades} premium ${counts.pendingUpgrades === 1 ? "upgrade" : "upgrades"}`
                    : "",
                  counts.pendingNewApps > 0
                    ? `${counts.pendingNewApps} new ${counts.pendingNewApps === 1 ? "application" : "applications"}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" & ")}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Review requests below to approve distributors or activate Premium Wholesale pricing.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {counts.pendingUpgrades > 0 && (
              <button
                type="button"
                onClick={() => setFilter("upgrades")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-[#EAD08B] hover:bg-[#162857]"
              >
                <Crown className="size-3.5" />
                <span>Upgrade requests ({counts.pendingUpgrades})</span>
              </button>
            )}
            {counts.pendingNewApps > 0 && (
              <button
                type="button"
                onClick={() => setFilter("applications")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-4 text-xs font-semibold text-sky-800 hover:bg-sky-100"
              >
                <Building2 className="size-3.5" />
                <span>New applications ({counts.pendingNewApps})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 5 Clickable KPI Cards (includes Applications) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`cursor-pointer rounded-2xl border bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#0D1A3D]/40 ${
            filter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/12"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium text-[#5B6C84]">All</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#EEF2FB] text-[#22417E]">
              <Users className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums">
            {loading ? <KpiValueSkeleton /> : counts.all}
          </p>
          <p className="mt-2 text-[11.5px] text-[#64748B]">
            {loading ? <KpiHintSkeleton /> : `${counts.approved + counts.premium} live in directory`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "premium" ? "all" : "premium")}
          className={`cursor-pointer rounded-2xl border bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-[#C9A24B] ${
            filter === "premium"
              ? "border-[#0D1A3D] ring-2 ring-[#C9A24B]/40"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium text-[#5B6C84]">Premium</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
              <Crown className="size-4" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums">
            {loading ? <KpiValueSkeleton /> : counts.premium}
          </p>
          <p className="mt-2 text-[11.5px] text-[#8E6514]">Priority wholesale</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "approved" ? "all" : "approved")}
          className={`cursor-pointer rounded-2xl border bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-emerald-400 ${
            filter === "approved"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium text-[#5B6C84]">Approved</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BadgeCheck className="size-4" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums">
            {loading ? <KpiValueSkeleton /> : counts.approved}
          </p>
          <p className="mt-2 text-[11.5px] text-[#64748B]">Standard partners</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "unapproved" ? "all" : "unapproved")}
          className={`cursor-pointer rounded-2xl border bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-amber-400 ${
            filter === "unapproved"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium text-[#5B6C84]">Unapproved</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Clock3 className="size-4" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums">
            {loading ? <KpiValueSkeleton /> : counts.unapproved}
          </p>
          <p className="mt-2 text-[11.5px] text-[#64748B]">Hidden applicants</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "applications" ? "all" : "applications")}
          className={`col-span-2 cursor-pointer rounded-2xl border bg-white p-4.5 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] hover:border-sky-400 sm:col-span-1 ${
            filter === "applications"
              ? "border-sky-600 ring-2 ring-sky-500/20"
              : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium text-[#5B6C84]">Applications</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Building2 className="size-4" strokeWidth={1.9} />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums">
            {loading ? <KpiValueSkeleton /> : counts.pendingApps}
          </p>
          <p className="mt-2 text-[11.5px] text-[#64748B]">
            {loading ? (
              <KpiHintSkeleton />
            ) : counts.pendingApps > 0 ? (
              `Pending · ${counts.totalApps} submitted`
            ) : (
              `${counts.totalApps} submitted total`
            )}
          </p>
        </button>
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter distributors and applications"
        tabAriaLabel="Distributor status"
        loading={loading}
        activeTab={filter}
        onTabChange={setFilter}
        tabs={[
          { id: "all", label: "All", count: counts.all, dot: null },
          { id: "upgrades", label: "Upgrade Requests", count: counts.pendingUpgrades, dot: "bg-[#C9A24B]" },
          { id: "applications", label: "Applications", count: counts.pendingNewApps, dot: "bg-sky-500" },
          { id: "premium", label: "Premium Wholesale", count: counts.premium, dot: "bg-[#0D1A3D]" },
          { id: "approved", label: "Approved", count: counts.approved, dot: "bg-emerald-500" },
          { id: "unapproved", label: "Unapproved", count: counts.unapproved, dot: "bg-amber-500" },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search business, owner, or state"
        searchAriaLabel="Search distributors"
        summary={
          loading ? (
            "Loading distributors…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filteredRows.length}</span>{" "}
              {filteredRows.length === 1 ? "record" : "records"}
            </>
          )
        }
        chips={[
          filter !== "all" && {
            key: "filter",
            label:
              filter === "upgrades"
                ? "Upgrade Requests"
                : filter === "applications"
                  ? "Applications"
                  : filter === "premium"
                    ? "Premium Wholesale"
                    : filter === "approved"
                      ? "Approved"
                      : "Unapproved",
            clear: () => setFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setFilter("all");
          setQuery("");
        }}
      />

      {/* Single Unified Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
              <Handshake className="size-5" strokeWidth={1.6} />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              {filter === "applications"
                ? "No pending applications"
                : "No distributors or applications found"}
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#64748B]">
              {hasFilters
                ? "Try clearing your filter or search query to see everyone."
                : "New distributor applications and approved partners will appear here."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
                className="mt-4 inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
              >
                Show all
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th className="w-[30%] py-3 pl-3.5 pr-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:pl-6 xl:pr-4 xl:text-[11px] xl:tracking-[0.08em]">
                      Business / Contact
                    </th>
                    <th className="w-[18%] px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:px-4 xl:text-[11px] xl:tracking-[0.08em]">
                      Location
                    </th>
                    <th className="w-[17%] px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:px-4 xl:text-[11px] xl:tracking-[0.08em]">
                      Status
                    </th>
                    <th className="w-[15%] px-1.5 py-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:px-4 xl:text-[11px] xl:tracking-[0.08em]">
                      Volume
                    </th>
                    <th className="w-[20%] py-3 pl-1.5 pr-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#64748B] xl:w-auto xl:pl-4 xl:pr-6 xl:text-[11px] xl:tracking-[0.08em]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filteredRows.map((r) => {
                    const isApp = r.kind === "application";
                    const isPendingApp = isApp && r.appStatus === "Pending";
                    const busy = updatingId === (isApp ? `app-${r.id}` : r.id);

                    return (
                      <tr
                        key={r.rowKey}
                        className={`group transition-colors duration-150 ${
                          r.isPremium
                            ? "bg-[#FCFBF5] hover:bg-[#F4EBD0]/75"
                            : isPendingApp
                              ? "bg-sky-50/40 hover:bg-sky-100/70"
                              : "odd:bg-white even:bg-[#F8FAFC] hover:bg-[#EBF2FC]"
                        }`}
                      >
                        <td className="py-3 pl-3.5 pr-1.5 align-middle xl:py-4 xl:pl-6 xl:pr-4">
                          <div className="flex min-w-0 items-center gap-2.5 xl:gap-3.5">
                            <div className="relative shrink-0">
                              <div
                                className={`relative flex size-11 items-center justify-center overflow-hidden rounded-xl font-display text-xs font-semibold ${
                                  r.isPremium
                                    ? "bg-[#0D1A3D] text-[#EAD08B] ring-2 ring-[#C9A24B]/60"
                                    : isPendingApp
                                      ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                                      : r.isApproved
                                        ? "bg-[#F1F5FA] text-[#0D1A3D] ring-1 ring-emerald-300/80"
                                        : "bg-[#F8FAFC] text-[#64748B] ring-1 ring-[#E3EAF4] opacity-85"
                                }`}
                              >
                                {r.logoUrl ? (
                                  <Image
                                    src={getCloudinaryUrl(r.logoUrl, "thumb")}
                                    alt={r.title}
                                    fill
                                    unoptimized
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  getInitials(r.title)
                                )}
                              </div>
                              {r.isPremium ? (
                                <span
                                  title="Premium Wholesale"
                                  className="absolute -bottom-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-[#C9A24B] text-[#0D1A3D] ring-2 ring-white"
                                >
                                  <Crown className="size-2.5" strokeWidth={2.5} />
                                </span>
                              ) : r.isApproved ? (
                                <span
                                  title="Approved & live"
                                  className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-white"
                                />
                              ) : isPendingApp ? (
                                <span
                                  title="Pending application"
                                  className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-sky-500 ring-2 ring-white"
                                />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={r.href}
                                className="block truncate text-[13.5px] font-semibold text-[#0D1A3D] hover:underline"
                              >
                                {r.title}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                                <span className="truncate">{r.subtitle || "-"}</span>
                                {!isApp && r.linkedApp && r.hasPendingApp && (
                                  <Link
                                    href={`/admin/wholesale/${r.linkedApp.id}`}
                                    className="shrink-0 font-semibold text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-[#0D1A3D]"
                                  >
                                    View app
                                  </Link>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-1.5 py-3 align-middle text-xs xl:px-4 xl:py-4">
                          {r.state || r.city || r.address ? (
                            <div className="flex items-start gap-1.5 xl:gap-2">
                              <MapPin className="mt-0.5 hidden size-3.5 shrink-0 text-[#94A3B8] xl:block" />
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[#0D1A3D]">
                                  {[r.city, r.state]
                                    .filter((v, i, arr) => v && arr.indexOf(v) === i)
                                    .join(", ") || "-"}
                                </p>
                                {r.address && (
                                  <p className="mt-0.5 max-w-[210px] truncate text-[11px] text-[#64748B]">
                                    {r.address}
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#94A3B8]">Address not set</span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-2.5 xl:px-4 py-3 xl:py-4 align-middle">
                          <RowStatusBadge row={r} />
                        </td>

                        <td className="whitespace-nowrap px-2.5 xl:px-4 py-3 xl:py-4 text-right align-middle">
                          {isApp ? (
                            <>
                              <p className="font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                                {r.monthlyVolume || "-"}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#64748B]">
                                Est. monthly
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-display text-[15px] font-semibold tracking-[-0.015em] text-[#0D1A3D]">
                                {formatNaira(r.totalSpend)}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#64748B]">
                                {r.ordersCount} {r.ordersCount === 1 ? "order" : "orders"}
                              </p>
                            </>
                          )}
                        </td>

                        <td className="py-3 pl-1.5 pr-3 text-right align-middle xl:whitespace-nowrap xl:py-4 xl:pl-4 xl:pr-6">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1 xl:flex-nowrap xl:gap-1.5">
                            {isApp ? (
                              isPendingApp ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleReviewApp(r.rawApp, "Approved", "wholesale")
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.97] disabled:opacity-60"
                                  >
                                    <BadgeCheck className="size-3.5" />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleReviewApp(r.rawApp, "Approved", "premium_wholesale")
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11.5px] font-semibold text-[#EAD08B] transition-colors hover:bg-[#162857] active:scale-[0.97] disabled:opacity-60"
                                  >
                                    <Crown className="size-3" />
                                    <span>Premium</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleReviewApp(r.rawApp, "Rejected")}
                                    className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#475569] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : null
                            ) : !r.isApproved ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setPendingChange({
                                      distributor: r.rawDistributor,
                                      nextRole: "wholesale",
                                    })
                                  }
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.97] disabled:opacity-60"
                                >
                                  <BadgeCheck className="size-3.5" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setPendingChange({
                                      distributor: r.rawDistributor,
                                      nextRole: "premium_wholesale",
                                    })
                                  }
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11.5px] font-semibold text-[#EAD08B] transition-colors hover:bg-[#162857] active:scale-[0.97] disabled:opacity-60"
                                >
                                  <Crown className="size-3" />
                                  <span>Premium</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setPendingChange({
                                      distributor: r.rawDistributor,
                                      nextRole: r.isPremium
                                        ? "wholesale"
                                        : "premium_wholesale",
                                    })
                                  }
                                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold transition-colors active:scale-[0.97] disabled:opacity-60 ${
                                    r.isPremium
                                      ? "border border-[#DCE3EE] bg-white text-[#0D1A3D] hover:border-[#0D1A3D]"
                                      : "bg-[#0D1A3D] text-[#EAD08B] hover:bg-[#162857]"
                                  }`}
                                >
                                  {!r.isPremium && <Crown className="size-3" />}
                                  <span>{r.isPremium ? "Set Approved" : "Make Premium"}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setPendingChange({
                                      distributor: r.rawDistributor,
                                      nextRole: "wholesale_applicant",
                                    })
                                  }
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#EADCC0] bg-[#FEFBF3] px-3 text-[11.5px] font-semibold text-[#8E6514] transition-colors hover:bg-[#FAF1DA] disabled:opacity-60"
                                >
                                  <EyeOff className="size-3" />
                                  <span>Disable</span>
                                </button>
                              </>
                            )}
                            <Link
                              href={r.href}
                              aria-label={`Open details for ${r.title}`}
                              className="inline-flex size-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#526379] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                            >
                              <ChevronRight className="size-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="divide-y divide-[#EEF2F7] md:hidden">
              {filteredRows.map((r) => {
                const isApp = r.kind === "application";
                const isPendingApp = isApp && r.appStatus === "Pending";
                const busy = updatingId === (isApp ? `app-${r.id}` : r.id);

                return (
                  <li
                    key={r.rowKey}
                    className={`space-y-3 p-4 ${
                      r.isPremium
                        ? "bg-[#FCFBF7]/80"
                        : isPendingApp
                          ? "bg-sky-50/35"
                          : "bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={r.href}
                          className="block truncate text-sm font-semibold text-[#0D1A3D]"
                        >
                          {r.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {[r.city, r.state].filter(Boolean).join(", ") || r.email || "-"}
                        </p>
                      </div>
                      <p className="shrink-0 font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                        {isApp ? r.monthlyVolume || "-" : formatNaira(r.totalSpend)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <RowStatusBadge row={r} />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isApp ? (
                          isPendingApp ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleReviewApp(r.rawApp, "Approved", "wholesale")
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleReviewApp(r.rawApp, "Approved", "premium_wholesale")
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-3 text-xs font-semibold text-[#EAD08B] disabled:opacity-60"
                              >
                                Premium
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleReviewApp(r.rawApp, "Rejected")}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#475569] disabled:opacity-60"
                              >
                                Reject
                              </button>
                            </>
                          ) : null
                        ) : !r.isApproved ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setPendingChange({
                                  distributor: r.rawDistributor,
                                  nextRole: "wholesale",
                                })
                              }
                              className="inline-flex h-8 cursor-pointer items-center rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setPendingChange({
                                  distributor: r.rawDistributor,
                                  nextRole: "premium_wholesale",
                                })
                              }
                              className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-3 text-xs font-semibold text-[#EAD08B] disabled:opacity-60"
                            >
                              Premium
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setPendingChange({
                                distributor: r.rawDistributor,
                                nextRole: "wholesale_applicant",
                              })
                            }
                            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#EADCC0] bg-[#FEFBF3] px-3 text-xs font-semibold text-[#8E6514] disabled:opacity-60"
                          >
                            Disable
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F8FAFC] px-6 py-3 text-xs text-[#64748B] tabular-nums">
              <span>
                Showing{" "}
                <strong className="font-semibold text-[#0D1A3D]">{filteredRows.length}</strong> of{" "}
                <strong className="font-semibold text-[#0D1A3D]">{counts.all}</strong> records
              </span>
              <span className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-sky-500" /> Applications ({counts.pendingApps})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-[#C9A24B]" /> Premium ({counts.premium})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-500" /> Approved ({counts.approved})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-amber-500" /> Unapproved ({counts.unapproved})
                </span>
              </span>
            </div>
          </>
        )}
      </div>

      <ConfirmRoleChangeModal
        open={Boolean(pendingChange)}
        customer={pendingChange?.distributor}
        nextRole={pendingChange?.nextRole}
        submitting={Boolean(updatingId)}
        onCancel={() => setPendingChange(null)}
        onConfirm={confirmRoleChange}
      />

      <AddDistributorModal
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={(created) => {
          setDistributors((prev) => [created, ...prev]);
        }}
      />
    </div>
  );
}
