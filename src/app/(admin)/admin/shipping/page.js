"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

export default function AdminShippingPage() {
  const { shippingZones: mockZones, toggleShippingZone } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [zones, setZones] = useState(liveApi ? [] : mockZones);

  useEffect(() => {
    if (!liveApi) return;
    adminApi
      .getShippingZones()
      .then((res) => setZones(res?.data || []))
      .catch((err) => toast.error(err.message || "Could not load shipping zones."));
  }, [liveApi]);

  async function handleToggle(zone) {
    const nextActive = !zone.active;
    if (!liveApi) {
      toggleShippingZone(zone.id);
      setZones((prev) => prev.map((z) => (z.id === zone.id ? { ...z, active: nextActive } : z)));
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.updateShippingZone(zone.id || zone._id, { active: nextActive }, token);
      setZones((prev) => prev.map((z) => (z.id === zone.id ? { ...z, active: nextActive } : z)));
      toast.success(`Zone ${nextActive ? "enabled" : "paused"}`);
    } catch (err) {
      toast.error(err.message || "Could not update zone.");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Shipping Zones"
        description="Nigerian delivery regions and estimated transit timelines from Abulegba, Lagos."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {zones.map((zone) => (
          <div key={zone.id || zone._id} className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-primary-500">{zone.name}</h2>
                <p className="mt-1 text-xs text-gray-600">{zone.eta}</p>
              </div>
              <StatusBadge status={zone.active ? "Active" : "Paused"} />
            </div>
            <dl className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-gray-600">Standard</dt>
                <dd className="font-semibold">{formatNaira(zone.standardRate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600">Express</dt>
                <dd className="font-semibold">{formatNaira(zone.expressRate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600">Final Fee</dt>
                <dd className="text-xs font-semibold text-primary-500">Confirmed before dispatch</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => handleToggle(zone)}
              className="mt-4 cursor-pointer text-xs font-bold uppercase tracking-[0.1em] text-primary-500 underline"
            >
              {zone.active ? "Disable Zone" : "Enable Zone"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
