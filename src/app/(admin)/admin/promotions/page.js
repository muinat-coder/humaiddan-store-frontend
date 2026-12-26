"use client";

import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  CheckCircle2,
  Copy,
  PauseCircle,
  Pencil,
  Percent,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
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
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Active", label: "Active", activeClass: "bg-emerald-700 text-white" },
  { id: "Scheduled", label: "Scheduled", activeClass: "bg-sky-700 text-white" },
  { id: "Paused", label: "Paused", activeClass: "bg-amber-600 text-white" },
  { id: "Expired", label: "Expired", activeClass: "bg-rose-700 text-white" },
];

function formatValue(promo) {
  if (promo.type === "Percentage") return `${promo.value}% off`;
  if (promo.type === "Fixed") return `${formatNaira(promo.value)} off`;
  return "Free shipping";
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
    setMinSpend("30000");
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
    setValue(String(promo.value ?? 0));
    setMinSpend(String(promo.minSpend ?? 0));
    setUsageLimit(promo.usageLimit != null ? String(promo.usageLimit) : "");
    setAudience(promo.audience || "All Buyers");
    setEndsAt(promo.endsAt || "");
    setStatus(promo.status || "Active");
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      toast.error("Enter a promo code.");
      return;
    }

    const payload = {
      code: cleanCode,
      title: title.trim() || "Store Campaign",
      type,
      value: type === "Free Shipping" ? 0 : Math.max(0, Number(value) || 0),
      minSpend: Math.max(0, Number(minSpend) || 0),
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

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Campaigns</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.total}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">All promo codes</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Active Live</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.activeCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Usable at checkout</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Redemptions</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Users className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.totalUses}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Times applied to orders</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Paused / Inactive</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Percent className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.inactiveCount}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Scheduled, paused, or expired</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? promotions.length
                : promotions.filter((p) => p.status === tab.id).length;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? tab.activeClass
                    : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-[#F4F7FC] text-[#4A607A]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={audienceFilter}
            onValueChange={setAudienceFilter}
            aria-label="Filter by role"
            size="sm"
            shape="pill"
            popoverWidth="auto"
            leftIcon={Users}
            active={audienceFilter !== "all"}
            className="w-full sm:w-auto sm:min-w-[152px]"
            options={[
              { value: "all", label: "All roles" },
              ...AUDIENCE_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.label,
              })),
            ]}
          />

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or campaign…"
              className="h-9 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-8 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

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
            <table className="w-full min-w-[920px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#DCE4F0] bg-[#F1F5FA]">
                  <th className="py-3.5 pl-6 pr-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Code
                  </th>
                  <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Campaign
                  </th>
                  <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Discount Value
                  </th>
                  <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Role / Audience
                  </th>
                  <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Usage Limit
                  </th>
                  <th className="px-3 py-3.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                    Status
                  </th>
                  {!isStaff && (
                    <th className="py-3.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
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
                      <td className="whitespace-nowrap py-4 pl-6 pr-3 align-middle">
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
                      <td className="px-3 py-4 align-middle">
                        <p className="font-semibold text-[#0D1A3D]">{p.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          Min spend {formatNaira(p.minSpend || 0)}
                          {p.endsAt ? ` · Ends ${p.endsAt}` : ""}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 align-middle">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          {formatValue(p)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 align-middle">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${audStyle}`}
                        >
                          {p.audience || "All Buyers"}
                        </span>
                      </td>
                      <td className="px-3 py-4 align-middle">
                        <div className="min-w-[110px]">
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
                      <td className="whitespace-nowrap px-3 py-4 align-middle">
                        <StatusBadge status={p.status} />
                      </td>
                      {!isStaff && (
                        <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right align-middle">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#0D1A3D] hover:bg-[#F7F9FC]"
                            >
                              <Pencil className="size-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggle(p)}
                              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold transition-colors ${
                                p.status === "Active"
                                  ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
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
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90vh] sm:w-[min(94vw,520px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            <form onSubmit={handleSave}>
              <div className="relative bg-[#0D1A3D] px-5 pb-4 pt-2.5 text-white sm:px-6 sm:py-5">
                <span
                  aria-hidden="true"
                  className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
                />
                <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                  {editing ? `Edit Promo: ${editing.code}` : "Create Promotion Code"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs text-white/70">
                  Tie this discount code to a specific buyer role, value, spend threshold, and redemption limit.
                </DialogPrimitive.Description>
                <DialogPrimitive.Close
                  aria-label="Close modal"
                  className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <X className="size-4" />
                </DialogPrimitive.Close>
              </div>

              <div className="space-y-4 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pm-code" className="block text-xs font-semibold text-[#0D1A3D]">
                      Promo Code
                    </label>
                    <input
                      id="pm-code"
                      type="text"
                      required
                      disabled={Boolean(editing)}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="DISTRO10"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-sm uppercase text-[#0D1A3D] disabled:opacity-60"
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
                      className="mt-1.5"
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
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pm-type" className="block text-xs font-semibold text-[#0D1A3D]">
                      Discount Type
                    </label>
                    <Select
                      id="pm-type"
                      value={type}
                      onValueChange={setType}
                      size="md"
                      className="mt-1.5"
                      options={[
                        { value: "Percentage", label: "Percentage (%)" },
                        { value: "Fixed", label: "Fixed Amount (₦)" },
                        { value: "Free Shipping", label: "Free Shipping" },
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="pm-value" className="block text-xs font-semibold text-[#0D1A3D]">
                      {type === "Fixed" ? "Discount Value (₦)" : type === "Percentage" ? "Discount Value (%)" : "Value"}
                    </label>
                    <input
                      id="pm-value"
                      type="number"
                      min="0"
                      disabled={type === "Free Shipping"}
                      value={type === "Free Shipping" ? "0" : value}
                      onChange={(e) => setValue(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-bold text-[#0D1A3D] tabular-nums disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pm-audience" className="block text-xs font-semibold text-[#0D1A3D]">
                    Eligible Buyer Role
                  </label>
                  <Select
                    id="pm-audience"
                    value={audience}
                    onValueChange={setAudience}
                    size="md"
                    className="mt-1.5"
                    options={AUDIENCE_OPTIONS.map((opt) => ({
                      value: opt.value,
                      label: opt.label,
                    }))}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="pm-min" className="block text-xs font-semibold text-[#0D1A3D]">
                      Min Spend (₦)
                    </label>
                    <input
                      id="pm-min"
                      type="number"
                      min="0"
                      value={minSpend}
                      onChange={(e) => setMinSpend(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0D1A3D] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pm-limit" className="block text-xs font-semibold text-[#0D1A3D]">
                      Usage Limit
                    </label>
                    <input
                      id="pm-limit"
                      type="number"
                      min="1"
                      placeholder="Unlimited"
                      value={usageLimit}
                      onChange={(e) => setUsageLimit(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0D1A3D] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pm-end" className="block text-xs font-semibold text-[#0D1A3D]">
                      Expiry Date
                    </label>
                    <input
                      id="pm-end"
                      type="date"
                      value={endsAt}
                      onChange={(e) => setEndsAt(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-2.5 text-xs text-[#0D1A3D]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                <Button
                  type="button"
                  variant="outlineWhite"
                  size="sm"
                  shape="pill"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editing ? "Save Promotion" : "Create Code"}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
