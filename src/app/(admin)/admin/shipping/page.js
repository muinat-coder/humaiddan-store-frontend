"use client";

import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

export default function AdminShippingPage() {
  const { shippingZones, toggleShippingZone } = useAdminStore();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Shipping Zones"
        description="Nigerian delivery regions, standard/express rates, and free-shipping thresholds."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {shippingZones.map((zone) => (
          <div key={zone.id} className="rounded-xl border border-gray-300 bg-white p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-primary-500">{zone.name}</h2>
                <p className="mt-1 text-xs text-gray-600">{zone.eta}</p>
              </div>
              <StatusBadge status={zone.active ? "Active" : "Paused"} />
            </div>
            <dl className="mt-4 space-y-2 border-t border-gray-300 pt-4 text-sm tabular-nums">
              <div className="flex justify-between"><dt className="text-gray-600">Standard</dt><dd className="font-semibold">{formatNaira(zone.standardRate)}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-600">Express</dt><dd className="font-semibold">{formatNaira(zone.expressRate)}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-600">Free Delivery Over</dt><dd className="font-semibold text-primary-500">{formatNaira(zone.freeOver)}</dd></div>
            </dl>
            <button
              type="button"
              onClick={() => toggleShippingZone(zone.id)}
              className="mt-4 text-xs font-bold uppercase tracking-[0.1em] text-primary-500 underline cursor-pointer"
            >
              {zone.active ? "Disable Zone" : "Enable Zone"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
