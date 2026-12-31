"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { matchesSmartSearch } from "@/lib/smart-search";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GitMerge,
  MailWarning,
  Phone,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { ConfirmRoleChangeModal } from "@/components/admin/ConfirmRoleChangeModal";
import { ConfirmUserStatusModal } from "@/components/admin/ConfirmUserStatusModal";
import { CustomerMergeModal } from "@/components/admin/CustomerMergeModal";
import { CustomerMergeSuggestionsModal } from "@/components/admin/CustomerMergeSuggestionsModal";
import { Select } from "@/components/ui/select";

const ROLE_DOT = {
  retail: "bg-slate-400",
  wholesale: "bg-sky-500",
  premium_wholesale: "bg-emerald-500",
  staff: "bg-[#C99A35]",
  admin: "bg-[#0D1A3D]",
  wholesale_applicant: "bg-[#9A7218]",
};

const ROLE_OPTIONS = [
  { value: "retail", label: "Standard Buyer" },
  { value: "wholesale", label: "Distributor" },
  { value: "premium_wholesale", label: "Premium Distributor" },
  { value: "staff", label: "Staff" },
  { value: "admin", label: "Admin" },
];

const FILTER_TABS = [
  { id: "all", label: "All", dot: null },
  { id: "retail", label: "Buyers", dot: "bg-slate-400" },
  { id: "wholesale", label: "Distributors", dot: "bg-sky-500" },
  { id: "premium_wholesale", label: "Premium", dot: "bg-emerald-500" },
  { id: "staff", label: "Staff", dot: "bg-[#C99A35]" },
  { id: "admin", label: "Admins", dot: "bg-[#0D1A3D]" },
];

const VERIFY_FILTERS = [
  { id: "all", label: "All status" },
  { id: "verified", label: "Verified" },
  { id: "unverified", label: "Unverified" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Deactivated" },
];

function getRoleStyle(role) {
  if (role === "admin") {
    return "border-[#0D1A3D] bg-[#0D1A3D] text-[#EAD08B]";
  }
  if (role === "staff") {
    return "border-[#E6CFA0] bg-[#FEF8EA] text-[#8E6514]";
  }
  if (role === "premium_wholesale") {
    return "border-emerald-300 bg-emerald-50 text-emerald-800";
  }
  if (role === "wholesale") {
    return "border-sky-200 bg-sky-50 text-sky-800";
  }
  if (role === "wholesale_applicant") {
    return "border-[#E2D4B0] bg-[#FAF6EC] text-[#7A6126]";
  }
  return "border-[#DCE3EE] bg-[#F7F9FC] text-[#0D1A3D]";
}

function getAvatarTone(role) {
  if (role === "admin") return "bg-[#0D1A3D] text-[#EAD08B] ring-[#0D1A3D]";
  if (role === "staff") return "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]";
  if (role === "premium_wholesale") return "bg-emerald-50 text-emerald-800 ring-emerald-200";
  if (role === "wholesale") return "bg-sky-50 text-sky-800 ring-sky-200";
  if (role === "wholesale_applicant") return "bg-[#FAF6EC] text-[#7A6126] ring-[#E2D4B0]";
  return "bg-[#EEF2F7] text-[#0D1A3D] ring-[#DCE3EE]";
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShortDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function formatRelative(value) {
  if (!value) return "Never";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Never";
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(value);
}

export default function AdminCustomersPage() {
  const mockCustomers = useAdminStore((state) => state.customers);
  const currentSessionUser = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [customers, setCustomers] = useState(liveApi ? [] : mockCustomers);
  const [loading, setLoading] = useState(liveApi);
  const [roleFilter, setRoleFilter] = useState("all");
  const [verifyFilter, setVerifyFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [sortKey, setSortKey] = useState("spend");
  const [sortDir, setSortDir] = useState("desc");
  const [showMerged, setShowMerged] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [mergeModalState, setMergeModalState] = useState({
    open: false,
    tab: "merge",
    source: null,
    target: null,
    orderRefs: [],
  });

  const loadCustomers = async ({ includeMerged = showMerged } = {}) => {
    if (!liveApi) return;
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getCustomers(
        token,
        includeMerged ? { includeMerged: "true" } : {}
      );
      setCustomers(res?.data || []);
    } catch (err) {
      toast.error(err.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getCustomers(
          token,
          showMerged ? { includeMerged: "true" } : {}
        );
        if (active) setCustomers(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load users.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, showMerged, getValidAccessToken]);

  function requestRoleChange(customer, nextRole) {
    if (!nextRole || nextRole === customer.role) return;
    setPendingRoleChange({ customer, nextRole });
  }

  async function confirmRoleChange() {
    if (!pendingRoleChange) return;
    const { customer, nextRole } = pendingRoleChange;
    const targetId = customer.id || customer._id;
    setUpdatingId(targetId);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(targetId, nextRole, token);
      setCustomers((prev) =>
        prev.map((c) => ((c.id || c._id) === targetId ? { ...c, role: nextRole } : c))
      );
      const label = ROLE_OPTIONS.find((r) => r.value === nextRole)?.label || nextRole;
      toast.success(`Updated ${customer.name} to ${label}`);
      setPendingRoleChange(null);
    } catch (err) {
      toast.error(err.message || "Could not update role.");
    } finally {
      setUpdatingId("");
    }
  }

  async function confirmStatusChange(reason = "") {
    if (!pendingStatusChange) return;
    const { customer, nextIsActive } = pendingStatusChange;
    const targetId = customer.id || customer._id;
    setUpdatingStatus(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.updateCustomerStatus(
        targetId,
        { isActive: nextIsActive, reason },
        token
      );
      const updated = res?.data;
      setCustomers((prev) =>
        prev.map((c) =>
          (c.id || c._id) === targetId
            ? {
                ...c,
                isActive: updated?.isActive ?? nextIsActive,
                deactivatedAt: updated?.deactivatedAt ?? null,
                deactivatedBy: updated?.deactivatedBy ?? "",
                deactivationReason: updated?.deactivationReason ?? "",
              }
            : c
        )
      );
      toast.success(
        nextIsActive
          ? `Reactivated ${customer.name}`
          : `Deactivated ${customer.name}`
      );
      setPendingStatusChange(null);
    } catch (err) {
      toast.error(err.message || "Could not update account status.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" || key === "role" ? "asc" : "desc");
    }
  }

  const summary = useMemo(() => {
    const total = customers.length;
    const verified = customers.filter((c) => c.emailVerified === true).length;
    const unverified = customers.filter((c) => c.emailVerified === false).length;
    const distributors = customers.filter((c) =>
      ["wholesale", "premium_wholesale"].includes(c.role)
    ).length;
    const premium = customers.filter((c) => c.role === "premium_wholesale").length;
    const team = customers.filter((c) => ["admin", "staff"].includes(c.role)).length;
    return { total, verified, unverified, distributors, premium, team };
  }, [customers]);

  const filtered = useMemo(() => {
    const list = customers.filter((c) => {
      if (roleFilter !== "all" && c.role !== roleFilter) return false;
      if (liveApi && verifyFilter === "verified" && c.emailVerified !== true) return false;
      if (liveApi && verifyFilter === "unverified" && c.emailVerified !== false) return false;
      if (liveApi && verifyFilter === "active" && (c.isActive === false || c.mergedInto)) return false;
      if (liveApi && verifyFilter === "inactive" && c.isActive !== false) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${c.name || ""} ${c.email || ""} ${c.businessName || ""} ${c.phone || ""} ${c.businessProfile?.businessState || ""}`.toLowerCase();
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });

    const copy = [...list];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        cmp = String(a.name || "").localeCompare(String(b.name || ""));
      } else if (sortKey === "role") {
        cmp = String(a.role || "").localeCompare(String(b.role || ""));
      } else if (sortKey === "orders") {
        cmp = Number(a.ordersCount || 0) - Number(b.ordersCount || 0);
      } else if (sortKey === "joined") {
        cmp = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      } else {
        cmp = Number(a.totalSpend || 0) - Number(b.totalSpend || 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [customers, roleFilter, verifyFilter, liveApi, query, sortKey, sortDir]);

  const filteredSpend = useMemo(
    () => filtered.reduce((sum, c) => sum + (Number(c.totalSpend) || 0), 0),
    [filtered]
  );

  function SortIndicator({ column }) {
    if (sortKey !== column) {
      return (
        <ArrowUpDown
          className="size-3 shrink-0 text-[#9AA8BC] opacity-70 transition-opacity group-hover/th:opacity-100"
          aria-hidden="true"
        />
      );
    }
    return sortDir === "asc" ? (
      <ArrowUp className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
    );
  }

  const hasFilters = roleFilter !== "all" || verifyFilter !== "all" || Boolean(query.trim());

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Users & Roles"
        description="Manage accounts, inspect full user activity, and assign Standard Buyer, Distributor, Premium Distributor, Staff, or Admin roles."
        actions={
          liveApi ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMerged((prev) => !prev)}
                className={`inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  showMerged
                    ? "border-[#0D1A3D] bg-[#EEF2FA] text-[#0D1A3D]"
                    : "border-[#DCE3EE] bg-white text-[#5B6C84] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                }`}
              >
                <GitMerge className="size-3.5" aria-hidden="true" />
                <span>{showMerged ? "Showing merged" : "Show merged"}</span>
              </button>
              <button
                type="button"
                onClick={() => setSuggestionsOpen(true)}
                className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
              >
                <Sparkles className="size-3.5 text-[#EAD08B]" aria-hidden="true" />
                <span>Check Duplicates</span>
              </button>
            </div>
          ) : null
        }
      />

      {/* Clickable KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          aria-pressed={roleFilter === "all" && verifyFilter === "all"}
          onClick={() => {
            setRoleFilter("all");
            setVerifyFilter("all");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            roleFilter === "all" && verifyFilter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4] hover:border-[#0D1A3D]/40"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Users</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <Users className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.45rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : (
              summary.total
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Registered accounts</p>
        </button>

        <button
          type="button"
          aria-pressed={verifyFilter === "verified"}
          onClick={() => {
            if (!liveApi) return;
            setVerifyFilter(verifyFilter === "verified" ? "all" : "verified");
          }}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            verifyFilter === "verified"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4] hover:border-emerald-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Verified Emails</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.45rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : liveApi ? (
              summary.verified
            ) : (
              summary.total
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : liveApi ? (
              `${summary.unverified} unverified`
            ) : (
              "All active accounts"
            )}
          </p>
        </button>

        <button
          type="button"
          aria-pressed={roleFilter === "wholesale"}
          onClick={() => setRoleFilter(roleFilter === "wholesale" ? "all" : "wholesale")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            roleFilter === "wholesale"
              ? "border-sky-600 ring-2 ring-sky-500/20"
              : "border-[#E3EAF4] hover:border-sky-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Distributors</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 sm:size-9">
              <Store className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.45rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : (
              summary.distributors
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
            {loading ? (
              <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-[#F1F5F9]" />
            ) : (
              `${summary.premium} premium tier`
            )}
          </p>
        </button>

        <button
          type="button"
          aria-pressed={roleFilter === "staff"}
          onClick={() => setRoleFilter(roleFilter === "staff" ? "all" : "staff")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            roleFilter === "staff"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4] hover:border-amber-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Staff & Admins</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <Award className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.45rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? (
              <span className="inline-block h-6 w-12 animate-pulse rounded-lg bg-[#E9EEF5] sm:h-7 sm:w-16" />
            ) : (
              summary.team
            )}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Internal team access</p>
        </button>
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter users and roles"
        tabAriaLabel="User role"
        loading={loading}
        activeTab={roleFilter}
        onTabChange={setRoleFilter}
        tabs={FILTER_TABS.map((tab) => ({
          ...tab,
          count:
            tab.id === "all"
              ? customers.length
              : customers.filter((c) => c.role === tab.id).length,
        }))}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search name, email, business, or phone"
        searchAriaLabel="Search users"
        controls={
          liveApi ? (
            <div
              role="radiogroup"
              aria-label="Filter by email verification"
              className="flex w-full min-w-0 items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-xl bg-[#F1F4F9] p-1 [scrollbar-width:none] sm:w-auto [&::-webkit-scrollbar]:hidden"
            >
              {VERIFY_FILTERS.map((vf) => {
                const selected = verifyFilter === vf.id;
                return (
                  <button
                    key={vf.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setVerifyFilter(vf.id)}
                    className={`inline-flex h-9 flex-1 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg px-3 text-xs transition-colors sm:h-8 sm:flex-none ${
                      selected
                        ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08),0_0_0_1px_rgba(13,26,61,0.06)]"
                        : "font-medium text-[#5B6C84] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {vf.label}
                  </button>
                );
              })}
            </div>
          ) : null
        }
        summary={
          loading ? (
            "Loading users…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "user" : "users"}
            </>
          )
        }
        chips={[
          roleFilter !== "all" && {
            key: "role",
            label: FILTER_TABS.find((t) => t.id === roleFilter)?.label || roleFilter,
            clear: () => setRoleFilter("all"),
          },
          verifyFilter !== "all" && {
            key: "verify",
            label: VERIFY_FILTERS.find((v) => v.id === verifyFilter)?.label || verifyFilter,
            clear: () => setVerifyFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setRoleFilter("all");
          setVerifyFilter("all");
          setQuery("");
        }}
      />

      {/* Staff Permission Quick Note */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DCE3EE] bg-[#F8FAFD] px-4 py-3 text-xs text-[#0D1A3D]/85">
        <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-[#0D1A3D]" />
        <div className="flex items-start gap-3 pl-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#0D1A3D]" />
          <p className="leading-relaxed">
            <strong>Staff</strong> accounts can sign into the staff dashboard to create/edit products, categories, and moderate reviews - without access to revenue, payments, orders, or user roles. Click any user or <strong>View</strong> to inspect their full profile and activity log.
          </p>
        </div>
      </div>

      {/* Unified Table Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <p className="p-10 text-center text-sm text-[#64748B]">Loading users…</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-[#F4F6FA] text-[#5B6C84] ring-1 ring-[#E3EAF4]">
              <Users className="size-5" strokeWidth={1.6} />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching users
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Try adjusting your search, role, or verification filter.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
                <thead>
                  <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                    <th scope="col" className="w-[29%] whitespace-nowrap py-3 pl-3.5 pr-1.5 xl:w-auto xl:py-3.5 xl:pl-6 xl:pr-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("name")}
                        className="group/th inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>User / Business</span>
                        <SortIndicator column="name" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="hidden whitespace-nowrap px-3.5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] xl:table-cell"
                    >
                      Contact
                    </th>
                    <th scope="col" className="w-[24%] whitespace-nowrap px-1.5 py-3 xl:w-auto xl:px-3.5 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("role")}
                        className="group/th inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Role</span>
                        <SortIndicator column="role" />
                      </button>
                    </th>
                    <th scope="col" className="hidden whitespace-nowrap px-3.5 py-3.5 xl:table-cell">
                      <button
                        type="button"
                        onClick={() => handleSort("joined")}
                        className="group/th inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
                      >
                        <span>Activity</span>
                        <SortIndicator column="joined" />
                      </button>
                    </th>
                    <th scope="col" className="w-[9%] whitespace-nowrap px-1.5 py-3 text-right xl:w-auto xl:px-3.5 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("orders")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Orders</span>
                        <SortIndicator column="orders" />
                      </button>
                    </th>
                    <th scope="col" className="w-[16%] whitespace-nowrap px-1.5 py-3 text-right xl:w-auto xl:px-3.5 xl:py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSort("spend")}
                        className="group/th ml-auto inline-flex cursor-pointer items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] transition-colors hover:text-[#0D1A3D] xl:gap-1.5 xl:text-[11px] xl:tracking-[0.09em]"
                      >
                        <span>Spend</span>
                        <SortIndicator column="spend" />
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="w-[12%] whitespace-nowrap px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3.5 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]"
                    >
                      Status
                    </th>
                    <th scope="col" className="w-[10%] py-3 pl-1 pr-3 text-right xl:w-auto xl:py-3.5 xl:pl-3 xl:pr-6">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEF5]">
                  {filtered.map((c) => {
                    const cid = c.id || c._id;
                    const isLegacyApplicant = c.role === "wholesale_applicant";
                    const avatarSrc = c.businessProfile?.logoUrl || c.avatarUrl || "";
                    return (
                      <tr
                        key={cid}
                        className="group odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]"
                      >
                        <td className="py-3 pl-3.5 pr-1.5 align-middle xl:py-4 xl:pl-6 xl:pr-3.5">
                          <Link
                            href={`/admin/customers/${cid}`}
                            className="flex min-w-0 items-center gap-2.5 xl:gap-3.5"
                          >
                            {avatarSrc ? (
                              <img
                                src={avatarSrc}
                                alt={c.name}
                                className="hidden size-10 shrink-0 rounded-full object-cover ring-2 ring-[#E5EBF3] xl:block"
                              />
                            ) : (
                              <span
                                className={`hidden size-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-semibold ring-1 ring-inset xl:flex ${getAvatarTone(
                                  c.role
                                )}`}
                              >
                                {getInitials(c.name)}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-[12.5px] font-semibold text-[#0D1A3D] group-hover:underline xl:text-[13.5px]">
                                  {c.name}
                                </p>
                                {liveApi && c.emailVerified === true && (
                                  <CheckCircle2
                                    className="size-3.5 shrink-0 text-emerald-600"
                                    title="Email verified"
                                    aria-label="Email verified"
                                  />
                                )}
                                {liveApi && c.emailVerified === false && (
                                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[10px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/30">
                                    <MailWarning className="size-2.5" aria-hidden="true" />
                                    Unverified
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-xs">
                                {c.businessName ? `${c.businessName} · ${c.email}` : c.email}
                              </p>
                              {c.phone && (
                                <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:hidden">
                                  {c.phone}
                                </p>
                              )}
                            </div>
                          </Link>
                        </td>
                        <td className="hidden whitespace-nowrap px-3.5 py-3 align-middle text-[12.5px] text-[#475569] xl:table-cell xl:py-4">
                          {c.phone ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="size-3 text-[#94A3B8]" aria-hidden="true" />
                              <span>{c.phone}</span>
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">-</span>
                          )}
                          {c.businessProfile?.businessState && (
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {c.businessProfile.businessState}
                            </p>
                          )}
                        </td>
                        <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3.5 xl:py-4">
                          {liveApi && c.role ? (
                            <Select
                              aria-label={`Change role for ${c.name}`}
                              value={c.role}
                              disabled={updatingId === cid}
                              onValueChange={(nextRole) => requestRoleChange(c, nextRole)}
                              size="xs"
                              shape="pill"
                              popoverWidth="auto"
                              className={`w-full max-w-full xl:w-auto xl:min-w-[144px] ${getRoleStyle(c.role)}`}
                              chevronClassName={
                                c.role === "admin"
                                  ? "text-[#EAD08B] group-hover:text-[#EAD08B] group-data-[state=open]:text-[#EAD08B]"
                                  : "text-current opacity-70 group-hover:text-current group-data-[state=open]:text-current"
                              }
                              options={[
                                ...(isLegacyApplicant
                                  ? [
                                      {
                                        value: "wholesale_applicant",
                                        label: "Pending review",
                                        dot: ROLE_DOT.wholesale_applicant,
                                        disabled: true,
                                      },
                                    ]
                                  : []),
                                ...ROLE_OPTIONS.map((opt) => ({
                                  value: opt.value,
                                  label: opt.label,
                                  dot: ROLE_DOT[opt.value],
                                })),
                              ]}
                            />
                          ) : (
                            <span className="text-xs font-medium text-[#475569]">
                              {c.group || c.role}
                            </span>
                          )}
                        </td>
                        <td className="hidden whitespace-nowrap px-3.5 py-3 align-middle text-xs xl:table-cell xl:py-4">
                          <p className="inline-flex items-center gap-1 font-medium text-[#334155]">
                            <Clock3 className="size-3 text-[#94A3B8]" aria-hidden="true" />
                            <span>
                              {c.lastLoginAt
                                ? `Signed in ${formatRelative(c.lastLoginAt)}`
                                : c.lastOrderAt
                                  ? `Ordered ${formatRelative(c.lastOrderAt)}`
                                  : "No login yet"}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {c.createdAt ? `Joined ${formatShortDate(c.createdAt)}` : "-"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-1.5 py-3 text-right align-middle text-[12.5px] font-semibold text-[#334155] xl:px-3.5 xl:py-4 xl:text-[13px]">
                          {c.ordersCount ?? 0}
                        </td>
                        <td className="whitespace-nowrap px-1.5 py-3 text-right align-middle font-display text-[13px] font-semibold tracking-[-0.01em] text-[#0D1A3D] xl:px-3.5 xl:py-4 xl:text-[14.5px]">
                          {formatNaira(c.totalSpend || 0)}
                        </td>
                        <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3.5 xl:py-4">
                          <StatusBadge
                            status={c.isActive === false ? "Inactive" : c.status || "Active"}
                          />
                        </td>
                        <td className="whitespace-nowrap py-3 pl-1 pr-3 text-right align-middle xl:py-4 xl:pl-3 xl:pr-6">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {liveApi &&
                              !c.mergedInto &&
                              c.role !== "admin" &&
                              String(cid) !==
                                String(currentSessionUser?.id || currentSessionUser?._id || "") && (
                                <button
                                  type="button"
                                  title={
                                    c.isActive === false
                                      ? "Reactivate account"
                                      : "Deactivate account"
                                  }
                                  aria-label={
                                    c.isActive === false
                                      ? `Reactivate ${c.name}`
                                      : `Deactivate ${c.name}`
                                  }
                                  onClick={() =>
                                    setPendingStatusChange({
                                      customer: c,
                                      nextIsActive: c.isActive === false,
                                    })
                                  }
                                  className={`hidden size-8 cursor-pointer items-center justify-center rounded-full border transition-colors xl:inline-flex ${
                                    c.isActive === false
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                      : "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-600 hover:text-white"
                                  }`}
                                >
                                  {c.isActive === false ? (
                                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                  ) : (
                                    <ShieldOff className="size-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              )}
                            <Link
                              href={`/admin/customers/${cid}`}
                              aria-label={`View ${c.name}`}
                              className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors duration-150 group-hover:border-[#0D1A3D] group-hover:bg-[#0D1A3D] group-hover:text-white"
                            >
                              <span>View</span>
                              <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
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
            <ul className="divide-y divide-[#EDF1F7] md:hidden">
              {filtered.map((c) => {
                const cid = c.id || c._id;
                const isLegacyApplicant = c.role === "wholesale_applicant";
                return (
                  <li key={cid} className="space-y-3 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/admin/customers/${cid}`} className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-semibold ring-1 ring-inset ${getAvatarTone(
                            c.role
                          )}`}
                        >
                          {getInitials(c.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-[#0D1A3D]">
                              {c.name}
                            </p>
                            {liveApi && c.emailVerified === false && (
                              <span className="shrink-0 rounded-full bg-[#FEF8EA] px-1.5 py-0.5 text-[10px] font-semibold text-[#8E6514]">
                                Unverified
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#64748B]">{c.email}</p>
                        </div>
                      </Link>
                      <p className="shrink-0 font-display text-sm font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(c.totalSpend || 0)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {liveApi && c.role ? (
                        <Select
                          aria-label={`Change role for ${c.name}`}
                          value={c.role}
                          disabled={updatingId === cid}
                          onValueChange={(nextRole) => requestRoleChange(c, nextRole)}
                          size="xs"
                          shape="pill"
                          popoverWidth="auto"
                          className={`w-auto min-w-[144px] ${getRoleStyle(c.role)}`}
                          chevronClassName={
                            c.role === "admin"
                              ? "text-[#EAD08B] group-hover:text-[#EAD08B] group-data-[state=open]:text-[#EAD08B]"
                              : "text-current opacity-70 group-hover:text-current group-data-[state=open]:text-current"
                          }
                          options={[
                            ...(isLegacyApplicant
                              ? [
                                  {
                                    value: "wholesale_applicant",
                                    label: "Pending review",
                                    dot: ROLE_DOT.wholesale_applicant,
                                    disabled: true,
                                  },
                                ]
                              : []),
                            ...ROLE_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                              dot: ROLE_DOT[opt.value],
                            })),
                          ]}
                        />
                      ) : (
                        <span className="text-xs font-medium text-[#475569]">
                          {c.group || c.role}
                        </span>
                      )}

                      <div className="flex items-center gap-2.5">
                        {liveApi &&
                          !c.mergedInto &&
                          c.role !== "admin" &&
                          String(cid) !==
                            String(currentSessionUser?.id || currentSessionUser?._id || "") && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingStatusChange({
                                  customer: c,
                                  nextIsActive: c.isActive === false,
                                })
                              }
                              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ring-1 ring-inset ${
                                c.isActive === false
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-rose-50 text-rose-700 ring-rose-200"
                              }`}
                            >
                              {c.isActive === false ? "Reactivate" : "Deactivate"}
                            </button>
                          )}
                        <Link
                          href={`/admin/customers/${cid}`}
                          className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0D1A3D]"
                        >
                          <span>{c.ordersCount ?? 0} orders · View</span>
                          <ChevronRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-3 text-xs text-[#5B6C84] tabular-nums">
              <span>
                Showing <strong className="font-semibold text-[#0D1A3D]">{filtered.length}</strong>{" "}
                of <strong className="font-semibold text-[#0D1A3D]">{customers.length}</strong> users
              </span>
              <span>
                Filtered spend:{" "}
                <strong className="font-semibold text-[#0D1A3D]">{formatNaira(filteredSpend)}</strong>
              </span>
            </div>
          </>
        )}
      </div>

      <ConfirmRoleChangeModal
        open={Boolean(pendingRoleChange)}
        customer={pendingRoleChange?.customer}
        nextRole={pendingRoleChange?.nextRole}
        submitting={Boolean(updatingId)}
        onCancel={() => setPendingRoleChange(null)}
        onConfirm={confirmRoleChange}
      />

      <ConfirmUserStatusModal
        open={Boolean(pendingStatusChange)}
        customer={pendingStatusChange?.customer}
        nextIsActive={pendingStatusChange?.nextIsActive}
        submitting={updatingStatus}
        onCancel={() => setPendingStatusChange(null)}
        onConfirm={confirmStatusChange}
      />

      <CustomerMergeSuggestionsModal
        open={suggestionsOpen}
        onOpenChange={setSuggestionsOpen}
        onPickPair={({ source, target }) => {
          setSuggestionsOpen(false);
          setMergeModalState({
            open: true,
            tab: "merge",
            source,
            target,
            orderRefs: [],
          });
        }}
        onPickOrderGroup={({ target, orderRefs }) => {
          setSuggestionsOpen(false);
          setMergeModalState({
            open: true,
            tab: "assign",
            source: null,
            target,
            orderRefs,
          });
        }}
      />

      <CustomerMergeModal
        open={mergeModalState.open}
        onOpenChange={(nextOpen) =>
          setMergeModalState((prev) => ({ ...prev, open: nextOpen }))
        }
        initialTab={mergeModalState.tab}
        initialSource={mergeModalState.source}
        initialTarget={mergeModalState.target}
        initialOrderRefs={mergeModalState.orderRefs}
        onCompleted={() => void loadCustomers({ includeMerged: showMerged })}
      />
    </div>
  );
}
