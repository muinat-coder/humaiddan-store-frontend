"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Handshake,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { ConfirmRoleChangeModal } from "@/components/admin/ConfirmRoleChangeModal";
import { Button } from "@/components/ui/button";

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
      businessName: app.businessName,
      applicantName: app.contactName,
      businessType: app.channel || "Distributor",
      city: app.city || "",
      state: app.state || "",
      monthlyVolume: app.monthlyBudget || "-",
      assignedGroup: app.status === "Approved" ? app.assignedTier : null,
      status: app.status,
    };
  }
  return app;
}

export default function AdminDistributorManagementPage() {
  const { wholesaleApps: mockApps, updateWholesaleApplication } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [section, setSection] = useState("distributors"); // "distributors" | "applications"
  const [distributors, setDistributors] = useState([]);
  const [apps, setApps] = useState(liveApi ? [] : mockApps);
  const [loading, setLoading] = useState(liveApi);
  const [roleFilter, setRoleFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [pendingChange, setPendingChange] = useState(null);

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
        wholesale_applicant: "hidden from directory (moved to Distributor Applicant)",
        wholesale: "approved as Distributor",
        premium_wholesale: "approved as Premium Distributor",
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
      toast.success(`${app.businessName} ${status.toLowerCase()}`);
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
      toast.success(`${app.businessName} ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update application.");
    }
  }

  const filteredDistributors = useMemo(() => {
    return distributors.filter((d) => {
      if (roleFilter !== "all" && d.role !== roleFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${d.businessName || ""} ${d.name || ""} ${d.email || ""} ${d.businessState || ""} ${d.businessCity || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [distributors, roleFilter, query]);

  const approvedCount = distributors.filter((d) =>
    ["wholesale", "premium_wholesale"].includes(d.role)
  ).length;
  const premiumCount = distributors.filter((d) => d.role === "premium_wholesale").length;
  const applicantCount = distributors.filter((d) => d.role === "wholesale_applicant").length;
  const pendingAppsCount = apps.filter((a) => a.status === "Pending").length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Distributor Management"
        description="Approve applicants, upgrade tiers, or disable distributors (moves them back to applicant so they are hidden from the public directory)."
        actions={
          <Link
            href="/distributors"
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
          >
            <span>View public directory</span>
            <ExternalLink className="size-3.5" />
          </Link>
        }
      />

      {/* Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-2xl border border-[#E3EAF4] bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setSection("distributors")}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
              section === "distributors"
                ? "bg-[#0D1A3D] text-white"
                : "text-[#5B6C84] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
            }`}
          >
            <Handshake className="size-3.5" />
            <span>Distributors</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                section === "distributors"
                  ? "bg-white/20 text-[#EAD08B]"
                  : "bg-[#F4F7FC] text-[#5B6C84]"
              }`}
            >
              {distributors.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSection("applications")}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
              section === "applications"
                ? "bg-[#0D1A3D] text-white"
                : "text-[#5B6C84] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
            }`}
          >
            <Building2 className="size-3.5" />
            <span>Applications</span>
            {pendingAppsCount > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-[#8E6514] tabular-nums">
                {pendingAppsCount}
              </span>
            )}
          </button>
        </div>

        {section === "distributors" && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search business, owner, or state…"
              className="h-10 w-full rounded-xl border border-[#E3EAF4] bg-white pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
            />
          </div>
        )}
      </div>

      {section === "distributors" ? (
        <>
          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All", count: distributors.length },
              { id: "wholesale", label: "Distributors", count: approvedCount - premiumCount },
              { id: "premium_wholesale", label: "Premium", count: premiumCount },
              { id: "wholesale_applicant", label: "Disabled / Applicants", count: applicantCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  roleFilter === tab.id
                    ? "bg-[#0D1A3D] text-white"
                    : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    roleFilter === tab.id
                      ? "bg-white/20 text-white"
                      : "bg-[#F4F7FC] text-[#4A607A]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
            {loading ? (
              <p className="p-10 text-center text-sm text-[#64748B]">Loading distributors…</p>
            ) : filteredDistributors.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
                  <Handshake className="size-5" strokeWidth={1.6} />
                </span>
                <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                  No distributors found
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                  Approve incoming applications or promote a user from Users &amp; Roles to list them here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB]">
                      <th className="py-3.5 pl-6 pr-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                        Business / Owner
                      </th>
                      <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                        State &amp; Address
                      </th>
                      <th className="px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                        Tier / Visibility
                      </th>
                      <th className="px-3.5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                        Spend
                      </th>
                      <th className="py-3.5 pl-3.5 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1F7]">
                    {filteredDistributors.map((d) => {
                      const isPremium = d.role === "premium_wholesale";
                      const isApproved = d.role === "wholesale" || isPremium;
                      return (
                        <tr
                          key={d.id}
                          className="bg-white transition-colors duration-150 hover:bg-[#F7FAFE]"
                        >
                          <td className="py-4 pl-6 pr-3.5 align-middle">
                            <div className="flex items-center gap-3.5">
                              <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E3EAF4] bg-[#F7F9FC] font-display text-xs font-semibold text-[#0D1A3D]">
                                {d.logoUrl ? (
                                  <Image
                                    src={d.logoUrl}
                                    alt={d.businessName || d.name}
                                    fill
                                    unoptimized
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                ) : (
                                  getInitials(d.businessName || d.name)
                                )}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/admin/customers/${d.id}`}
                                  className="truncate text-[13.5px] font-semibold text-[#0D1A3D] hover:underline"
                                >
                                  {d.businessName || d.name}
                                </Link>
                                <p className="mt-0.5 truncate text-xs text-[#64748B]">
                                  {d.name} · {d.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3.5 py-4 align-middle text-xs">
                            {d.businessState || d.businessAddress ? (
                              <div className="flex items-start gap-2">
                                <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#94A3B8]" />
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#0D1A3D]">
                                    {[d.businessCity, d.businessState].filter(Boolean).join(", ") || "-"}
                                  </p>
                                  {d.businessAddress && (
                                    <p className="mt-0.5 max-w-[210px] truncate text-[#64748B]">
                                      {d.businessAddress}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#94A3B8]">Address not set</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-4 align-middle">
                            {isPremium ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                                <Sparkles className="size-3" />
                                Premium Distributor
                              </span>
                            ) : isApproved ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11.5px] font-semibold text-sky-800 ring-1 ring-inset ring-sky-200">
                                <CheckCircle2 className="size-3" />
                                Distributor
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF8EA] px-2.5 py-1 text-[11.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                                <EyeOff className="size-3" />
                                Hidden · Applicant
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-4 text-right align-middle">
                            <p className="font-display text-[14px] font-semibold text-[#0D1A3D]">
                              {formatNaira(d.totalSpend || 0)}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {d.ordersCount || 0} orders
                            </p>
                          </td>
                          <td className="whitespace-nowrap py-4 pl-3.5 pr-6 text-right align-middle">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {!isApproved ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={updatingId === d.id}
                                    onClick={() =>
                                      setPendingChange({ distributor: d, nextRole: "wholesale" })
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={updatingId === d.id}
                                    onClick={() =>
                                      setPendingChange({
                                        distributor: d,
                                        nextRole: "premium_wholesale",
                                      })
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#8E6514] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#75520E]"
                                  >
                                    Premium
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={updatingId === d.id}
                                    onClick={() =>
                                      setPendingChange({
                                        distributor: d,
                                        nextRole: isPremium
                                          ? "wholesale"
                                          : "premium_wholesale",
                                      })
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC]"
                                  >
                                    {isPremium ? "Set standard" : "Make premium"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={updatingId === d.id}
                                    onClick={() =>
                                      setPendingChange({
                                        distributor: d,
                                        nextRole: "wholesale_applicant",
                                      })
                                    }
                                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#EADCC0] bg-[#FEFBF3] px-3 text-xs font-semibold text-[#8E6514] transition-colors hover:bg-[#FAF1DA]"
                                  >
                                    <EyeOff className="size-3" />
                                    <span>Disable</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Incoming Distributor Applications */
        <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          {loading ? (
            <p className="p-10 text-center text-sm text-[#64748B]">Loading applications…</p>
          ) : apps.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#64748B]">
              No distributor applications submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5EBF3] bg-[#F6F8FB] text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    <th className="py-3.5 pl-6 pr-3.5">Business / Applicant</th>
                    <th className="px-3.5 py-3.5">Location</th>
                    <th className="px-3.5 py-3.5">Monthly Volume</th>
                    <th className="px-3.5 py-3.5">Status</th>
                    <th className="py-3.5 pl-3.5 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {apps.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F7FAFE]">
                      <td className="py-4 pl-6 pr-3.5">
                        <Link
                          href={`/admin/wholesale/${app.id}`}
                          className="font-semibold text-[#0D1A3D] hover:underline"
                        >
                          {app.businessName}
                        </Link>
                        <p className="text-xs text-[#64748B]">
                          {app.applicantName} · {app.businessType}
                        </p>
                      </td>
                      <td className="px-3.5 py-4 text-xs text-[#475569]">
                        {[app.city, app.state].filter(Boolean).join(", ") || "-"}
                      </td>
                      <td className="px-3.5 py-4 text-xs text-[#475569]">
                        {app.monthlyVolume}
                      </td>
                      <td className="px-3.5 py-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-4 pl-3.5 pr-6 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {app.status === "Pending" && (
                            <>
                              <Button
                                size="sm"
                                shape="pill"
                                className="h-8 bg-[#0D1A3D] px-3.5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                                onClick={() => handleReviewApp(app, "Approved", "wholesale")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outlineWhite"
                                shape="pill"
                                className="h-8 px-3.5 text-xs font-semibold normal-case tracking-normal"
                                onClick={() => handleReviewApp(app, "Rejected")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          <Link
                            href={`/admin/wholesale/${app.id}`}
                            className="text-xs font-semibold text-[#0D1A3D] underline-offset-4 hover:underline"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConfirmRoleChangeModal
        open={Boolean(pendingChange)}
        customer={pendingChange?.distributor}
        nextRole={pendingChange?.nextRole}
        submitting={Boolean(updatingId)}
        onCancel={() => setPendingChange(null)}
        onConfirm={confirmRoleChange}
      />
    </div>
  );
}
