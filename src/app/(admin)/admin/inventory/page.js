"use client";

import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminInventoryPage() {
  const { inventory, movements, adjustInventory } = useAdminStore();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Inventory Management"
        description="Track variant-level stock, low-stock alerts, and live adjustment history."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm tabular-nums">
            <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
              <tr>
                <th className="px-5 py-3">SKU / Product</th>
                <th className="px-5 py-3">Variant</th>
                <th className="px-5 py-3">On Hand</th>
                <th className="px-5 py-3">Reserved</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {inventory.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-primary-500">{item.productName}</p>
                    <p className="text-xs text-gray-600">{item.sku}</p>
                  </td>
                  <td className="px-5 py-3">{item.variant}</td>
                  <td className="px-5 py-3 font-bold">{item.onHand}</td>
                  <td className="px-5 py-3 text-gray-600">{item.reserved}</td>
                  <td className="px-5 py-3">
                    <StatusBadge
                      status={item.onHand === 0 ? "Out of Stock" : item.onHand <= item.reorderLevel ? "Low Stock" : "In Stock"}
                    />
                  </td>
                  <td className="px-5 py-3 text-right space-x-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      shape="rounded"
                      onClick={() => {
                        adjustInventory(item.id, -1, "Manual deduction");
                        toast.success("Stock decreased by 1");
                      }}
                    >
                      -1
                    </Button>
                    <Button
                      size="sm"
                      shape="rounded"
                      onClick={() => {
                        adjustInventory(item.id, 10, "Quick restock (+10)");
                        toast.success("Restocked +10 units");
                      }}
                    >
                      +10
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <section className="rounded-xl border border-gray-300 bg-white p-5">
        <h2 className="font-display text-base font-bold text-primary-500">Stock Movement Log</h2>
        <ul className="mt-4 divide-y divide-gray-300 text-sm tabular-nums">
          {movements.slice(0, 8).map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <p className="font-semibold text-gray-900">{m.productName} <span className="text-xs text-gray-600">({m.sku})</span></p>
                <p className="text-xs text-gray-600">{m.reason} · {m.actor} · {m.date}</p>
              </div>
              <span className={`font-bold ${m.change >= 0 ? "text-success-700" : "text-secondary-500"}`}>
                {m.change >= 0 ? `+${m.change}` : m.change}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
