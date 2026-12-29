"use client";

import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  Clock3,
  Globe,
  MapPin,
  PauseCircle,
  Pencil,
  PlayCircle,
  Truck,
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

export default function AdminShippingPage() {
  const { shippingZones: mockZones, toggleShippingZone } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [zones, setZones] = useState(liveApi ? [] : mockZones);
  const [loading, setLoading] = useState(liveApi);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  // Edit Zone Modal
  const [editing, setEditing] = useState(null);
  const [formName, setFormName] = useState("");
  const [formMode, setFormMode] = useState("");
  const [formEta, setFormEta] = useState("");
  const [formStandard, setFormStandard] = useState("0");
  const [formExpress, setFormExpress] = useState("0");
  const [formFreeOver, setFormFreeOver] = useState("");
  const [formStates, setFormStates] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    adminApi
      .getShippingZones()
      .then((res) => {
        if (active) setZones(res?.data || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Could not load shipping zones.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [liveApi]);

  async function handleToggle(zone) {
    const key = zone.id || zone._id;
    const nextActive = !zone.active;
    if (!liveApi) {
      toggleShippingZone(key);
      setZones((prev) =>
        prev.map((z) => ((z.id || z._id) === key ? { ...z, active: nextActive } : z))
      );
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.updateShippingZone(key, { active: nextActive }, token);
      setZones((prev) =>
        prev.map((z) => ((z.id || z._id) === key ? { ...z, active: nextActive } : z))
      );
      toast.success(`${zone.name} ${nextActive ? "enabled" : "paused"}`);
    } catch (err) {
      toast.error(err.message || "Could not update zone.");
    }
  }

  function openEditModal(zone) {
    setEditing(zone);
    setFormName(zone.name || "");
    setFormMode(zone.deliveryMode || "Interstate Park / Waybill");
    setFormEta(zone.eta || "");
    setFormStandard(String(zone.standardRate ?? 0));
    setFormExpress(String(zone.expressRate ?? 0));
    setFormFreeOver(zone.freeOver != null ? String(zone.freeOver) : "");
    setFormStates(Array.isArray(zone.states) ? zone.states.join(", ") : "");
    setFormActive(zone.active !== false);
  }

  async function handleSaveZone(e) {
    e.preventDefault();
    if (!editing) return;
    const key = editing.id || editing._id;
    const patch = {
      name: formName.trim(),
      deliveryMode: formMode.trim(),
      eta: formEta.trim(),
      standardRate: Math.max(0, Number(formStandard) || 0),
      expressRate: Math.max(0, Number(formExpress) || 0),
      freeOver: formFreeOver.trim() ? Math.max(0, Number(formFreeOver)) : null,
      states: formStates
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      active: formActive,
    };

    if (!liveApi) {
      setZones((prev) =>
        prev.map((z) => ((z.id || z._id) === key ? { ...z, ...patch } : z))
      );
      toast.success("Zone updated");
      setEditing(null);
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.updateShippingZone(key, patch, token);
      const updated = res?.data || { ...editing, ...patch };
      setZones((prev) =>
        prev.map((z) => ((z.id || z._id) === key ? updated : z))
      );
      toast.success(`${patch.name} updated & storefront refreshed`);
      setEditing(null);
    } catch (err) {
      toast.error(err.message || "Could not update zone.");
    } finally {
      setSaving(false);
    }
  }

  const metrics = useMemo(() => {
    const total = zones.length;
    const activeCount = zones.filter((z) => z.active !== false).length;
    const pausedCount = total - activeCount;
    const uniqueStates = new Set();
    for (const z of zones) {
      if (Array.isArray(z.states)) {
        for (const s of z.states) uniqueStates.add(s);
      }
    }
    return { total, activeCount, pausedCount, statesCount: uniqueStates.size };
  }, [zones]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return zones.filter((z) => {
      if (statusFilter === "Active" && !z.active) return false;
      if (statusFilter === "Paused" && z.active) return false;
      if (q) {
        const hay = [z.name, z.deliveryMode, z.eta, ...(z.states || [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [zones, statusFilter, query]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Shipping Zones"
        description="Manage Nigerian delivery regions, covered states, park/rider rates, and transit estimates from Abule Egba, Lagos."
      />

      {/* Store Dispatch Policy Strip */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DCE3EE] bg-[#F8FAFD] px-5 py-4 text-xs text-[#0D1A3D]">
        <span aria-hidden="true" className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-accent-500" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-2">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Truck className="size-4 text-[#8E6514]" aria-hidden="true" />
            <span>Dispatch: Mon-Fri, 9:00 AM-6:00 PM WAT</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF8EA] px-2.5 py-0.5 font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
            Park delivery: Tue & Fri only
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-800 ring-1 ring-inset ring-sky-200">
            <Globe className="size-3" aria-hidden="true" />
            <span>International: By quote</span>
          </span>
        </div>
      </div>

      {/* 4 KPI Cards (Total, Active, and Paused filter zones) */}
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
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Total Regions</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
              <Truck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.total}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Configured delivery zones</p>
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
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Active Zones</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-9">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.activeCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Accepting orders</p>
        </button>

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
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">Paused Zones</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] sm:size-9">
              <PauseCircle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.pausedCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Temporarily disabled</p>
        </button>

        <div className="min-w-0 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.04)] sm:p-5">
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">States Covered</p>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 sm:size-9">
              <MapPin className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 font-display text-[1.4rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
            {loading ? <KpiValueSkeleton /> : metrics.statesCount}
          </p>
          <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">Nigerian states mapped</p>
        </div>
      </div>

      <AdminFilterPanel
        ariaLabel="Filter shipping zones"
        tabAriaLabel="Zone status"
        loading={loading}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        tabs={[
          { id: "all", label: "All", count: zones.length, dot: null },
          { id: "Active", label: "Active", count: metrics.activeCount, dot: "bg-emerald-500" },
          { id: "Paused", label: "Paused", count: metrics.pausedCount, dot: "bg-slate-400" },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search region or state"
        searchAriaLabel="Search shipping zones"
        summary={
          loading ? (
            "Loading shipping zones…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "zone" : "zones"}
            </>
          )
        }
        chips={[
          statusFilter !== "all" && {
            key: "status",
            label: statusFilter,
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

      {/* Zone Cards */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((zone) => {
            const isActive = zone.active !== false;
            return (
              <article
                key={zone.id || zone._id}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-all hover:border-[#CFD8E6] hover:shadow-[0_12px_28px_-18px_rgba(13,26,61,0.16)]"
              >
                <div className="flex flex-1 flex-col p-4 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                        {zone.name}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FA] px-2.5 py-0.5 font-semibold text-[#0D1A3D]">
                          <Truck className="size-3" aria-hidden="true" />
                          <span>{zone.deliveryMode || "Interstate Park / Waybill"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3.5 text-[#94A3B8]" aria-hidden="true" />
                          <span>{zone.eta || "2-5 working days"}</span>
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={isActive ? "Active" : "Paused"} />
                  </div>

                  {/* Rate Grid */}
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#EEF2F7] bg-[#F8FAFC] p-4 text-xs tabular-nums sm:grid-cols-3">
                    <div>
                      <p className="text-[#64748B]">Standard</p>
                      <p className="mt-0.5 font-display text-base font-bold text-[#0D1A3D]">
                        {formatNaira(zone.standardRate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B]">Express</p>
                      <p className="mt-0.5 font-display text-base font-bold text-sky-800">
                        {formatNaira(zone.expressRate)}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[#64748B]">Free Over</p>
                      <p className="mt-0.5 font-display text-sm font-bold text-emerald-700">
                        {zone.freeOver ? formatNaira(zone.freeOver) : "Quote"}
                      </p>
                    </div>
                  </div>

                  {/* States */}
                  {Array.isArray(zone.states) && zone.states.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {zone.states.map((st) => (
                        <span
                          key={st}
                          className="rounded-full border border-[#E5EBF3] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569]"
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EEF2F7] pt-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(zone)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                    >
                      <Pencil className="size-3" aria-hidden="true" />
                      <span>Edit zone</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggle(zone)}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {isActive ? (
                        <>
                          <PauseCircle className="size-3.5" aria-hidden="true" />
                          <span>Pause zone</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="size-3.5" aria-hidden="true" />
                          <span>Enable zone</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Zone Modal */}
      <DialogPrimitive.Root
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,520px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
            {editing && (
              <form onSubmit={handleSaveZone}>
                <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                  <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                    Edit Zone: {editing.name}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-1 text-xs text-white/70">
                    Adjust rates, transit timelines, delivery mode, and covered Nigerian states.
                  </DialogPrimitive.Description>
                  <DialogPrimitive.Close
                    aria-label="Close modal"
                    className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    <X className="size-4" />
                  </DialogPrimitive.Close>
                </div>

                <div className="space-y-4 p-6">
                  <div>
                    <label htmlFor="sz-name" className="block text-xs font-semibold text-[#0D1A3D]">
                      Zone Name
                    </label>
                    <input
                      id="sz-name"
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sz-mode" className="block text-xs font-semibold text-[#0D1A3D]">
                        Delivery Mode
                      </label>
                      <input
                        id="sz-mode"
                        type="text"
                        value={formMode}
                        onChange={(e) => setFormMode(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-xs text-[#0D1A3D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="sz-eta" className="block text-xs font-semibold text-[#0D1A3D]">
                        ETA Timeline
                      </label>
                      <input
                        id="sz-eta"
                        type="text"
                        value={formEta}
                        onChange={(e) => setFormEta(e.target.value)}
                        placeholder="e.g. 2-4 working days"
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-xs text-[#0D1A3D]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="sz-std" className="block text-xs font-semibold text-[#0D1A3D]">
                        Standard (₦)
                      </label>
                      <input
                        id="sz-std"
                        type="number"
                        min="0"
                        value={formStandard}
                        onChange={(e) => setFormStandard(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-xs font-bold text-[#0D1A3D] tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="sz-exp" className="block text-xs font-semibold text-[#0D1A3D]">
                        Express (₦)
                      </label>
                      <input
                        id="sz-exp"
                        type="number"
                        min="0"
                        value={formExpress}
                        onChange={(e) => setFormExpress(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-xs font-bold text-[#0D1A3D] tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="sz-free" className="block text-xs font-semibold text-[#0D1A3D]">
                        Free Over (₦)
                      </label>
                      <input
                        id="sz-free"
                        type="number"
                        min="0"
                        placeholder="None"
                        value={formFreeOver}
                        onChange={(e) => setFormFreeOver(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base sm:text-xs font-semibold text-[#0D1A3D] tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="sz-states" className="block text-xs font-semibold text-[#0D1A3D]">
                      Covered States <span className="font-normal text-[#64748B]">(comma-separated)</span>
                    </label>
                    <textarea
                      id="sz-states"
                      rows={2}
                      value={formStates}
                      onChange={(e) => setFormStates(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0D1A3D]"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0D1A3D]">
                    <input
                      type="checkbox"
                      checked={formActive}
                      onChange={(e) => setFormActive(e.target.checked)}
                      className="size-4 rounded accent-[#0D1A3D]"
                    />
                    <span>Zone is active and accepting orders</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                  <Button
                    type="button"
                    variant="outlineWhite"
                    size="sm"
                    shape="pill"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Zone"}
                  </button>
                </div>
              </form>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
