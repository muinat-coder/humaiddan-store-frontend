"use client";

import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  PauseCircle,
  Pencil,
  Percent,
  PlayCircle,
  Plus,
  Sparkles,
  Tag,
  Truck,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, KpiValueSkeleton, StatusBadge } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const AUDIENCE_OPTIONS = [
  { value: "All Buyers", label: "All Buyers" },
  { value: "Standard Buyers", label: "Standard Buyers" },
  { value: "Distributors", label: "Distributors & Premium" },
  { value: "Premium Distributors", label: "Premium Distributors Only" },
];

const AUDIENCE_BADGE = {
  "All Buyers": "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]",
  "Standard Buyers": "bg-slate-100 text-slate-700 ring-slate-200",
  Distributors: "bg-sky-50 text-sky-800 ring-sky-200",
  Wholesale: "bg-sky-50 text-sky-800 ring-sky-200",
  "Premium Distributors": "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]",
};

const STATUS_TABS = [
  { id: "all", label: "All", dot: null },
  { id: "Active", label: "Active", dot: "bg-emerald-500" },
  { id: "Scheduled", label: "Scheduled", dot: "bg-sky-500" },
  { id: "Paused", label: "Paused", dot: "bg-amber-500" },
  { id: "Expired", label: "Expired", dot: "bg-rose-500" },
];

function formatValue(promo) {
  if (promo.type === "Percentage") return `${promo.value}% off`;
  if (promo.type === "Fixed") return `${formatNaira(promo.value)} off`;
  return "Free shipping";
}

function digitsOnly(raw) {
  return String(raw ?? "").replace(/[^\d]/g, "");
}

function formatGroupedNumber(raw) {
  const clean = digitsOnly(raw);
  if (!clean) return "";
  return Number(clean).toLocaleString("en-NG");
}

function parseGroupedNumber(raw) {
  const clean = digitsOnly(raw);
  return clean ? Number(clean) : 0;
}

const PERCENT_PRESETS = [5, 10, 15, 20, 25];
const FIXED_PRESETS = [5000, 10000, 25000, 50000, 100000];
const MIN_SPEND_PRESETS = [0, 50000, 100000, 250000, 500000, 1000000];

const PROMO_TYPE_TABS = [
  { id: "Percentage", label: "Percentage", icon: Percent },
  { id: "Fixed", label: "Fixed Amount", icon: Tag },
  { id: "Free Shipping", label: "Free Shipping", icon: Truck },
];

function generatePromoCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `HMD${suffix}`;
}

function formatReadableDate(iso) {
  if (!iso) return "";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminPromotionsPage() {
  const { promotions: mockPromos, addPromotion, togglePromotionStatus } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [promotions, setPromotions] = useState(liveApi ? [] : mockPromos);
  const [loading, setLoading] = useState(liveApi);
  const [statusFilter, setStatusFilter] = useState("all");
  const [audienceFilter, setAudienceFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Percentage");
  const [value, setValue] = useState("10");
  const [minSpend, setMinSpend] = useState("0");
  const [usageLimit, setUsageLimit] = useState("");
  const [audience, setAudience] = useState("All Buyers");
  const [endsAt, setEndsAt] = useState("");
  const [status, setStatus] = useState("Active");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getPromotions(token);
        if (active) setPromotions(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load promotions.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const activePromotions = useMemo(
    () => promotions.filter((p) => p.status === "Active"),
    [promotions]
  );

  const metrics = useMemo(() => {
    const total = promotions.length;
    const activeCount = activePromotions.length;
    const totalUses = promotions.reduce((s, p) => s + (Number(p.usageCount) || 0), 0);
    const inactiveCount = total - activeCount;
    return { total, activeCount, totalUses, inactiveCount };
  }, [promotions, activePromotions.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return promotions.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (audienceFilter !== "all" && (p.audience || "All Buyers") !== audienceFilter) return false;
      if (q) {
        const hay = `${p.code || ""} ${p.title || ""} ${p.audience || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [promotions, statusFilter, audienceFilter, query]);

  function openCreateModal() {
    setEditing(null);
    setCode("");
    setTitle("");
    setType("Percentage");
    setValue("10");
    setMinSpend("50,000");
    setUsageLimit("200");
    setAudience("All Buyers");
    setEndsAt("2027-06-30");
    setStatus("Active");
    setModalOpen(true);
  }

  function openEditModal(promo) {
    setEditing(promo);
    setCode(promo.code || "");
    setTitle(promo.title || "");
    setType(promo.type || "Percentage");
    setValue(
      promo.type === "Fixed"
        ? formatGroupedNumber(promo.value ?? 0)
        : String(promo.value ?? 0)
    );
    setMinSpend(formatGroupedNumber(promo.minSpend ?? 0));
    setUsageLimit(promo.usageLimit != null ? String(promo.usageLimit) : "");
    setAudience(promo.audience || "All Buyers");
    setEndsAt(promo.endsAt || "");
    setStatus(promo.status || "Active");
    setModalOpen(true);
  }

  function handleTypeChange(nextType) {
    setType(nextType);
    if (nextType === "Free Shipping") {
      setValue("0");
    } else if (nextType === "Percentage") {
      const numeric = parseGroupedNumber(value);
      setValue(numeric > 0 && numeric <= 100 ? String(numeric) : "10");
    } else if (nextType === "Fixed") {
      const numeric = parseGroupedNumber(value);
      setValue(numeric >= 100 ? formatGroupedNumber(numeric) : "10,000");
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!cleanCode || cleanCode.length < 2) {
      toast.error("Enter a promo code (at least 2 letters or numbers).");
      return;
    }

    const numericValue =
      type === "Free Shipping"
        ? 0
        : type === "Fixed"
          ? parseGroupedNumber(value)
          : Math.max(0, Number(String(value).replace(/[^\d.]/g, "")) || 0);

    if (type === "Percentage" && (numericValue <= 0 || numericValue > 100)) {
      toast.error("Percentage discount must be between 1% and 100%.");
      return;
    }
    if (type === "Fixed" && numericValue <= 0) {
      toast.error("Enter a valid Naira discount amount.");
      return;
    }

    const numericMinSpend = parseGroupedNumber(minSpend);
    const payload = {
      code: cleanCode,
      title: title.trim() || "Store Campaign",
      type,
      value: numericValue,
      minSpend: numericMinSpend,
      usageLimit: usageLimit.trim() ? Math.max(1, Math.floor(Number(usageLimit))) : null,
      audience,
      endsAt: endsAt.trim(),
      status,
    };

    if (!liveApi) {
      if (editing) {
        const id = editing._id || editing.id;
        setPromotions((prev) =>
          prev.map((p) => ((p._id || p.id) === id ? { ...p, ...payload } : p))
        );
        toast.success("Promotion updated");
      } else {
        addPromotion(payload);
        setPromotions((prev) => [
          { ...payload, id: `promo-${Date.now()}`, usageCount: 0 },
          ...prev,
        ]);
        toast.success("Promotion created");
      }
      setModalOpen(false);
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (editing) {
        const id = editing._id || editing.id;
        const res = await adminApi.updatePromotion(id, payload, token);
        const updated = res?.data || { ...editing, ...payload };
        setPromotions((prev) =>
          prev.map((p) => ((p._id || p.id) === id ? updated : p))
        );
        toast.success(`Updated ${cleanCode}`);
      } else {
        const res = await adminApi.createPromotion(payload, token);
        if (res?.data) setPromotions((prev) => [res.data, ...prev]);
        toast.success(`Created ${cleanCode}`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || "Could not save promotion.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(promo) {
    const nextStatus = promo.status === "Active" ? "Paused" : "Active";
    const id = promo._id || promo.id;
    if (!liveApi) {
      togglePromotionStatus(id);
      setPromotions((prev) =>
        prev.map((p) => ((p._id || p.id) === id ? { ...p, status: nextStatus } : p))
      );
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.updatePromotion(id, { status: nextStatus }, token);
      setPromotions((prev) =>
        prev.map((p) => ((p._id || p.id) === id ? { ...p, status: nextStatus } : p))
      );
      toast.success(`${promo.code} ${nextStatus.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update promotion.");
    }
  }

  async function copyCode(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      toast.success(`Copied ${text}`);
      setTimeout(() => setCopiedCode((c) => (c === text ? "" : c)), 1500);
    } catch {
      toast.error("Could not copy code.");
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Promotions & Codes"
        description={
          isStaff
            ? "View-only list of active and scheduled discount codes. Contact an Admin to create or pause codes."
            : "Create discount codes tied to buyer roles, minimum spend, usage limits, and expiry dates."
        }
        actions={
          isStaff ? (
            <span className="inline-flex h-9 items-center rounded-full border border-[#DCE3EE] bg-[#F6F8FB] px-3.5 text-xs font-semibold text-[#475569]">
              View only
            </span>
          ) : (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857]"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>New Promotion</span>
            </button>
          )
        }
      />

      {/* Live Active Promotions Strip */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
        <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-emerald-500" />
        <div className="flex flex-col gap-3 pl-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>
                {activePromotions.length}{" "}
                {activePromotions.length === 1 ? "active promotion" : "active promotions"} right now
              </span>
            </p>
            {activePromotions.length === 0 ? (
              <p className="mt-1 text-xs text-emerald-900/75">
                No discount codes are currently live at checkout.
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {activePromotions.map((p) => (
                  <button
                    key={p._id || p.id}
                    type="button"
                    onClick={() => copyCode(p.code)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs shadow-2xs transition-colors hover:border-emerald-400"
                  >
                    <span className="font-mono font-bold text-[#0D1A3D]">{p.code}</span>
                    <span className="text-emerald-700 font-semibold">{formatValue(p)}</span>
                    <span className="text-[10.5px] text-[#64748B]">{p.audience || "All Buyers"}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards (Campaigns, Active, and Paused filter table) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "all"
              ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
              : "border-[#E3EAF4] hover:border-[#0D1A3D]/40"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Campaigns</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">All promo codes</p>
        </button>

        <button
          type="button"
          aria-pressed={statusFilter === "Active"}
          onClick={() => setStatusFilter(statusFilter === "Active" ? "all" : "Active")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "Active"
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-[#E3EAF4] hover:border-emerald-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Active Live</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.activeCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Usable at checkout</p>
        </button>

        <div className="min-w-0 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-5">
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Redemptions</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 sm:size-9">
              <Users className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.totalUses}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Times applied to orders</p>
        </div>

        <button
          type="button"
          aria-pressed={statusFilter === "Paused"}
          onClick={() => setStatusFilter(statusFilter === "Paused" ? "all" : "Paused")}
          className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "Paused"
              ? "border-amber-500 ring-2 ring-amber-500/20"
              : "border-[#E3EAF4] hover:border-amber-400"
          }`}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Paused / Inactive</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <Percent className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.inactiveCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Scheduled, paused, or expired</p>
        </button>
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter promotions"
        tabAriaLabel="Promotion status"
        loading={loading}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        tabs={STATUS_TABS.map((tab) => ({
          ...tab,
          count:
            tab.id === "all"
              ? promotions.length
              : promotions.filter((p) => p.status === tab.id).length,
        }))}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search code or campaign"
        searchAriaLabel="Search promotions"
        controls={
          <Select
            value={audienceFilter}
            onValueChange={setAudienceFilter}
            aria-label="Filter by role"
            size="sm"
            popoverWidth="auto"
            leftIcon={Users}
            active={audienceFilter !== "all"}
            className="w-full sm:w-auto sm:min-w-[162px]"
            options={[
              { value: "all", label: "All roles" },
              ...AUDIENCE_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.label,
              })),
            ]}
          />
        }
        summary={
          loading ? (
            "Loading promotions…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "promotion" : "promotions"}
            </>
          )
        }
        chips={[
          statusFilter !== "all" && {
            key: "status",
            label: statusFilter,
            clear: () => setStatusFilter("all"),
          },
          audienceFilter !== "all" && {
            key: "audience",
            label: AUDIENCE_OPTIONS.find((a) => a.value === audienceFilter)?.label || audienceFilter,
            clear: () => setAudienceFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setStatusFilter("all");
          setAudienceFilter("all");
          setQuery("");
        }}
      />

      {/* Unified Promotions Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Tag className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching promotions
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Create a new promo code tied to any buyer role, usage limit, or discount value.
            </p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full table-fixed border-collapse text-left text-sm tabular-nums xl:table-auto">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                  <th className={`${isStaff ? "w-[20%]" : "w-[17%]"} py-3 pl-3.5 pr-1.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-6 xl:pr-3 xl:text-[11px] xl:tracking-[0.09em]`}>
                    Code
                  </th>
                  <th className={`${isStaff ? "w-[32%]" : "w-[25%]"} px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]`}>
                    Campaign
                  </th>
                  <th className={`${isStaff ? "w-[18%]" : "w-[14%]"} px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]`}>
                    Discount
                  </th>
                  <th className="hidden px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] xl:table-cell">
                    Role / Audience
                  </th>
                  <th className={`${isStaff ? "w-[16%]" : "w-[14%]"} px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]`}>
                    Usage
                  </th>
                  <th className={`${isStaff ? "w-[14%]" : "w-[13%]"} px-1.5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:px-3 xl:py-3.5 xl:text-[11px] xl:tracking-[0.09em]`}>
                    Status
                  </th>
                  {!isStaff && (
                    <th className="w-[17%] py-3 pl-1 pr-3 text-right text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#5B6C84] xl:w-auto xl:py-3.5 xl:pl-3 xl:pr-6 xl:text-[11px] xl:tracking-[0.09em]">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EEF5]">
                {filtered.map((p) => {
                  const used = Number(p.usageCount) || 0;
                  const limit = p.usageLimit != null ? Number(p.usageLimit) : null;
                  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
                  const audStyle =
                    AUDIENCE_BADGE[p.audience] || "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]";

                  return (
                    <tr key={p._id || p.id} className="odd:bg-white even:bg-[#F8FAFC] transition-colors duration-150 hover:bg-[#EBF2FC]">
                      <td className="whitespace-nowrap py-3 xl:py-4 pl-3.5 xl:pl-6 pr-3 align-middle">
                        <button
                          type="button"
                          onClick={() => copyCode(p.code)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-bold text-[#0D1A3D] hover:border-[#0D1A3D] hover:bg-[#EEF2FA]"
                          title="Click to copy code"
                        >
                          <span>{p.code}</span>
                          {copiedCode === p.code ? (
                            <Check className="size-3 text-emerald-600" />
                          ) : (
                            <Copy className="size-3 text-[#94A3B8]" />
                          )}
                        </button>
                      </td>
                      <td className="px-1.5 py-3 align-middle xl:px-3 xl:py-4">
                        <p className="truncate text-[13px] font-semibold text-[#0D1A3D] xl:text-sm">{p.title}</p>
                        <p className="mt-0.5 truncate text-[10.5px] text-[#64748B] xl:text-[11px]">
                          Min {formatNaira(p.minSpend || 0)}
                          {p.endsAt ? ` · Ends ${p.endsAt}` : ""}
                        </p>
                      </td>
                      <td className="px-1.5 py-3 align-middle xl:whitespace-nowrap xl:px-3 xl:py-4">
                        <span className="inline-flex max-w-full truncate rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200 xl:px-2.5 xl:text-xs">
                          {formatValue(p)}
                        </span>
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-3 align-middle xl:table-cell xl:py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${audStyle}`}
                        >
                          {p.audience || "All Buyers"}
                        </span>
                      </td>
                      <td className="px-1.5 py-3 align-middle xl:px-3 xl:py-4">
                        <div className="min-w-0 xl:min-w-[110px]">
                          <p className="text-xs font-semibold text-[#0D1A3D]">
                            {used} / {limit ?? "∞"}
                          </p>
                          {limit ? (
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 90 ? "bg-rose-500" : pct >= 60 ? "bg-amber-500" : "bg-sky-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          ) : (
                            <p className="text-[10.5px] text-[#94A3B8]">Unlimited</p>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 xl:py-4 align-middle">
                        <StatusBadge status={p.status} />
                      </td>
                      {!isStaff && (
                        <td className="whitespace-nowrap py-3 pl-1 pr-3 text-right align-middle xl:py-4 xl:pl-3 xl:pr-6">
                          <div className="inline-flex items-center justify-end gap-1 xl:gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              aria-label={`Edit promo ${p.code}`}
                              className="inline-flex size-8 cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-full border border-[#DCE3EE] bg-white text-[11.5px] font-semibold text-[#0D1A3D] hover:bg-[#F7F9FC] xl:h-8 xl:w-auto xl:px-3"
                            >
                              <Pencil className="size-3" />
                              <span className="hidden xl:inline">Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggle(p)}
                              className={`inline-flex h-8 cursor-pointer touch-manipulation items-center gap-1 rounded-full px-2 text-[11px] font-semibold transition-colors xl:px-3 xl:text-[11.5px] ${
                                p.status === "Active"
                                  ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {p.status === "Active" ? (
                                <>
                                  <PauseCircle className="size-3.5 shrink-0" />
                                  <span className="hidden xl:inline">Pause</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="size-3.5 shrink-0" />
                                  <span className="hidden xl:inline">Activate</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <ul className="divide-y divide-[#EDF1F7] md:hidden">
            {filtered.map((p) => {
              const used = Number(p.usageCount) || 0;
              const limit = p.usageLimit != null ? Number(p.usageLimit) : null;
              const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
              const audStyle =
                AUDIENCE_BADGE[p.audience] || "bg-[#EEF2FA] text-[#0D1A3D] ring-[#DCE3EE]";
              return (
                <li key={p._id || p.id} className="space-y-3 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => copyCode(p.code)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-bold text-[#0D1A3D]"
                      >
                        <span>{p.code}</span>
                        {copiedCode === p.code ? (
                          <Check className="size-3 text-emerald-600" />
                        ) : (
                          <Copy className="size-3 text-[#94A3B8]" />
                        )}
                      </button>
                      <p className="mt-1.5 truncate font-display text-sm font-semibold text-[#0D1A3D]">
                        {p.title}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                        Min {formatNaira(p.minSpend || 0)}
                        {p.endsAt ? ` · Ends ${p.endsAt}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      {formatValue(p)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${audStyle}`}
                    >
                      {p.audience || "All Buyers"}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>

                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#64748B]">Usage</span>
                      <span className="font-semibold text-[#0D1A3D]">
                        {used} / {limit ?? "∞"}
                      </span>
                    </div>
                    {limit ? (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBF3]">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 90 ? "bg-rose-500" : pct >= 60 ? "bg-amber-500" : "bg-sky-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>

                  {!isStaff && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white text-xs font-semibold text-[#0D1A3D] active:scale-[0.98]"
                      >
                        <Pencil className="size-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(p)}
                        className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-semibold active:scale-[0.98] ${
                          p.status === "Active"
                            ? "border border-amber-200 bg-amber-50 text-amber-800"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {p.status === "Active" ? (
                          <>
                            <PauseCircle className="size-3.5" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="size-3.5" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          </>
        )}
      </div>

      {/* Create / Edit Promotion Modal */}
      <DialogPrimitive.Root open={modalOpen} onOpenChange={setModalOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[93dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-22px_60px_-15px_rgba(13,26,61,0.38)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,610px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {(() => {
              const previewVal =
                type === "Free Shipping"
                  ? 0
                  : type === "Fixed"
                    ? parseGroupedNumber(value)
                    : Math.max(0, Number(String(value).replace(/[^\d.]/g, "")) || 0);
              const previewMin = parseGroupedNumber(minSpend);
              const sampleOrder = Math.max(100000, previewMin || 100000);
              const sampleSave =
                type === "Free Shipping"
                  ? 0
                  : type === "Fixed"
                    ? Math.min(sampleOrder, previewVal)
                    : Math.round((sampleOrder * Math.min(100, previewVal)) / 100);
              const fixedExceedsMin = type === "Fixed" && previewMin > 0 && previewVal >= previewMin;

              return (
                <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
                  {/* Header */}
                  <div className="relative shrink-0 bg-gradient-to-r from-[#0D1A3D] via-[#132556] to-[#0D1A3D] px-5 pb-4 pt-2.5 text-white sm:px-6 sm:py-5">
                    <span
                      aria-hidden="true"
                      className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
                    />
                    <div className="flex items-start justify-between gap-4 pr-8">
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#EAD08B]">
                          {editing ? "Edit Campaign" : "New Campaign"}
                        </p>
                        <DialogPrimitive.Title className="mt-0.5 font-display text-lg font-semibold text-white sm:text-xl">
                          {editing ? editing.code : "Create Promotion Code"}
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Description className="mt-0.5 text-xs text-white/70">
                          {editing
                            ? `Updated discounts apply to new orders immediately · ${Number(editing.usageCount) || 0} used so far.`
                            : "Configure discount price, eligible buyer tier, minimum spend, and expiry."}
                        </DialogPrimitive.Description>
                      </div>
                    </div>
                    <DialogPrimitive.Close
                      aria-label="Close modal"
                      className="absolute right-4 top-4 inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/12 hover:text-white"
                    >
                      <X className="size-4" />
                    </DialogPrimitive.Close>
                  </div>

                  {/* Scrollable Body */}
                  <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">
                    {/* Live Ticket Preview */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#C9A24B]/60 bg-[#FEFBF3] px-4 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#0D1A3D] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#EAD08B]">
                            {code.trim().toUpperCase() || "PROMOCODE"}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200 tabular-nums">
                            {type === "Free Shipping"
                              ? "Free shipping"
                              : type === "Fixed"
                                ? `${formatNaira(previewVal)} off`
                                : `${previewVal}% off`}
                          </span>
                          <StatusBadge status={status} />
                        </div>
                        <p className="mt-1.5 truncate text-xs font-medium text-[#5E5238]">
                          {title.trim() || "Store Campaign"} ·{" "}
                          {previewMin > 0 ? `Min ${formatNaira(previewMin)}` : "No minimum spend"} ·{" "}
                          {audience}
                          {endsAt ? ` · Ends ${formatReadableDate(endsAt)}` : " · No expiry"}
                        </p>
                      </div>
                      {type !== "Free Shipping" && previewVal > 0 && (
                        <div className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-right ring-1 ring-[#E6CFA0]/70 tabular-nums">
                          <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#8E6514]">
                            On {formatNaira(sampleOrder)}
                          </p>
                          <p className="text-xs font-bold text-[#0D1A3D]">
                            Pays {formatNaira(Math.max(0, sampleOrder - sampleSave))}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Section 1: Identity */}
                    <div className="grid gap-4 sm:grid-cols-[1.1fr_0.9fr]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="pm-code" className="text-xs font-semibold text-[#0D1A3D]">
                            Promo Code
                          </label>
                          {!editing && (
                            <button
                              type="button"
                              onClick={() => setCode(generatePromoCode())}
                              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#8E6514] hover:text-[#0D1A3D]"
                            >
                              <Wand2 className="size-3" aria-hidden="true" />
                              <span>Generate</span>
                            </button>
                          )}
                        </div>
                        <input
                          id="pm-code"
                          type="text"
                          required
                          disabled={Boolean(editing)}
                          value={code}
                          onChange={(e) =>
                            setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                          }
                          placeholder="DISTRO10"
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-base sm:text-sm font-bold uppercase tracking-wider text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none disabled:bg-[#F1F5FA] disabled:text-[#64748B]"
                        />
                      </div>

                      <div>
                        <label htmlFor="pm-status" className="block text-xs font-semibold text-[#0D1A3D]">
                          Status
                        </label>
                        <Select
                          id="pm-status"
                          value={status}
                          onValueChange={setStatus}
                          size="md"
                          className="mt-1.5 h-11"
                          options={[
                            { value: "Active", label: "Active", dot: "bg-emerald-500" },
                            { value: "Scheduled", label: "Scheduled", dot: "bg-sky-500" },
                            { value: "Paused", label: "Paused", dot: "bg-amber-500" },
                            { value: "Expired", label: "Expired", dot: "bg-slate-400" },
                          ]}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="pm-title" className="block text-xs font-semibold text-[#0D1A3D]">
                        Campaign Name
                      </label>
                      <input
                        id="pm-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Distributor Restock Bonus"
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Section 2: Discount Type Segmented Control + Proper Price Input */}
                    <div className="space-y-3 rounded-2xl border border-[#E5EBF3] bg-[#FAFBFD] p-4">
                      <p className="text-xs font-semibold text-[#0D1A3D]">Discount Offer</p>

                      <div
                        role="radiogroup"
                        aria-label="Discount type"
                        className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#DCE3EE] bg-white p-1"
                      >
                        {PROMO_TYPE_TABS.map((tab) => {
                          const Icon = tab.icon;
                          const active = type === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => handleTypeChange(tab.id)}
                              className={`inline-flex h-9 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg px-2 text-[11.5px] font-semibold transition-[color,background-color,border-color,opacity,transform] sm:text-xs ${
                                active
                                  ? "bg-[#0D1A3D] text-white shadow-xs"
                                  : "text-[#5B6C84] hover:bg-[#F4F6FA] hover:text-[#0D1A3D]"
                              }`}
                            >
                              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {type === "Free Shipping" ? (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
                          Eligible buyers receive free shipping at checkout when they meet the minimum spend below.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <label
                            htmlFor="pm-value"
                            className="block text-xs font-semibold text-[#334155]"
                          >
                            {type === "Fixed" ? "Discount Price (₦)" : "Discount Percentage (%)"}
                          </label>
                          <div className="relative">
                            {type === "Fixed" && (
                              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-sm font-bold text-[#64748B]">
                                ₦
                              </span>
                            )}
                            <input
                              id="pm-value"
                              type="text"
                              inputMode={type === "Fixed" ? "numeric" : "decimal"}
                              required
                              value={value}
                              onChange={(e) => {
                                if (type === "Fixed") {
                                  setValue(formatGroupedNumber(e.target.value));
                                } else {
                                  const cleaned = e.target.value.replace(/[^\d.]/g, "");
                                  const num = Number(cleaned);
                                  if (!cleaned || (Number.isFinite(num) && num <= 100)) {
                                    setValue(cleaned);
                                  }
                                }
                              }}
                              placeholder={type === "Fixed" ? "10,000" : "10"}
                              className={`h-11 w-full rounded-xl border border-[#DCE3EE] bg-white text-base font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none ${
                                type === "Fixed" ? "pl-8 pr-4" : "pl-4 pr-9"
                              }`}
                            />
                            {type === "Percentage" && (
                              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-display text-sm font-bold text-[#64748B]">
                                %
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {(type === "Fixed" ? FIXED_PRESETS : PERCENT_PRESETS).map((preset) => {
                              const selected = previewVal === preset;
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    setValue(
                                      type === "Fixed"
                                        ? formatGroupedNumber(preset)
                                        : String(preset)
                                    )
                                  }
                                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                                    selected
                                      ? "bg-[#0D1A3D] text-white"
                                      : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D]"
                                  }`}
                                >
                                  {type === "Fixed" ? formatNaira(preset) : `${preset}%`}
                                </button>
                              );
                            })}
                          </div>

                          {fixedExceedsMin && (
                            <p className="text-[11px] font-medium text-amber-800">
                              Heads up: discount ({formatNaira(previewVal)}) is equal to or higher than the minimum spend ({formatNaira(previewMin)}).
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Section 3: Minimum Order Price (Formatted Naira) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="pm-min" className="text-xs font-semibold text-[#0D1A3D]">
                          Minimum Order Spend (₦)
                        </label>
                        {previewMin > 0 && (
                          <button
                            type="button"
                            onClick={() => setMinSpend("0")}
                            className="cursor-pointer text-[11px] font-medium text-[#64748B] hover:text-[#0D1A3D]"
                          >
                            Clear minimum
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-sm font-bold text-[#64748B]">
                          ₦
                        </span>
                        <input
                          id="pm-min"
                          type="text"
                          inputMode="numeric"
                          value={minSpend}
                          onChange={(e) => setMinSpend(formatGroupedNumber(e.target.value))}
                          placeholder="0 (no minimum)"
                          className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-8 pr-4 text-base sm:text-sm font-bold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {MIN_SPEND_PRESETS.map((preset) => {
                          const selected = previewMin === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setMinSpend(formatGroupedNumber(preset))}
                              className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                                selected
                                  ? "bg-[#0D1A3D] text-white"
                                  : "border border-[#E3EAF4] bg-white text-[#475569] hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D]"
                              }`}
                            >
                              {preset === 0 ? "No min" : formatNaira(preset)}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Section 4: Audience, Usage Limit & Expiry */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="pm-audience" className="block text-xs font-semibold text-[#0D1A3D]">
                          Eligible Buyer Role
                        </label>
                        <Select
                          id="pm-audience"
                          value={audience}
                          onValueChange={setAudience}
                          size="md"
                          leftIcon={Users}
                          className="mt-1.5 h-11"
                          options={AUDIENCE_OPTIONS.map((opt) => ({
                            value: opt.value,
                            label: opt.label,
                          }))}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="pm-limit" className="text-xs font-semibold text-[#0D1A3D]">
                            Usage Limit
                          </label>
                          <button
                            type="button"
                            onClick={() => setUsageLimit((prev) => (prev.trim() ? "" : "100"))}
                            className="cursor-pointer text-[11px] font-semibold text-[#64748B] hover:text-[#0D1A3D]"
                          >
                            {usageLimit.trim() ? "Set unlimited" : "Set limit"}
                          </button>
                        </div>
                        <input
                          id="pm-limit"
                          type="number"
                          min="1"
                          inputMode="numeric"
                          placeholder="Unlimited"
                          value={usageLimit}
                          onChange={(e) => setUsageLimit(e.target.value)}
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="pm-end" className="text-xs font-semibold text-[#0D1A3D]">
                            Expiry Date
                          </label>
                          {endsAt && (
                            <button
                              type="button"
                              onClick={() => setEndsAt("")}
                              className="cursor-pointer text-[11px] font-semibold text-[#64748B] hover:text-[#0D1A3D]"
                            >
                              No expiry
                            </button>
                          )}
                        </div>
                        <div className="relative mt-1.5">
                          <Calendar
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#64748B]"
                            aria-hidden="true"
                          />
                          <input
                            id="pm-end"
                            type="date"
                            value={endsAt}
                            onChange={(e) => setEndsAt(e.target.value)}
                            className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-3 text-base sm:text-sm text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sticky Action Footer */}
                  <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 sm:pb-4">
                    <p className="hidden text-xs text-[#64748B] sm:block">
                      {editing ? "Changes go live immediately at checkout." : "Ready to share with buyers."}
                    </p>
                    <div className="flex w-full items-center justify-end gap-2.5 sm:w-auto">
                      <Button
                        type="button"
                        variant="outlineWhite"
                        size="sm"
                        shape="pill"
                        onClick={() => setModalOpen(false)}
                        className="h-10 px-4 text-xs font-semibold normal-case tracking-normal"
                      >
                        Cancel
                      </Button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] disabled:opacity-60 sm:flex-none"
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>{saving ? "Saving..." : editing ? "Save Promotion" : "Create Code"}</span>
                      </button>
                    </div>
                  </div>
                </form>
              );
            })()}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
