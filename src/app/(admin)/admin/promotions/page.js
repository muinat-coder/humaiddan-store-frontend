"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminPromotionsPage() {
  const { promotions, addPromotion, togglePromotionStatus } = useAdminStore();
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");

  function handleAdd(event) {
    event.preventDefault();
    if (!code.trim()) return;
    addPromotion({
      code: code.toUpperCase().trim(),
      title: title.trim() || "New Campaign",
      type: "Percentage",
      value: 10,
      minSpend: 30000,
      usageLimit: 200,
      audience: "All Customers",
      endsAt: "2027-06-30",
    });
    setCode("");
    setTitle("");
    toast.success("Discount code created");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Promotions & Codes" description="Create and toggle wholesale and distributor discount codes." />
      <form onSubmit={handleAdd} className="grid gap-4 rounded-xl border border-gray-300 bg-white p-5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
        <div><Label htmlFor="pr-c">Code</Label><Input id="pr-c" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SAVE10" className="mt-1.5 rounded-lg uppercase" /></div>
        <div><Label htmlFor="pr-t">Campaign Name</Label><Input id="pr-t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Holiday Sale" className="mt-1.5 rounded-lg" /></div>
        <Button type="submit" shape="rounded" className="h-11">Add Code</Button>
      </form>
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm tabular-nums">
            <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Campaign</th>
                <th className="px-5 py-3">Value</th>
                <th className="px-5 py-3">Min Spend</th>
                <th className="px-5 py-3">Audience</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {promotions.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-primary-500">{p.code}</td>
                  <td className="px-5 py-3.5 font-medium">{p.title}</td>
                  <td className="px-5 py-3.5">{p.type === "Percentage" ? `${p.value}%` : p.type === "Fixed" ? formatNaira(p.value) : "Free Ship"}</td>
                  <td className="px-5 py-3.5">{formatNaira(p.minSpend)}</td>
                  <td className="px-5 py-3.5 text-gray-600">{p.audience}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => togglePromotionStatus(p.id)}
                      className="text-xs font-bold text-primary-500 underline cursor-pointer"
                    >
                      Toggle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
