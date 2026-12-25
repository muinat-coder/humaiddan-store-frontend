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
  Search,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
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
        description="Manage Nigerian delivery regions, covered states, park/rider rates, and transit estimates from Abulegba, Lagos."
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

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-[#0D1A3D]" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Total Regions</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Truck className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Configured delivery zones</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Active Zones</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.activeCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Accepting orders</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">Paused Zones</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <PauseCircle className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.pausedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Temporarily disabled</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-sky-500" />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-medium text-[#5B6C84]">States Covered</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <MapPin className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums">
            {metrics.statesCount}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Nigerian states mapped</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex gap-1.5">
          {[
            { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
            { id: "Active", label: "Active", activeClass: "bg-emerald-700 text-white" },
            { id: "Paused", label: "Paused", activeClass: "bg-slate-700 text-white" },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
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

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search region or state…"
            className="h-9 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-8 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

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
                className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all hover:border-[#CFD8E6] hover:shadow-[0_12px_28px_-18px_rgba(13,26,61,0.16)]"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[3px] ${
                    isActive ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
                <div className="flex flex-1 flex-col p-6">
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
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[min(94vw,520px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl focus:outline-none">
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
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D]"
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
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs text-[#0D1A3D]"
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
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs text-[#0D1A3D]"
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
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0D1A3D] tabular-nums"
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
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0D1A3D] tabular-nums"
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
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0D1A3D] tabular-nums"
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
