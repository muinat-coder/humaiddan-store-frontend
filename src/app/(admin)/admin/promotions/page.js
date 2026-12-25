"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminPromotionsPage() {
  const { promotions: mockPromos, addPromotion, togglePromotionStatus } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [promotions, setPromotions] = useState(liveApi ? [] : mockPromos);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("10");

  useEffect(() => {
    if (!liveApi) return;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getPromotions(token);
        setPromotions(res?.data || []);
      } catch (err) {
        toast.error(err.message || "Could not load promotions.");
      }
    })();
  }, [liveApi, getValidAccessToken]);

  async function handleAdd(event) {
    event.preventDefault();
    if (!code.trim()) return;
    const payload = {
      code: code.toUpperCase().trim(),
      title: title.trim() || "New Campaign",
      type: "Percentage",
      value: Number(value) || 10,
      minSpend: 30000,
      usageLimit: 200,
      audience: "All Buyers",
      endsAt: "2027-06-30",
    };

    if (!liveApi) {
      addPromotion(payload);
      setPromotions((prev) => [{ ...payload, id: `promo-${Date.now()}`, status: "Active" }, ...prev]);
      setCode("");
      setTitle("");
      toast.success("Discount code created");
      return;
    }

    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createPromotion(payload, token);
      if (res?.data) setPromotions((prev) => [res.data, ...prev]);
      setCode("");
      setTitle("");
      toast.success("Discount code created");
    } catch (err) {
      toast.error(err.message || "Could not create promotion.");
    }
  }

  async function handleToggle(promo) {
    const nextStatus = promo.status === "Active" ? "Paused" : "Active";
    const id = promo._id || promo.id;
    if (!liveApi) {
      togglePromotionStatus(id);
      setPromotions((prev) => prev.map((p) => ((p._id || p.id) === id ? { ...p, status: nextStatus } : p)));
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.updatePromotion(id, { status: nextStatus }, token);
      setPromotions((prev) => prev.map((p) => ((p._id || p.id) === id ? { ...p, status: nextStatus } : p)));
      toast.success(`Code ${nextStatus.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update promotion.");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Promotions & Codes"
        description="Create and toggle wholesale and distributor discount codes."
      />
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-[1fr_1.4fr_100px_auto] sm:items-end"
      >
        <div>
          <Label htmlFor="pr-c">Code</Label>
          <Input id="pr-c" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SAVE10" className="mt-1.5 rounded-lg uppercase" />
        </div>
        <div>
          <Label htmlFor="pr-t">Campaign Name</Label>
          <Input id="pr-t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Holiday Sale" className="mt-1.5 rounded-lg" />
        </div>
        <div>
          <Label htmlFor="pr-v">Off (%)</Label>
          <Input id="pr-v" type="number" min="1" max="90" value={value} onChange={(e) => setValue(e.target.value)} className="mt-1.5 rounded-lg" />
        </div>
        <Button type="submit" shape="rounded" className="h-11">
          Add Code
        </Button>
      </form>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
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
            <tbody className="divide-y divide-gray-200">
              {promotions.map((p) => (
                <tr key={p._id || p.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-primary-500">{p.code}</td>
                  <td className="px-5 py-3.5 font-medium">{p.title}</td>
                  <td className="px-5 py-3.5">
                    {p.type === "Percentage" ? `${p.value}%` : p.type === "Fixed" ? formatNaira(p.value) : "Free Ship"}
                  </td>
                  <td className="px-5 py-3.5">{formatNaira(p.minSpend)}</td>
                  <td className="px-5 py-3.5 text-gray-600">{p.audience}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(p)}
                      className="cursor-pointer text-xs font-bold text-primary-500 underline"
                    >
                      {p.status === "Active" ? "Pause" : "Activate"}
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
